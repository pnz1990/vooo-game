import {withViewer,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
process.env.ISLAND='1'
await withViewer(async page=>{
 for(const param of process.argv.slice(2)){
   const [label,json]=param.split('@'),o=json?JSON.parse(json):{}
   const {data,...stats}=await page.evaluate(o=>{
     const game=window.island,{g,run,lens}=game,h=run.hero,at=h.p.clone()
     if(o.pos){
        const [x,n,y]=o.pos
        at.set(x,y??run.floor.surface(x,-n),-n)
     }
     if(o.marker)at.copy(run.book.get(o.marker).at)
     if(o.flags)o.flags.forEach(f=>run.journal.flags.add(f))
     if(o.lamp!==undefined)run.journal.completed=o.lamp
     lens.radius=o.radius??4.51
     game.locate(at,o.yaw??1.22,o.pitch??.232)
     game.clock=o.time??2.1
     for(let i=0;i<(o.steps??30);i++)game.move({east:0,north:0,...o.move},1/120,false)
     if(o.eye){
       g.camera.position.set(...o.eye)
       g.camera.lookAt(...o.look)
       g.camera.updateMatrixWorld()
     }
     if(o.fov){g.camera.fov=o.fov;g.camera.updateProjectionMatrix()}
     if(o.settings)Object.assign(g.state,o.settings)
     game.draw()
     return {data:g.canvas.toDataURL().split(',')[1],...g.meter.report(),at:h.p,eye:g.camera.position,arm:lens.distance}
   },o)
   const path=out+'/'+(process.env.LABEL||'')+label+'.png'
   if(process.env.UI)await page.screenshot({path})
   else await writeFile(path,Buffer.from(data,'base64'))
   console.log(label,stats)
 }
})
