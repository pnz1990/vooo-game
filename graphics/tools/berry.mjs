import {withViewer,out} from './browser.mjs'
import {readFile,writeFile} from 'node:fs/promises'
process.env.ISLAND='1'
await withViewer(async page=>{
 await page.evaluate(([uncut,mirror])=>{
   const {run,g}=window.island
   if(uncut){
      g.visibility.horizon=undefined
      g.visibility.sections.length=0
   }
   if(mirror)g.lakeSight=undefined
   window.baseline={initial:run.hero.p.clone(),settings:{...g.state},enemies:run.enemies.map(e=>[e.phase,e.yaw])}
 },[!!process.env.UNCUT,!!process.env.FULL_MIRROR])
 for(const param of process.argv.slice(2)){
   const [label,json]=param.split('@'),o=json?JSON.parse(json):{}
   const {data,...stats}=await page.evaluate(o=>{
     const game=window.island,{g,run,lens}=game,h=run.hero,at=window.baseline.initial.clone()
     const {trail,journal}=run
     Object.assign(g.state,window.baseline.settings)
     journal.inventory.clear()
     journal.flags.clear()
     journal.completed=run.section=run.t=run.down=run.sayFor=run.seeds=run.coins=0
     journal.hearts=3
     journal.clock=0
     run.spill=undefined
     run.sounds.length=0
     run.wound=-9
     run.showEnd=false
     trail.reset()
     trail.opened.clear()
     trail.hot=-8
     trail.guide=undefined
     run.enemies.forEach((e,i)=>{
        const [phase,yaw]=window.baseline.enemies[i]
        Object.assign(e,{phase,yaw,hit:-1})
        e.p.copy(e.def.from)
     })
     game.clock=o.time??2.1
     if(o.pos){
        const [x,n,y]=o.pos
        at.set(x,y??run.floor.surface(x,-n),-n)
     }
     if(o.marker)at.copy(run.book.get(o.marker).at)
     if(o.flags)o.flags.forEach(f=>{journal.flags.add(f);trail.opened.set(f,-8)})
     trail.gateTime=journal.flags.has('garden')?-8:Infinity
     run.jan.reset()
     if(o.lamp!==undefined)run.journal.completed=o.lamp
     lens.radius=o.radius??4.51
     game.locate(at,o.yaw??1.22,o.pitch??.232)
     trail.ember=o.ember??0
     for(let i=0;i<(o.steps??30);i++)game.move({east:0,north:0,...o.move},1/120,false)
     if(o.jan)Object.assign(run.jan,o.jan)
     g.shades.dirty()
     g.lake.last=-100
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
   if(process.env.REF){
      const reference=await readFile(out+'/'+process.env.REF+label+'.png','base64')
      const diff=await page.evaluate(async ref=>{
         const canvas=island.g.canvas
         const image=new Image()
         image.src='data:image/png;base64,'+ref
         await image.decode()
         if(canvas.width!==image.width||canvas.height!==image.height)throw Error('Mismatched screenshot dimensions')
         const c=new OffscreenCanvas(canvas.width,canvas.height).getContext('2d',{willReadFrequently:true})
         const pixels=src=>{c.drawImage(src,0,0);return c.getImageData(0,0,canvas.width,canvas.height).data}
         const a=pixels(image),b=pixels(canvas)
         let peak=0,diff=0
         for(let i=0;i<a.length;i+=4){
            const error=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))
            if(error>0)diff++
            peak=Math.max(peak,error)
         }
         return {peak,diff}
      },reference)
      console.log(label,'compared',diff)
      if(diff.peak>Number(process.env.TOLERANCE||0))throw Error('Unexpected visual change at '+label)
   }
   console.log(label,stats)
 }
})
