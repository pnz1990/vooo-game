import {expect,it} from 'vitest'
import {landing,well} from '../grape/stage/hollow'
import {maroon} from './castaway'
import * as go from './jungle'
import {onFoot} from './reach'

// The whole jungle in one go, from the ledge over the lake to her nose. Nobody
// hands him a flame, a feather or a place to start from, so whatever one errand
// leaves behind has to do for the next one. And after each of them somebody
// stops, and comes back tomorrow.
it('is played from the first step to the last word, with all there is beside the way',()=>{
   const m0=maroon();m0.run.enemies.length=0;const ways=onFoot(m0.run,[m0.run.hero.p.clone()])
   const m={...maroon(),ways},{run,bot}=m,{journal}=run,log:string[]=[];run.enemies.length=0
   const done=(name:string)=>{
      const saved=JSON.parse(JSON.stringify(journal.snapshot())),later=maroon([],'home',saved);later.run.enemies.length=0;later.bot.wait(2)
      expect(later.run.hero.grounded||!!later.run.trail.scene,'back after '+name).toBe(true);expect([...later.run.journal.flags].sort()).toEqual([...journal.flags].sort())
      const [a,b]=[run,later.run].map(r=>[r.objective().hint,r.errands.known().filter(e=>e.done(r)).length,r.seeds,r.journal.maxHearts].join(' / '))
      log.push([name.padEnd(10),(bot.seconds/60).toFixed(1)+' min',bot.here,'falls '+run.falls,'hearts '+journal.hearts+'/'+journal.maxHearts,'| back at',later.bot.here,'|',a,a===b?'':'BUT LATER: '+b].join(' '))
      if(process.env.LOG)process.stderr.write(log.at(-1)+'\n')
   }
   bot.wait(1);done('start')
   go.kids(m);done('kids');go.learn(m);done('song')
   go.water(m);done('water');go.wind(m);done('breath');go.murals(m);done('walls');go.floor(m);done('stone')
   go.leaves(m);done('leaves');go.race(m);done('zip')
   expect(run.seeds).toBe(3);expect(journal.maxHearts).toBe(4)
   go.upTheHill(m);done('hill');go.boots(m);done('boots')
   bot.go(0,-7,{near:.5}).go(.3,-4.1,{near:.3}).go(1.4,-3.3,{near:.4});go.hall(m);done('hall')
   bot.go(0,well.n1+.55,{near:.2}).go(0,well.n1-.6,{near:.3}).go(0,landing.n0-.6,{near:.3});go.ledge(m);go.meet(m);done('zilly')
   go.play(m);bot.until(()=>!run.trail.scene&&run.colossus.up,30).wait(1);done('she walks')
   go.knots(m);done('awake')
   const {gift}=run.colossus.home;bot.until(()=>journal.flags.has('container'),6,()=>bot.towards(gift.x,-gift.z)).until(()=>run.showEnd,9);done('end')
   expect(run.errands.known().filter(e=>!e.done(run)).map(e=>e.id)).toEqual([])
   expect(journal.flags.has('home')).toBe(true);expect(journal.maxHearts).toBe(5)
},300000)
