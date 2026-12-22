// OUT=dir W=960 H=540 node tools/volcano.mjs 'label@{"pos":[x,n,y?],"yaw":0,"pitch":.25,"lamp":1,"flags":[],"eye":[x,y,z],"look":[x,y,z],"steps":30}'
import {writeFile} from 'node:fs/promises'
process.env.ISLAND='1';process.env.CHAPTER='volcano'
const {withViewer,out}=await import('./browser.mjs')
await withViewer(async page=>{
   const initial=await page.evaluate(()=>window.volcano.run.hero.p.toArray())
   for(const param of process.argv.slice(2)){
      const at=param.indexOf('@'),label=at<0?param:param.slice(0,at),o={once:!!process.env.ONCE,spawn:initial,...at<0?{}:JSON.parse(param.slice(at+1))}
      const {data,...stats}=await page.evaluate(o=>{
         const game=window.volcano,{g,run,lens}=game,h=run.hero,{journal,trail}=run
         journal.flags.clear();journal.inventory.clear()
         for(const f of ['shield','melodica',...o.flags??[]]){journal.flags.add(f);trail.opened.set(f,-8)}
         journal.completed=o.lamp??0;journal.hearts=3
         journal.clock=o.clock??0
         game.playing=!o.title
         game.clock=o.time??2.1
         run.jan.reset();run.sayFor=run.chapter=0
         const start=h.p.clone().fromArray(o.spawn)
         if(o.pos){const [x,n,y]=o.pos;start.set(x,y??run.floor.surface(x,-n),-n)}
         if(o.marker)start.copy(run.book.get(o.marker).at)
         if(o.title)game.overlook()
         else game.locate(start,o.yaw??0,o.pitch??.25)
         for(let i=0;i<(o.steps??30);i++)game.move({east:0,north:0,...o.move},1/120,false)
         if(o.jan)Object.assign(run.jan,o.jan)
         g.shades.dirty()
         if(o.eye){
            g.camera.position.set(o.eye[0],o.eye[1],-o.eye[2])
            g.camera.lookAt(o.look[0],o.look[1],-o.look[2])
            g.camera.fov=o.fov??50;g.camera.updateProjectionMatrix();g.camera.updateMatrixWorld()
         }
         Object.assign(g.state,o.settings)
         g.meter.enabled=true
         game.draw();const t=performance.now();if(!o.once)game.draw()
         return {data:g.canvas.toDataURL().split(',')[1],ms:Math.round(performance.now()-t),...g.meter.report(),at:h.p.toArray().map(v=>+v.toFixed(2)),arm:lens.distance}
      },o)
      const path=`${out}/${label}.png`
      if(process.env.UI)await page.screenshot({path})
      else await writeFile(path,Buffer.from(data,'base64'))
      console.log(label,JSON.stringify(stats).slice(0,260))
   }
})
