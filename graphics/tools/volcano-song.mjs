// The last stretch through the page: learn the Ember Call at its tablet, play
// it to the gate with the keys, and see the ending. OUT=dir node tools/volcano-song.mjs
import {resolve} from 'node:path'
process.env.ISLAND='1';process.env.CHAPTER='volcano';process.env.PARAMS='&ui'
const {withViewer,out}=await import('./browser.mjs')
await withViewer(async page=>{
   const shot=name=>page.screenshot({path:`${out}/${name}.png`})
   const state=()=>page.evaluate(()=>({screen:window.stage.hud.screen,flags:[...window.volcano.run.journal.flags],message:window.volcano.run.message}))
   const run=seconds=>page.evaluate(s=>{for(let t=0;t<s;t+=1/30)window.stage.update(1/30,false);window.stage.update(1/60)},seconds)
   const want=(ok,what,s)=>{if(!ok)throw Error(what+' '+JSON.stringify(s))}
   const stand=(id,east,north,completed,flags,yaw=0)=>page.evaluate(([id,e,n,done,flags,yaw])=>{
      const {run}=window.volcano,V=run.hero.p.constructor,at=run.book.get(id).at
      run.journal.completed=done;run.sayFor=run.chapter=0
      for(const f of flags){run.journal.flags.add(f);run.trail.opened.set(f,-8)}
      window.volcano.locate(new V(at.x+e,run.floor.surface(at.x+e,at.z-n,at.y+1.2),at.z-n),yaw,.25)
   },[id,east,north,completed,flags,yaw])
   // Ember Call on the keyboard, as the page's own shortcuts have it.
   const song=await page.evaluate(async path=>(await import(path)).songFor(2).notes.map(n=>n.m),'/@fs'+resolve('../src/audio/compose/songs.ts'))
   const keyOf={60:'a',62:'s',64:'d',65:'f',67:'g',69:'h',71:'j',72:'k',74:'l',76:';'}
   const play=async()=>{for(const n of song){const k=keyOf[n];if(!k)throw Error('no key for '+n);await page.keyboard.down(k);await page.waitForTimeout(150);await page.keyboard.up(k);await page.waitForTimeout(110)}await page.waitForTimeout(1500)}
   await page.click('[data-op=begin]');await page.click('[data-op=skip]')
   await stand('tablet',-1.1,-.4,4,['smelter','crucible'],1.2);await run(.6)
   let s=await state();await shot('song-tablet')
   await page.keyboard.down('e');await run(.2);await page.keyboard.up('e');await run(3)
   s=await state();want(s.screen==='music','tablet did not open the melodica',s);await shot('song-lesson')
   await play();s=await state();await shot('song-learnt');want(s.flags.includes('ember'),'song not learnt',s)
   await page.evaluate(()=>window.stage.send('esc'));await run(.5)
   await stand('songGate',-1.8,-.3,5,[],1.5);await run(.6);await shot('song-gate')
   await page.keyboard.down('e');await run(.2);await page.keyboard.up('e');await run(1.5)
   s=await state();if(s.screen!=='music')await page.evaluate(()=>window.stage.send('music'))
   await play();s=await state();want(s.flags.includes('songGate'),'gate stayed shut',s)
   await page.evaluate(()=>window.stage.send('esc'));await run(2);await shot('song-open')
   await stand('drum',-2.6,-1.4,5,['trio','memory'],1);await page.evaluate(()=>window.volcano.run.jan.reset());await run(.4)
   await page.evaluate(()=>{const {run}=window.volcano;run.hero.p.copy(run.jan.gift)});await run(1);await shot('song-heart')
   await stand('drum',-1,-.9,5,[],1);await run(3);await page.waitForTimeout(1600);s=await state();await shot('song-end')
   want(s.screen==='complete','no ending',s)
   console.log('ending reached',s.flags.join())
})
