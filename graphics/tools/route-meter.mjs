// Production follow-camera runs. Read one pixel after each full frame to
// retire all its work before starting the next. Timers cover the whole GPU
// submission, without nested per-pass queries or screenshot encoding.
import {withViewer,width,height,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'

process.env.ISLAND='1'
process.env.PARAMS=(process.env.PARAMS??'')+'&waves'
const count=Number(process.env.FRAMES??90),warm=Number(process.env.WARM??24)
const paths={berry:['home','light2'],volcano:['home','organLight'],cherry:['home','beachLight'],banana:['home','craneLight','pressLight','depotLight']}
const summarize=series=>{
   const v=series.filter(Number.isFinite).sort((a,b)=>a-b)
   const quantile=p=>v.length?Number(v[Math.floor((v.length-1)*p)].toFixed(3)):null
   return {n:v.length,p50:quantile(.5),p95:quantile(.95),p99:quantile(.99)}
}
for(const name of process.env.LEVELS?.split(',')??Object.keys(paths)){
   process.env.CHAPTER=name
   if(process.env.ROOT)process.env.SITE=process.env.ROOT+'/'+name+'/'
   await withViewer(async page=>{
      for(const spot of process.env.STOPS?.split(',')??paths[name]){
         const {samples,meta}=await page.evaluate(async({spot,warm,count})=>{
            const game=window.island,{run,lens,g}=game,{renderer:r}=g,j=run.journal
            if(spot!=='home'&&!run.book.named.has(spot))throw Error('Unknown checkpoint '+spot)
            j.checkpoint=spot
            j.completed=({light2:2,organLight:1,beachLight:1,pressLight:1,depotLight:5})[spot]??0
            if(spot==='depotLight')for(const f of ['whistle','songGate','whistleLight','sword','gateCut','clock','roof','shaft'])j.flags.add(f)
            if(spot==='pressLight'){j.flags.add('westSwitch');j.flags.add('eastSwitch')}
            run.resume();game.align(false);game.clock=3.25
            const gl=r.getContext(),timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
            const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
            const samples=[],queries=[],pixel=new Uint8Array(4)
            g.meter.enabled=false
            const idle=()=>new Promise(resolve=>requestAnimationFrame(resolve))
            const poll=()=>{
               if(!timer)return
               const invalid=gl.getParameter(timer.GPU_DISJOINT_EXT)
               while(queries.length){
                  const [id,i]=queries[0]
                  if(!invalid&&!gl.getQueryParameter(id,gl.QUERY_RESULT_AVAILABLE))break
                  if(!invalid)samples[i].gpu=gl.getQueryParameter(id,gl.QUERY_RESULT)/1e6
                  gl.deleteQuery(id);queries.shift()
               }
            }
            const p0=run.hero.p.toArray()
            for(let f=-warm;f<count;f++){
               await idle()
               poll()
               const id=timer&&f>=0?gl.createQuery():null
               const forward=f<0?0:f<count*.53?1:.45,side=f>count*.5?.58:0
               const start=performance.now()
               lens.steer(1/60,forward,side)
               const a=lens.frame
               game.move({north:forward*Math.cos(a)-side*Math.sin(a),east:forward*Math.sin(a)+side*Math.cos(a),
                  jump:f===23,hold:f>=23&&f<31,guard:false,interact:false,soft:false,dash:false},1/60,false)
               const sim=performance.now()-start
               if(id)gl.beginQuery(timer.TIME_ELAPSED_EXT,id)
               game.draw()
               if(id)gl.endQuery(timer.TIME_ELAPSED_EXT)
               const cpu=performance.now()-start
               gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
               const total=performance.now()-start
               if(f>=0){
                  if(id)queries.push([id,samples.length])
                  samples.push({sim,cpu,total,calls:r.info.render.calls,triangles:r.info.render.triangles})
               }
            }
            for(let f=0;queries.length&&f<12;f++){await idle();poll()}
            while(queries.length)gl.deleteQuery(queries.shift()[0])
            return {samples,meta:{gpu,geometry:r.info.memory.geometries,textures:r.info.memory.textures,
               programs:r.info.programs.length,p0,end:run.hero.p.toArray(),width:g.canvas.width,height:g.canvas.height}}
         },{spot,warm,count})
         const result={name,spot,width,height,meta,frames:count,warm}
         for(const field of ['cpu','sim','total','gpu','calls','triangles'])result[field]=summarize(samples.map(s=>s[field]))
         console.log(name,spot,'GPU',result.gpu.p50,result.gpu.p95,'submitted',result.cpu.p50,'retired',result.total.p50,'calls',result.calls.p50,'tris',result.triangles.p50)
         await writeFile(out+'/'+name+'-'+spot+'.json',JSON.stringify({...result,samples},null,1))
      }
   })
}
