import type {Run} from '../banana/game/run'
import type {Bot} from './bot'
import {deliver,enter,fly,round,sneak,talk} from './packer'
import {bulbs,cross,drain,roots} from './diver'
import {Hand,east,west} from './foreman'
import {alone,bigWheel,down,floors,middleWheel,smallWheel,threeWheels} from './miller'
import {dive,first,harbour,out,pendulum,ropes,whistle} from './roofer'
import {clockwork,fourWheels} from './sorter'

const must=(h:Hand,...way:[number,number][])=>{for(const [x,n] of way)if(!h.go(x,n,{patience:20}))throw Error(`to ${x},${n}, but he is at ${h.where}`)}
// The whole factory from the first step on the gallery to the last parcel. Played
// by banana-whole.spec.ts without a picture, and by tools/play.mjs with one.
export function journey(h:Hand,done:(name:string)=>void){
   const {trail}=h.run
   h.wait(1);west(h);done('west');must(h,[19,71.8],[19,69.6],[19,60],[19,44],[20,37]);east(h);done('east')
   must(h,[93.7,60.6]);h.act('eastLine');for(let k=0;k<2000&&trail.ride;k++)h.step()
   h.wait(.5);must(h,[36.6,43.4]);h.go(35.2,43.4,{near:1,patience:3})
   for(let k=0;k<4800&&-h.run.hero.p.z>-20.6;k++)h.step()
   must(h,[32,-23],[31,-24.4]);h.wait(.3);done('light 1')
   alone(h);down(h);smallWheel(h);done('small wheel')
   must(h,[97.3,10],[88,3]);floors(h);done('floors')
   must(h,[82,13]);middleWheel(h);done('middle wheel');bigWheel(h);done('big wheel')
   threeWheels(h);done('light 2')
   // Up again out of curiosity, and down once more.
   must(h,[44,-25],[50,-25]);for(let k=0;k<1500&&h.run.hero.p.y>1;k++)h.step();must(h,[50,-19])
   bulbs(h);done('thorn');drain(h);done('rafts');must(h,[26.6,-6],[40.6,-6.2],[50,-5]);cross(h);done('gantry');roots(h);done('light 3')
   fourWheels(h);done('tower');clockwork(h);done('light 4')
   pendulum(h);out(h);first(h);dive(h,40,2,58);h.wait(.3);done('roof')
   ropes(h);done('ropes')
   // The loft has one door, and it is in the floor.
   h.go(63,15,{patience:3});h.wait(2);must(h,[59.6,5.6],[43,5.6],[34,7]);harbour(h);done('tank');whistle(h);done('light 5')
   enter(h);round(h);round(h);round(h);sneak(h);h.wait(1);fly(h);h.rest();h.wait(1.4);talk(h);done('guardian')
   h.go(h.run.jan.gift.x,-h.run.jan.gift.z,{near:.7});h.wait(.1);deliver(h);h.rest();h.step();done('end')
}
export function play({run,bot,said}:{run:Run;bot:Bot<never>;said(s:string):void}){
   const h=new Hand(undefined,run)
   h.watch=()=>{bot.seconds=h.seconds;bot.watch?.()}
   journey(h,name=>said(`${name}, ${(h.seconds/60).toFixed(1)} min`))
}
