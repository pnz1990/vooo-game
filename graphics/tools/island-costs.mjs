import {withViewer,out,width} from './browser.mjs'
import {writeFile} from 'node:fs/promises'

process.env.ISLAND='1'
// Look past triangle counts. Measure individual draws with GPU time
// queries in isolation from the ordinary pass timers. On devices without
// timer support use island-meter for synchronized frame durations instead.
const marks=process.argv.slice(2)
if(!marks.length)marks.push('light7')
await withViewer(async page=>{
  for(const mark of marks){
    const result=await page.evaluate(async({mark,zoom,skip,step,mirror})=>{
       const {g,run,lens}=island
       const r=g.renderer,gl=r.getContext()
       const timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
       if(!timer)throw Error('Individual GPU timers unavailable')
       g.meter.enabled=false
       if(mark!=='home'&&!run.book.named.has(mark))throw Error(mark)
       const n=mark==='keeper'?7:Number(mark.slice(5))||0
       const j=run.journal
       j.completed=n
       j.checkpoint=mark
       j.flags.clear()
       if(n>1)j.flags.add('shield')
       if(n>2)j.flags.add('melodica')
       if(n>3)for(const k of ['sprout','tablet','valve','wind3','wind4','wind5','moon','sun','garden'])j.flags.add(k)
       run.resume()
       island.align()
       for(let i=0;i<step;i++){
          lens.steer(1/60,1,0)
          island.move({east:Math.sin(lens.angle),north:Math.cos(lens.angle)},1/60,false)
       }
       if(zoom)g.state.scale=zoom
       if(skip)g.state.reflection=0
       g.resize()
       const pixel=new Uint8Array(4)
       const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
       island.draw()
       sync()
       if(mirror)g.lake.last=-100
       const calls=[],draw=r.renderBufferDirect
       r.renderBufferDirect=function(camera,scene,geometry,material,object){
          if(camera!==g.camera&&camera!==g.lake.reflected)return draw.apply(r,arguments)
          const q=gl.createQuery()
          const pass=camera===g.lake.reflected?'mirror':scene===g.scene?'opaque':'other'
          const name=object.name||object.parent?.name||'unnamed'
          const b=r.info.render.triangles
          gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
          draw.apply(r,arguments)
          gl.endQuery(timer.TIME_ELAPSED_EXT)
          calls.push({name,pass,q,material:material.id,triangles:r.info.render.triangles-b})
       }
       const start=performance.now()
       island.draw()
       r.renderBufferDirect=draw
       sync()
       const duration=performance.now()-start
       for(let i=0;i<120;i++){
          if(gl.getQueryParameter(calls.at(-1).q,gl.QUERY_RESULT_AVAILABLE))break
          await new Promise(resolve=>requestAnimationFrame(resolve))
       }
       if(gl.getParameter(timer.GPU_DISJOINT_EXT))throw Error('Disjoint timers. Rerun on a quiet device.')
       const rows=calls.map(({q,...entry})=>{
          const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
          gl.deleteQuery(q)
          return {...entry,ms}
       })
       return {duration,rows,eye:g.camera.position,pixels:[g.canvas.width,g.canvas.height]}
    },{mark,zoom:Number(process.env.SCALE),skip:!!process.env.SKIP,step:Number(process.env.STEP),mirror:!!process.env.MIRROR})
    const groups=new Map()
    for(const row of result.rows){
       const key=row.pass+' '+row.name.replace(/(Shore |Lateral ridges |Sprays |Brambles |Tapered limbs |Glacial ridge )[0-9/]+/,'$1').trim()
       if(!groups.has(key))groups.set(key,{ms:0,count:0,t:0})
       const group=groups.get(key)
       group.ms+=row.ms
       group.count++
       group.t+=row.triangles
    }
    console.log(mark,result.pixels,result.duration,'ms with queries')
    for(const [name,g] of Array.from(groups).sort((a,b)=>b[1].ms-a[1].ms).slice(0,Number(process.env.TOP||24))){
       console.log(g.ms.toFixed(2).padStart(7),String(g.t).padStart(8),String(g.count).padStart(4),name)
    }
    await writeFile(out+'/costs-'+mark+'-'+width+'.json',JSON.stringify(result,null,2))
  }
})
