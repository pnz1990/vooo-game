import {beforeAll,expect,it,vi} from 'vitest'
import {PerspectiveCamera} from 'three'
import {Chase} from '../banana/actors/chase'
import {Journal} from '../banana/game/journal'
import {at,upper} from '../banana/stage/plan'
import {V} from '../src/math'
import {Hand,east,west} from './foreman'

beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
const film=(h:Hand)=>{
   const camera=new PerspectiveCamera(49,16/9,.045,1850),lens=new Chase(camera,h.run),chest=new V(),way=new V()
   lens.reset()
   const seen={frames:0,hidden:0,close:0,jumps:0,ducks:0},where:string[]=[],last=camera.position.clone()
   let far=lens.distance
   let k=0,cut=0
   h.watch=()=>{
      if(++k%2)return
      lens.render(1/60)
      const {trail,hero}=h.run
      if(trail.scene||trail.docks.crane.manned){cut=30;last.copy(camera.position);return}
      seen.frames++
      chest.copy(hero.p).y+=.9;way.subVectors(chest,camera.position)
      const d=way.length();way.normalize()
      if(d>.3&&h.run.floor.ray(camera.position,way,d-.3,0,true)<d-.31){seen.hidden++;if(where.length<12)where.push(h.where.join())}
      if(d<1.15)seen.close++
      if(cut>0)cut--
      // It may duck out of the way of a beam in one go, but comes back slowly.
      else if(camera.position.distanceTo(last)>1.1){seen.ducks++;if(lens.distance>far-.6){seen.jumps++;where.push('jump '+h.where.join()+' '+camera.position.distanceTo(last).toFixed(1))}}
      far=lens.distance
      last.copy(camera.position)
   }
   return {seen,where,lens}
}
it('keeps the eye on him all over the docks, on both ways and down the line',()=>{
   const h=new Hand(),{seen,where}=film(h)
   west(h);h.go(19,71.8);h.go(19,69.6);h.go(19,60);h.go(19,44);h.go(20,37);east(h)
   h.go(93.7,60.6);h.act('eastLine');for(let k=0;k<2000&&h.run.trail.ride;k++)h.step()
   h.wait(.5);h.go(36.6,43.4);h.go(35.2,43.4,{near:1,patience:3});for(let k=0;k<4800&&-h.run.hero.p.z>-20.6;k++)h.step()
   expect([seen.hidden/seen.frames<.02,seen.close/seen.frames<.02,where.filter(w=>!w.startsWith('jump'))]).toEqual([true,true,[]])
   // Only squeezed in between the containers may it change its place at once.
   expect(seen.jumps).toBeLessThan(3)
   expect(seen.ducks).toBeLessThan(10)
   expect(seen.frames).toBeGreaterThan(4000)
},60000)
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
