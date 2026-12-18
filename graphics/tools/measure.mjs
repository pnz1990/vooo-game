import {withViewer,width,height,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'

const [name='lake',frames=30]=process.argv.slice(2)
const warmup=Number(process.env.WARM||4),settings=JSON.parse(process.env.SET||'{}')
const sample=(a,p)=>a.filter(Number.isFinite).sort((a,b)=>a-b)[Math.floor((a.filter(Number.isFinite).length-1)*p)]
const summary=(a)=>({p50:sample(a,.5),p95:sample(a,.95),p99:sample(a,.99),worst:sample(a,1)})
await withViewer(async (page,start)=>{
 const meta=await page.evaluate(({name,settings})=>{
    const {g}=window.lab
    g.open(name,{settings})
    const gl=g.renderer.getContext()
    const data=new Set()
    g.scene.traverse(o=>{
       if(!o.isMesh)return
       for(const a of [o.geometry.index,...Object.values(o.geometry.attributes),o.instanceColor,o.instanceMatrix])if(a)data.add(a.array.buffer)
    })
    const gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    g.draw(0)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
    return {gpu,geometryBytes:[...data].reduce((a,d)=>a+d.byteLength,0),firstPixel:performance.now(),...g.meter.report()}
 },{name,settings})
 const load=Math.round(performance.now()-start)
 console.log(meta.gpu,'cold',load,'ms')
 const samples=[]
 for(let i=0;i<Number(frames)+warmup;i++){
   const next=await page.evaluate(async ({i,read})=>{
     const {g,look}=window.lab
     const gl=g.renderer.getContext()
     const pixel=new Uint8Array(4)
     const frame=await new Promise(resolve=>requestAnimationFrame(resolve))
     const start=performance.now()
     g.time=i/60
     look.tick(1/60)
     g.draw()
     const submitted=performance.now()
     // Optional one-pixel readback includes queued work, never PNG encoding.
     if(read)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     return {time:g.time,frame,cpu:submitted-start,retired:performance.now()-start,...g.meter.report(),heap:performance.memory?.usedJSHeapSize}
   },{i,read:!process.env.ASYNC})
   samples.push(next)
 }
 const picked=samples.slice(warmup)
 const aggregate={name,width,height,load,frames:picked.length,readback:!process.env.ASYNC,
   heap:picked.at(-1).heap,
   rAF:summary(picked.map((p,i)=>p.frame-samples[i+warmup-1].frame)),cpu:summary(picked.map(s=>s.cpu)),retired:summary(picked.map(s=>s.retired)),
   passes:Object.fromEntries(Object.keys(picked[0].passes).map(k=>[k,{
    gpu:summary(picked.map(s=>s.passes[k]?.gpu)),cpu:summary(picked.map(s=>s.passes[k]?.cpu)),
    triangles:picked[0].passes[k].triangles
   }]))}
 console.log(JSON.stringify(aggregate))
 await writeFile(out+'/'+name+'-'+width+'.json',JSON.stringify({settings,meta,aggregate,samples},null,2))
})
