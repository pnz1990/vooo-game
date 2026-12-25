import {expect,it} from 'vitest'
import {Run} from '../berry/game/run'
import {Directory,place} from '../berry/game/places'
import {Floor} from '../berry/game/floor'
import {neutral} from '../src/gameplay/player'

function fall(hearts=3){
   const run=new Run(new Floor(new Directory())),h=run.hero
   const back=place(51.73,65.69)
   h.set(back)
   h.p.set(54.06,.184,-65.287)
   h.grounded=false
   h.v.y=-7
   run.journal.hearts=hearts
   const advance=(steps:number)=>{
      for(let i=0;i<steps;i++)run.step(neutral())
   }
   return {run,advance,h,back}
}

it('keeps the splash at the water surface until the rescue, even through held inputs',()=>{
   const {run,advance,h,back}=fall()
   advance(1)
   expect(run.spill?.at.y).toBe(0)
   expect(run.journal.hearts).toBe(2)
   expect(h.p.distanceTo(back)).toBeGreaterThan(2)
   for(let i=0;i<60;i++)run.step({...neutral(),east:1,jump:true,guard:true})
   expect(run.falls).toBe(0)
   expect(run.jumps).toBe(0)
   expect(run.sounds.map(c=>c.kind)).toEqual(['splash','swim'])
   advance(32)
   expect(run.falls).toBe(1)
   expect(run.sounds.at(-1)?.kind).toBe('respawn')
   expect(h.p.distanceTo(back)).toBeLessThan(.01)
})
it('charges only once when an enemy knocks Vooo directly into water',()=>{
   const {run,advance,h}=fall()
   run.hurt(h.p)
   advance(109)
   expect(run.journal.hearts).toBe(2)
   expect(run.falls).toBe(1)
   expect(run.sounds.filter(c=>c.kind==='splash')).toHaveLength(1)
})
it('finishes the last-heart splash before restoring the lantern',()=>{
   const {run,advance}=fall(1)
   advance(97)
   expect(run.spill?.water).toBe(true)
   expect(run.journal.hearts).toBe(0)
   advance(87)
   expect(run.spill).toBeUndefined()
   expect(run.down).toBe(0)
   expect(run.journal.hearts).toBe(3)
   expect(run.sounds.filter(c=>c.kind==='respawn')).toHaveLength(1)
})
