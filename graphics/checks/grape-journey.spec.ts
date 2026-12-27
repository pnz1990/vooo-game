import {expect,it} from 'vitest'
import {maroon} from './castaway'
import {journey,ways} from './grape-play'
import {watchScenes} from './scenes'

// The whole jungle in one go. Nobody hands him a flame, a feather or a place to
// start from, so whatever one errand leaves behind has to do for the next one.
// And after each of them somebody stops, and comes back tomorrow.
it('is played from the first step to the last word, with all there is beside the way',()=>{
   const m={ways:ways(),...maroon()},{run,bot}=m,{journal}=run,scenes=watchScenes(run);run.enemies.length=0
   // What is next stands at the top of the picture. It never says one thing, another, and the first one again,
   // unless he has done something meanwhile.
   const hints:{hint:string;at:number;done:number}[]=[],flutter:string[]=[],step=run.step.bind(run)
   run.step=(...a)=>{
      step(...a);const {hint}=run.objective(),last=hints.at(-1),done=journal.flags.size+journal.inventory.size
      if(hint===last?.hint)return
      if(last&&hint===hints.at(-2)?.hint&&bot.seconds-last.at<3&&last.done===done)flutter.push(`${bot.seconds.toFixed(1)} ${bot.here}: ${hint} / ${last.hint}`)
      hints.push({hint,at:bot.seconds,done})
   }
   journey(m,name=>{
      const saved=JSON.parse(JSON.stringify(journal.snapshot())),later=maroon([],'home',saved);later.run.enemies.length=0;later.bot.wait(2)
      expect(later.run.hero.grounded||!!later.run.trail.scene,'back after '+name).toBe(true);expect([...later.run.journal.flags].sort()).toEqual([...journal.flags].sort())
      const [a,b]=[run,later.run].map(r=>[r.objective().hint,r.errands.known().filter(e=>e.done(r)).length,r.seeds,r.journal.maxHearts].join(' / '))
      if(process.env.LOG)process.stderr.write([name.padEnd(10),(bot.seconds/60).toFixed(1)+' min',bot.here,'falls '+run.falls,'hearts '+journal.hearts+'/'+journal.maxHearts,'| back at',later.bot.here,'|',a,a===b?'':'BUT LATER: '+b].join(' ')+'\n')
      // The shadow is not to be seen before he stands under it.
      if(name==='boots')expect(journal.flags.has('seen:shadow')).toBe(false)
      if(name==='zip'){expect(run.seeds).toBe(3);expect(journal.maxHearts).toBe(4)}
   })
   expect(run.errands.known().filter(e=>!e.done(run)).map(e=>e.id)).toEqual([])
   expect(journal.flags.has('home')).toBe(true);expect(journal.maxHearts).toBe(5);expect(flutter).toEqual([])
   expect(scenes.seen.size).toBeGreaterThan(15);expect(scenes.shut).toEqual([])
},900_000)
