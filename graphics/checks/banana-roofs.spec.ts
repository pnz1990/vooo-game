import {describe,expect,it} from 'vitest'
import {camp,roofY,starDeck,tank} from '../banana/stage/roofs'
import {dive,first,harbour,jump,out,pendulum,roofer,ropes,sail,whistle} from './roofer'

describe('the rooftops, from the clock to the gate',()=>{
   it('starts the big clock with two cuts, and the first shift on the balcony',()=>{
      const h=roofer([50,-58,80]);pendulum(h);out(h)
      expect(h.run.objective().hint).toBe('Strike the time clock');first(h);expect(h.where[2]).toBeCloseTo(80,1)
      dive(h,40,2,58);h.wait(.3);expect(h.run.journal.flags.has('roof')).toBe(true)
   })
   it('frees the banana with three ropes: one at any time, one by day, one by night',()=>{
      ropes(roofer([51.5,-3,camp.y],'pendulum','shifted','roof','nightShift'))
   })
   it('flies up to the banana by day, turns it by night, and rides over the harbour',()=>{
      harbour(roofer([30,8,roofY(8)],'pendulum','shifted','roof','stayA','stayB','stayC'))
   })
   it('opens the flues, flies to the whistle, plays the march and falls through the roof',()=>{
      whistle(roofer([tank.x,tank.n,tank.y],'pendulum','shifted','roof','stayA','stayB','stayC','nightShift'))
   })
   it('leaves a star on the western chimney for whoever dares to jump from the balcony',()=>{
      const h=roofer([46,-42,80],'pendulum','shifted','roof'),{hero}=h.run
      jump(h,starDeck.x,starDeck.n);jump(h,starDeck.x,starDeck.n);expect(sail(h,starDeck.x+3.7,starDeck.n+1,()=>hero.grounded,20)).toBe(true);expect(h.where[2]).toBeCloseTo(starDeck.y,1)
      expect(h.go(starDeck.x,starDeck.n+3.9)).toBe(true);expect(h.go(starDeck.x-3.7,starDeck.n-.4)).toBe(true);expect(h.run.seeds).toBe(1)
   })
   it('opens the wagon of the night watchman by night only',()=>{
      const h=roofer([74,-27,roofY(27)],'pendulum','shifted','roof','nightShift');h.wait(1)
      expect(h.go(74,-19,{patience:20})).toBe(true);h.act('wagonChest');h.wait(1);expect(h.run.gifts.has('alarm')).toBe(true)
      const d=roofer([74,-27,roofY(27)],'pendulum','shifted','roof');expect(d.go(74,-19,{patience:5})).toBe(false)
   })
})
