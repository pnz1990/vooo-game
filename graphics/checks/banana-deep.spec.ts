import {beforeAll,describe,expect,it,vi} from 'vitest'
import {cellarY,gantryY,tide} from '../banana/stage/plan'
import {film} from './film'
import type {Hand} from './foreman'
import {alone} from './miller'
import {armed,below,bulbs,cross,drain,place,roots} from './diver'

beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
// The camera of the game looks on, and has to see him all the way.
const watched=(h:Hand)=>{const {seen,where}=film(h);return (most=0)=>expect([seen.hidden<6,seen.close<9,seen.jumps<=most,seen.ducks<7,seen.frames>900],where.join(' | ')).toEqual([true,true,true,true,true])}
describe('the underworks',()=>{
   it('gives the thorn to whoever lights all three bulbs, and cuts the way out with it',()=>{
      const h=alone(below()),clear=watched(h);bulbs(h)
      clear()
   })
   it('empties the lake, looses the rafts and fills it again',()=>{
      const h=alone(below(...armed)),clear=watched(h);drain(h);expect(h.run.falls).toBe(0)
      clear()
   })
   it('crosses on the rafts and shoots up with the basket',()=>{
      const h=alone(below(...armed,'raftA','raftB','raftC')),clear=watched(h);cross(h);expect(h.run.falls).toBe(0)
      // Once: where the basket shoots up through the hatch, and the lens after it.
      clear(1)
   })
   it('cuts the three roots up there, and takes the wheel out of the knot',()=>{
      const h=alone(below(...armed,'raftA','raftB','raftC','basket')),clear=watched(h);place(h,70,25.8,gantryY);roots(h);expect(h.run.falls).toBe(0)
      clear(2)
   })
   it('opens a tin with the thorn, and with nothing else',()=>{
      const h=below(...armed),[tin]=h.run.tins
      h.run.trail.deep.tide.wind();h.wait(8)
      for(const e of h.run.enemies)if(e!==tin)e.hit=9
      place(h,tin.p.x+1.2,5.2,tide.causeway,-Math.PI/2);h.run.hero.immune=30
      tin.pop(h.run);expect(tin.hit).toBe(-1);tin.bop(h.run);expect([tin.hit,tin.mood]).toEqual([-1,'dizzy'])
      h.go(tin.p.x+1,5.2,{patience:1});h.step({shoot:true});h.wait(.3);expect([tin.bare,tin.hit]).toEqual([true,-1])
      h.wait(.3);tin.p.set(h.run.hero.p.x-.9,h.run.hero.p.y,h.run.hero.p.z);h.step({shoot:true});h.wait(.3);expect(tin.hit).toBeGreaterThanOrEqual(0)
   })
   it('lets nobody drown: the syrup gives him back where he stood',()=>{
      const h=alone(below(...armed));place(h,50,-3,cellarY);h.wait(.6)
      h.leap(50,6,{dash:false});h.wait(2.4);expect(h.run.falls).toBe(1);expect(h.run.hero.p.y).toBeCloseTo(cellarY,1);expect(h.run.journal.hearts).toBe(2)
   })
})
