import {beforeAll,expect,it,vi} from 'vitest'
import {Journal} from '../banana/game/journal'
import {at,upper} from '../banana/stage/plan'
import {film} from './film'
import {Hand,east,west} from './foreman'

beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
it('keeps the eye on him all over the docks, on both ways and down the line',()=>{
   const h=new Hand(),{seen}=film(h)
   west(h);h.go(19,71.8);h.go(19,69.6);h.go(19,60);h.go(19,44);h.go(20,37);east(h)
   h.go(93.7,60.6);h.act('eastLine');for(let k=0;k<2000&&h.run.trail.ride;k++)h.step()
   h.wait(.5);h.go(36.6,43.4);h.go(35.2,43.4,{near:1,patience:3});for(let k=0;k<4800&&-h.run.hero.p.z>-20.6;k++)h.step()
   // Off a roof the edge of it is in the way for a blink.
   expect([seen.hidden/seen.frames<.02,seen.close/seen.frames<.02,seen.hidden<12]).toEqual([true,true,true])
   // Only squeezed in between the containers may it change its place at once.
   expect(seen.jumps).toBeLessThan(3)
   expect(seen.ducks).toBeLessThan(10)
   expect(seen.frames).toBeGreaterThan(4000)
},900_000)
it('falls into the harbour, and stands on the quay again with one heart less',()=>{
   const h=new Hand();h.run.hero.set(at(43,40,upper),0);h.wait(.4)
   const safe=h.run.hero.safe.clone()
   h.leap(50,47,{patience:7});h.wait(3)
   expect(h.run.falls).toBe(1);expect(h.run.journal.hearts).toBe(2);expect(h.run.hero.p.distanceTo(safe)).toBeLessThan(6);expect(h.run.hero.grounded).toBe(true)
})
it('remembers a switch that was thrown, and the belt that runs',()=>{
   const h=new Hand();west(h)
   const page=JSON.parse(JSON.stringify(h.run.journal.snapshot())),again=new Hand(new Journal(page))
   expect(again.run.journal.flags.has('westSwitch')).toBe(true);expect(again.run.trail.docks.lights[0]).toBe(1);expect(again.run.trail.docks.gate).toBe(0)
   again.run.journal.flags.add('eastSwitch').add('feed')
   const third=new Hand(new Journal(JSON.parse(JSON.stringify(again.run.journal.snapshot()))));third.wait(1)
   expect(third.run.trail.docks.gate).toBeGreaterThan(.9);expect(third.run.trail.docks.belts.speed.main).toBeGreaterThan(4)
})
it('resumes at the gantry with a clear view along the walk, outside the basket rails',()=>{
   const j=new Journal()
   j.checkpoint='gantryLight'
   j.completed=2
   for(const id of ['light1','light2','rootsOpen','sword','doorCut','basket'])j.flags.add(id)
   const h=new Hand(j),{lens,seen}=film(h)
   expect(lens.distance).toBeGreaterThan(3)
   expect(lens.lens.position.x).toBeGreaterThan(84)
   expect(h.go(72,23.34,{near:.4})).toBe(true)
   expect(seen.hidden+seen.close+seen.jumps).toBe(0)
   expect(h.run.falls).toBe(0)
})
