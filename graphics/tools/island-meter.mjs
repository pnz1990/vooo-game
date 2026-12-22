import {withViewer,width,height,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
process.env.ISLAND='1'
if(!process.env.SYNC)process.env.PARAMS=(process.env.PARAMS||'')+'&waves'

// Use the real follow camera, never the freely flying lab observer.
// Include one pixel of readback to force GPU retirement before reporting.
// E.g. W=1920 H=1080 node tools/island-meter.mjs light4 120
const [name='light4',amount='45']=process.argv.slice(2)
const count=Number(amount),warm=Number(process.env.WARM||5)
const stride=Number(process.env.STRIDE||1)
const settings=JSON.parse(process.env.SET||'{}')
function summary(list){
   const a=list.filter(Number.isFinite).sort((x,y)=>x-y)
   const at=p=>a.length?+a[Math.floor(p*(a.length-1))].toFixed(2):null
   return {p50:at(.5),p95:at(.95),p99:at(.99),max:at(1)}
}
await withViewer(async(page,start)=>{
   const meta=await page.evaluate(({name,settings})=>{
      const {run,g}=island,number=name==='keeper'?7:Number(name.slice(5))
      if(name!=='home'&&!run.book.named.has(name))throw Error(name)
      const flags=['awake','shield','melodica','sprout','valve','wind3','wind4','moon','wind5','sun','garden']
      if(name==='keeper')flags.push('songGate','jan','memory','container','home')
      for(const f of flags.slice(0,number>=6?flags.length:number===5?6:number||0)){
         run.journal.flags.add(f)
         run.trail.opened.set(f,-8)
      }
      if(number>=3)run.journal.flags.add('tablet')
      if(settings.hour!==undefined)run.journal.clock=((settings.hour-g.state.hour+24)%24)*30
      run.journal.hearts=run.journal.maxHearts
      run.journal.checkpoint=name
      run.journal.completed=number||0
      run.resume()
      island.align()
      Object.assign(g.state,settings)
      g.resize()
      const arrays=new Set()
      g.scene.traverse(o=>{
         if(!o.isMesh)return
         for(const attr of [o.geometry.index,...Object.values(o.geometry.attributes),o.instanceColor,o.instanceMatrix]){
            if(attr)arrays.add(attr.array.buffer)
         }
      })
      const gl=g.renderer.getContext()
      const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
      const pixel=new Uint8Array(4)
      window.readPixel=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      island.draw()
      readPixel()
      return {gpu,pixels:[g.canvas.width,g.canvas.height],geometryBytes:[...arrays].reduce((a,b)=>a+b.byteLength,0),firstPixelMs:performance.now(),...g.meter.report()}
   },{name,settings})
   console.log('First pixel from',name,Math.round(performance.now()-start),'ms')
   const samples=[]
   for(let i=0;i<count+warm;i++){
      samples.push(await page.evaluate(async ({walk,stride})=>{
         const frame=await new Promise(resolve=>requestAnimationFrame(resolve))
         const {lens,g}=island
         const start=performance.now()
         for(let i=0;i<stride;i++){
            lens.steer(1/60,walk?1:0,0)
            island.move({north:walk?Math.cos(lens.angle):0,east:walk?Math.sin(lens.angle):0},1/60,false)
         }
         const sim=performance.now()-start
         island.draw()
         const cpu=performance.now()-start
         readPixel()
         return {frame,sim,cpu,total:performance.now()-start,heap:performance.memory?.usedJSHeapSize,...g.meter.report()}
      },{walk:i>=warm&&!process.env.STILL,stride}))
   }
   const data=samples.slice(warm)
   const fields=['cpu','sim','total','calls','triangles']
   const times=Object.fromEntries(fields.map(k=>[k,summary(data.map(s=>s[k]))]))
   const passes=Object.fromEntries(Object.keys(data[0].passes).map(k=>[k,{
      submit:summary(data.map(s=>s.passes[k].cpu)),
      gpu:summary(data.map(s=>s.passes[k].gpu)),draws:summary(data.map(s=>s.passes[k].draws)),
      triangles:summary(data.map(s=>s.passes[k].triangles))
   }]))
   const aggregate={name,width,height,pixels:meta.pixels,stride,count,worker:!process.env.SYNC,settings,geometryBytes:meta.geometryBytes,heap:data.at(-1).heap,...times,passes}
   console.log(JSON.stringify(aggregate))
   await writeFile(out+'/island-'+name+'-'+width+'.json',JSON.stringify({meta,aggregate,samples},null,2))
})
