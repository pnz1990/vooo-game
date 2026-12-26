import {beforeAll,expect,it,vi} from 'vitest'
import {deliver,enter,fly,round,sneak,talk} from './packer'
import {Journal} from '../banana/game/journal'
import {Hand,east,west} from './foreman'
import {alone,bigWheel,down,floors,middleWheel,smallWheel,threeWheels} from './miller'
import {bulbs,cross,drain,roots} from './diver'
import {watchScenes} from './scenes'
import {clockwork,fourWheels} from './sorter'
import {dive,first,harbour,out,pendulum,ropes,whistle} from './roofer'

// The whole factory in one go, from the first step on the gallery to the last
// parcel. Nobody hands him a switch, a wheel or a place to start from, so
// whatever one section leaves behind has to do for the next one.
beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
const walk=(h:Hand,...way:[number,number][])=>{for(const [x,n] of way)expect(h.go(x,n,{patience:20}),`to ${x},${n}, but he is at ${h.where}`).toBe(true)}
it('is played from the first step to the last parcel',()=>{
   const h=new Hand(),{journal,trail}=h.run,log:string[]=[],scenes=watchScenes(h.run)
   const done=(name:string)=>{
      // Whoever stops here and comes back tomorrow finds the factory as he left it.
      const later=new Hand(new Journal(JSON.parse(JSON.stringify(journal.snapshot()))));later.run.resume();later.wait(1.5);if(later.run.trail.scene)later.rest()
      expect(later.run.hero.grounded,'back after '+name).toBe(true);expect(later.run.journal.completed).toBe(journal.completed)
      const [a,b]=[h,later].map(o=>o.run.objective().hint)
      log.push([name.padEnd(14),Math.round(h.seconds)+' s',h.where.join(' '),'| back at',later.where.join(' '),later.run.hero.grounded,'|',a,a===b?'':'BUT LATER: '+b].join(' '))
   }
   h.wait(1);west(h);done('west');walk(h,[19,71.8],[19,69.6],[19,60],[19,44],[20,37]);east(h);done('east')
   walk(h,[93.7,60.6]);h.act('eastLine');for(let k=0;k<2000&&trail.ride;k++)h.step()
   h.wait(.5);walk(h,[36.6,43.4]);h.go(35.2,43.4,{near:1,patience:3})
   for(let k=0;k<4800&&-h.run.hero.p.z>-20.6;k++)h.step()
   walk(h,[32,-23],[31,-24.4]);h.wait(.3);expect(journal.completed).toBe(1);done('light 1')
   alone(h);down(h);smallWheel(h);done('small wheel')
   walk(h,[97.3,10],[88,3]);floors(h);done('floors')
   walk(h,[82,13]);middleWheel(h);done('middle wheel');bigWheel(h);done('big wheel')
   threeWheels(h);done('light 2')
   // Up again out of curiosity, and down once more.
   walk(h,[44,-25],[50,-25]);for(let k=0;k<1500&&h.run.hero.p.y>1;k++)h.step();walk(h,[50,-19])
   bulbs(h);done('thorn');drain(h);done('rafts');walk(h,[26.6,-6],[40.6,-6.2],[50,-5]);cross(h);done('gantry');roots(h);done('light 3')
   fourWheels(h);done('tower');clockwork(h);expect(journal.completed).toBe(4);done('light 4')
   pendulum(h);out(h);first(h);dive(h,40,2,58);h.wait(.3);done('roof')
   ropes(h);done('ropes')
   // The loft has one door, and it is in the floor.
   h.go(63,15,{patience:3});h.wait(2);walk(h,[59.6,5.6],[43,5.6],[34,7]);harbour(h);done('tank');whistle(h);done('light 5')
   enter(h);round(h);round(h);round(h);sneak(h);h.wait(1);fly(h);h.rest();h.wait(1.4);talk(h);done('guardian')
   h.go(h.run.jan.gift.x,-h.run.jan.gift.z,{near:.7});h.wait(.1);deliver(h);h.rest();h.step();done('end')
   // LOG=1 prints the journey: when, where, where a return would start, and what Pip says.
   if(process.env.LOG)process.stderr.write('\n'+log.join('\n')+'\n')
   expect(h.run.showEnd).toBe(true);expect(journal.completed).toBe(6)
   expect(scenes.seen.size).toBeGreaterThan(20);expect(scenes.shut).toEqual([])
},300000)
