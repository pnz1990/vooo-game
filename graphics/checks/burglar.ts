import {V} from '../src/math'
import {boughs,east,northEast,south,southEast,southWest} from '../cherry/stage/crown'
import {knot,nest,pillars,standOf} from '../cherry/stage/canopy'
import {belfry,byCrane,court,cradle,forecourt,grand,landing,pairs,steps,threshold,tier,upon} from '../cherry/stage/terraces'
import {explore} from './explorer'
import {fresh} from './orchard'
import {higher} from './waltz'
import {earned} from './wings'

// Can the riddles of the crown be flown round? Somebody with the parasol and
// all the time in the world tries, with everything he may have by then. That
// he finds nothing only counts if the same somebody does find the way as soon
// as there is one, so each gate is tried twice.
const near=(b:typeof south,x:number,n:number)=>b.on(b.near(x,n).s),spot=(id:string)=>{const o=standOf.get(id)!;return new V(o.x,o.y+.1,-o.n)},top=(i:number)=>new V(pillars[i].x,pillars[i].top,-pillars[i].n)
const highs=[near(southEast,17,-16.6),near(southEast,27,-25.8),spot('window'),top(0),near(south,1,-14),near(south,-3,-30),spot('perch'),near(southWest,-16,-14.6)]
const wheeled=['parasol','perchLight','wheel1','wheel2'],lit=[...wheeled,'wheel3','windRoad','eastLight']
interface Gate{has:string[];key:string[];from:V[];to:V[];beyond:string[]}
export const gates:Record<'wheels'|'bees'|'door',Gate>={
   wheels:{has:wheeled,key:['wheel3','windRoad'],from:highs,to:[near(east,24,-7.1),near(east,33,-8.6),near(east,42,-8.6),spot('dock')],
      beyond:['dock','east','hollyhock','northEast','lookout','door','knot','stair','nest']},
   bees:{has:lit,key:['dinnerBell'],from:[...highs,spot('dock'),near(east,38,-8.9),near(east,30,-8.3),near(east,22.6,-6.8),top(1)],to:[near(northEast,18.6,12.4),near(northEast,24,16.6),spot('hollyhock'),spot('lookout')],
      beyond:['hollyhock','northEast','lookout','door','knot','stair','nest']},
   door:{has:[...lit,'dinnerBell','sawEye'],key:['watcher'],from:[near(northEast,20,13.6),near(northEast,26.4,18.4),spot('hollyhock'),spot('lookout'),top(2),near(boughs[3],20,4.6)],to:[new V(knot.x,knot.floor,-knot.n),new V(34.7,122,-18.5),new V(31,110,-24),new V(36,114,-12)],
      beyond:['knot','stair','nest']}
}
export function burgle(id:keyof typeof gates,open:boolean,ticks:number,seed=1){
   const {has,key,from,to,beyond}=gates[id],run=fresh('perchLight',3,[...earned,'light3',...has,...open?key:[]],4)
   return explore(run,from,to,q=>{
      const w=q.trail.canopy.where(),p=q.hero.p
      // The root of the bough with the knot leads nowhere: it ends in blossom.
      if(!q.hero.grounded||w==='northEast'&&northEast.near(p.x,-p.z).s<northEast.near(17.4,11.6).s)return
      return beyond.includes(w)?w:undefined
   },{ticks,seed})
}
// And those of the terraces. The crane is the only way up to the bell house,
// the stair the only way on from there, and the waltz the only key to his gate.
// For her there is nothing to open that somebody without hands would find, so
// the counter-check lends him a wind that blows higher than any does up here.
const over=(o:{x:number;n:number;y:number},lift=.2)=>new V(o.x,o.y+lift,-o.n),sky=pillars.find(o=>o.id==='skyWell')!
interface Height{flags:string[];key:string[];home:string;done:number;from:()=>V[];to:V[];beyond:string[];low:number;gale?:number;limit?:number}
export const heights:Record<'crane'|'stair'|'king',Height>={
   crane:{flags:['stepsLight'],key:[],home:'stepsLight',done:4,gale:154,low:98,
      from:()=>[over(nest),over(steps),...pairs.map(o=>o.at.clone().add(new V(0,2.4,0))),byCrane(7,5,.3),byCrane(-9,3,.3),byCrane(0,-12,.3),byCrane(2,13,.3),new V(sky.x,sky.top,-sky.n)],
      to:[over(belfry),over(tier),over(landing),over(cradle)],beyond:['belfry','tier','stair','cradle','forecourt','court']},
   stair:{flags:['stepsLight','crane','flown','bellLight'],key:['grandStair'],home:'bellLight',done:4,low:126,
      from:()=>[over(belfry),upon(belfry,87,15,.2),upon(belfry,82,14,.2),over(tier)],
      to:[over(landing),over(cradle),over(forecourt)],beyond:['cradle','forecourt','court','stair']},
   king:{flags:['stepsLight','crane','flown','bellLight','grandStair','light5','tablet'],key:['songGate'],home:'light5',done:5,limit:6,low:138,
      from:()=>[over(forecourt),upon(forecourt,threshold.x,threshold.n-2,.2),upon(forecourt,117,36,.2),grand.at(grand.length-1).add(new V(0,.2,0)),over(landing),over(cradle)],
      to:[over(court),upon(court,108,36,.2),upon(court,101,28,.2)],beyond:['court']}
}
export function scale(id:keyof typeof heights,open:boolean,ticks:number,seed=1){
   const {flags,key,home,done,from,to,beyond,low,gale,limit=5}=heights[id],top=sky.top,run=fresh(home,done,[...higher,'light3','light4',...flags,...open?key:[]],limit)
   if(open&&gale)sky.top=gale
   const spots=from()
   try{
      return explore(run,spots,to,q=>{
         const w=q.trail.terraces.where()
         return q.hero.grounded&&beyond.includes(w)?w:undefined
      },{ticks,seed,low,wide:175})
   }finally{sky.top=top}
}
