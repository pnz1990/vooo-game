// Climb one section in the page with the real camera, enemies and rock.
// Saves a contact frame every few seconds of play.
// SECTION=slopes|halls|shoulder|mine|crater EVERY=4 OUT=dir node tools/ascent.mjs
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
process.env.ISLAND='1';process.env.CHAPTER='volcano'
process.env.W??='640';process.env.H??='360'
const {withViewer,out}=await import('./browser.mjs')
const names=['slopes','halls','shoulder','mine','crater'],section=process.env.SECTION??'slopes',index=names.indexOf(section)
await withViewer(async page=>{
   await page.exposeFunction('frame',(name,data)=>writeFile(`${out}/${name}.png`,Buffer.from(data,'base64')))
   const report=await page.evaluate(async({section,index,every,path,foes})=>{
      const climb=await import(path),game=window.volcano,{run,g}=game
      const saved=[]
      run.floor.closed=undefined
      if(index){run.journal.completed=index;run.journal.checkpoint='light'+index;run.resume();game.align(false)}
      if(!foes)run.enemies.length=0
      let time=0,next=.6,n=0,hits=0,near=99,worst=0
      const tight=[]
      const c=new climb.Climber(run,o=>{
         const hearts=run.journal.hearts
         // Follow the default camera, as a player with no hands on it would.
         const d=Math.hypot(o.east,o.north)
         if(d>.55){
            const a=Math.atan2(o.east,o.north)-game.lens.angle,k=Math.atan2(Math.sin(a),Math.cos(a))
            game.lens.rotate(k*.018,0);game.lens.rest=0
         }
         game.move(o,1/120,false)
         if(run.journal.hearts<hearts)hits++
         run.journal.hearts=3
         time+=1/120
         near=Math.min(near,game.lens.distance)
         if(game.lens.distance<1.2&&time-(tight.at(-1)?.[0]??-9)>1)tight.push([+time.toFixed(1),+run.hero.p.x.toFixed(1),+(-run.hero.p.z).toFixed(1),+game.lens.distance.toFixed(2)])
         worst=Math.max(worst,run.floor.contact.penetration(run.hero.p))
         if(time>=next){next+=every;game.draw();saved.push([section+String(n++).padStart(2,'0'),g.canvas.toDataURL().split(',')[1]])}
      })
      let error=''
      try{climb[section](c)}catch(e){error=String(e)}
      game.draw();saved.push([section+'-end',g.canvas.toDataURL().split(',')[1]])
      for(const [name,data] of saved)await window.frame(name,data)
      return {error,time,hits,falls:run.falls,near,tight,worst,completed:run.journal.completed,frames:saved.length,gems:run.coins}
   },{section,index,every:Number(process.env.EVERY??5),path:'/@fs'+resolve('checks/climber.ts'),foes:process.env.FOES!=='0'})
   console.log(JSON.stringify(report))
   if(report.error)process.exitCode=1
})
