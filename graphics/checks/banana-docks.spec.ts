import {beforeEach,describe,expect,it} from 'vitest'
import {at,mast} from '../banana/stage/plan'
import {Hand,east,west} from './foreman'

describe('the high docks',()=>{
   let h:Hand
   beforeEach(()=>{h=new Hand()})
   it('starts on the gallery, on firm ground',()=>{
      h.wait(1);expect(h.where).toEqual([16.6,10.6,21]);expect(h.run.hero.grounded).toBe(true);expect(h.run.objective().hint).toBe('Out through the loading door')
   })
   it('builds a stair with the crane and throws the switch on the roof',()=>{
      west(h);expect(h.run.trail.docks.where()).toBe('roof');expect(h.run.journal.hearts).toBe(3)
   })
   it('turns the belts, climbs past the barrels and slides home',()=>{
      h.go(18.5,27.6);h.go(18.6,36);east(h)
      expect(h.go(93.7,60.6)).toBe(true);h.act('eastLine');expect(h.run.trail.ride).toBeTruthy()
      for(let k=0;k<2000&&h.run.trail.ride;k++)h.step()
      h.wait(1);expect(h.run.hero.grounded).toBe(true);expect(h.where[2]).toBe(24);expect(h.run.falls).toBe(0)
   })
   it('starts the great belt with both, and rides it to the lantern',()=>{
      west(h);expect(h.go(19,71.8)).toBe(true);h.go(19,69.6);h.go(19,60);h.go(19,44);h.go(20,37)
      east(h);expect(h.run.journal.flags.has('feed')).toBe(true)
      expect(h.go(93.7,60.6)).toBe(true);h.act('eastLine');for(let k=0;k<2000&&h.run.trail.ride;k++)h.step()
      h.wait(.5);expect(h.go(36.6,43.4)).toBe(true);h.go(35.2,43.4,{near:1,patience:3})
      for(let k=0;k<4800&&-h.run.hero.p.z>-20.6;k++)h.step()
      expect(-h.run.hero.p.z).toBeLessThan(-19);expect(h.where[2]).toBeGreaterThan(24)
      expect(h.go(32,-23)).toBe(true);expect(h.go(31,-24.4)).toBe(true);h.wait(.3)
      expect(h.run.journal.completed).toBe(1);expect(h.run.journal.checkpoint).toBe('light1');expect(h.run.falls).toBe(0)
   })
   it('finds the star in the crow’s nest and comes back on the line',()=>{
      const {x,z}=h.run.book.items.find(item=>item.id==='star1')!.at
      expect(x-mast.x).toBeGreaterThan(.24+.273)
      expect(Math.hypot(x-mast.x,z+mast.n)+.273).toBeLessThan(mast.r)
      h.run.hero.set(at(62.6,63,28));h.wait(.3)
      h.run.journal.flags.add('eastSwitch')
      h.leap(50.5,62.6,{glide:true});h.wait(.3)
      expect(h.run.journal.inventory.has('star1')).toBe(true);expect(h.where[2]).toBeCloseTo(26.4,1)
      h.act('mastLine');for(let k=0;k<2000&&h.run.trail.ride;k++)h.step();h.wait(1);expect(h.where[2]).toBe(21);expect(h.run.falls).toBe(0)
   })
   it('goes down in the basket and comes up again',()=>{
      h.run.hero.set(at(4,40,21));h.wait(.2);expect(h.go(6.6,39.3)).toBe(true);h.wait(4)
      expect(h.where[2]).toBeCloseTo(15.5,1);expect(h.go(8,35)).toBe(true)
      expect(h.go(6.6,39.3)).toBe(true);h.wait(4);expect(h.where[2]).toBeCloseTo(21,1)
   })
})
