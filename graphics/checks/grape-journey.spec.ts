import {expect,it} from 'vitest'
import {maroon} from './castaway'
import {journey,ways} from './grape-play'

// The whole jungle in one go. Nobody hands him a flame, a feather or a place to
// start from, so whatever one errand leaves behind has to do for the next one.
// And after each of them somebody stops, and comes back tomorrow.
it('is played from the first step to the last word, with all there is beside the way',()=>{
   const m={ways:ways(),...maroon()},{run,bot}=m,{journal}=run;run.enemies.length=0
   journey(m,name=>{
      const saved=JSON.parse(JSON.stringify(journal.snapshot())),later=maroon([],'home',saved);later.run.enemies.length=0;later.bot.wait(2)
      expect(later.run.hero.grounded||!!later.run.trail.scene,'back after '+name).toBe(true);expect([...later.run.journal.flags].sort()).toEqual([...journal.flags].sort())
      const [a,b]=[run,later.run].map(r=>[r.objective().hint,r.errands.known().filter(e=>e.done(r)).length,r.seeds,r.journal.maxHearts].join(' / '))
      if(process.env.LOG)process.stderr.write([name.padEnd(10),(bot.seconds/60).toFixed(1)+' min',bot.here,'falls '+run.falls,'hearts '+journal.hearts+'/'+journal.maxHearts,'| back at',later.bot.here,'|',a,a===b?'':'BUT LATER: '+b].join(' ')+'\n')
      if(name==='zip'){expect(run.seeds).toBe(3);expect(journal.maxHearts).toBe(4)}
   })
   expect(run.errands.known().filter(e=>!e.done(run)).map(e=>e.id)).toEqual([])
   expect(journal.flags.has('home')).toBe(true);expect(journal.maxHearts).toBe(5)
},300000)
