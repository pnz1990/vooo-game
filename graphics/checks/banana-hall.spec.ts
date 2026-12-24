import {describe,expect,it} from 'vitest'
import {tick} from '../banana/game/run'
import {at,floorY,perch,press} from '../banana/stage/plan'
import {begin} from './foreman'
import {alone,bigWheel,down,floors,middleWheel,smallWheel,threeWheels} from './miller'

describe('the great hall',()=>{
   it('gives the small wheel to whoever runs with the stamps',()=>{
      const h=begin();down(h);smallWheel(h)
   })
   it('flattens whoever does not',()=>{
      const h=begin('press');h.run.hero.set(at(64,press.mid,press.y),0);h.wait(.1)
      h.run.hero.immune=0
      for(let t=0;t<4&&h.run.journal.hearts===3;t+=tick)h.step(h.towards(66,press.mid))
      expect(h.run.journal.hearts).toBe(2);expect(h.run.trail.flat).toBeLessThan(1)
   })
   it('lifts whole floors, and shows what lies below them',()=>{
      const h=alone(begin());h.run.hero.set(at(88,3,floorY),0);h.wait(.3);floors(h)
   })
   it('shares its steam between two vents',()=>{
      const h=alone(begin('steam','wheelS'));h.run.hero.set(at(82,13,floorY),0);h.wait(.3);middleWheel(h)
   })
   it('lets the big wheel roll home',()=>{
      const h=alone(begin('steam','wheelS','wheelM'));h.run.hero.set(at(78.4,-8.2,perch.y),0);h.wait(.3);bigWheel(h)
   })
   it('has crates on the floor that lead back to the belt and the landing',()=>{
      const h=alone(begin('press','steam','wheelS','wheelM','wheelL'));h.run.hero.set(at(24,.2,floorY),0);h.wait(.5)
      expect(h.run.objective().hint).toBe('Climb the crates, up to the belt')
      for(const [x,n] of [[27.4,.2],[29.6,1.2],[31.6,1.3],[32,0],[35,0]] as const){h.wait(.3);const was=h.where[2];h.leap(x,n);expect(h.where[2]).toBeGreaterThan(was+.8)}
      h.wait(14);expect(h.where[2]).toBeCloseTo(24.5,1);expect(h.run.objective().hint).toBe('Hang the wheels on the board')
   })
   it('turns the lift when teeth meet teeth, and only then',()=>{
      threeWheels(begin('wheelS','wheelM','wheelL'))
   })
   it('has a cap that takes the first knock, and lanterns polish it',()=>{
      const h=begin('balconyChest'),{run}=h,knock=()=>{run.hero.immune=0;run.hurt(at(0,0,0))}
      knock();expect([run.journal.hearts,run.gifts.capped]).toEqual([3,false])
      knock();expect(run.journal.hearts).toBe(2)
      run.gifts.refill(run.book.get('light1'));expect(run.gifts.capped).toBe(true)
   })
})
