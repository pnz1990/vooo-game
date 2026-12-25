import {neutral,type Orders,type Player} from '../src/gameplay/player'
import {tick} from '../cherry/game/run'
import {V} from '../src/math'

// Whatever island he is on, this is all it takes to try every way through it.
export interface Goer{hero:Player;trail:{reset():void};spill?:unknown;down:number;journal:{hearts:number};step(o:Orders):void}

// Dashing or not, how many jumps (three stands for a late second one, four for
// two and then the parasol), and for how many seconds.
export type Move=[dash:boolean,jumps:number,time:number]
export const every:Move[]=[[true,0,.25],[true,1,2],[true,2,2],[false,2,2],[true,3,2]]
// Everything a stubborn player could stand on. From each patch of ground it
// tries every direction with a walk, a sprint, one jump and two, all with the
// real rules, and goes on from wherever those end.
export function flood(run:Goer,from:V,within:(p:V)=>boolean,seen:(p:V)=>void,{grid=.5,turns=12,limit=9000,moves=every,settle=0}={}){
   const h=run.hero,key=(p:V)=>`${Math.round(p.x/grid)},${Math.round(p.z/grid)},${Math.round(p.y/.4)}`
   const queue=[from.clone()],known=new Set([key(from)])
   let tried=0
   while(queue.length&&tried<limit){
      const at=queue.shift()!
      tried++
      for(let k=0;k<turns;k++)for(const [dash,jumps,time] of moves){
         const a=k*2*Math.PI/turns,east=Math.sin(a),north=Math.cos(a)
         run.trail.reset();run.spill=undefined;run.down=0
         h.set(at,Math.PI-a);h.immune=9
         // On something that moves he has its speed before he can leap.
         for(let i=0;i<settle;i++)run.step({...neutral(),hold:true})
         let second=false
         for(let i=0;i<time/tick;i++){
            const o=neutral();o.east=east;o.north=north;o.dash=dash
            o.hold=true
            if(jumps&&i===0)o.jump=true
            // The second jump at the top, or late, on the way down.
            if(jumps>1&&!second&&i>0&&(jumps!==3?h.v.y<.4:h.v.y< -5)){o.jump=true;second=true}
            if(jumps===4&&second&&h.v.y<-.3&&i%5===0&&!h.grounded)o.jump=!(run as {glide?:{up:unknown}}).glide?.up
            run.step(o)
            run.journal.hearts=3
            if(run.spill||!within(h.p))break
            seen(h.p)
            if(h.grounded&&i>6){
               const id=key(h.p)
               if(!known.has(id)){known.add(id);queue.push(h.p.clone())}
               if(jumps)break
            }
         }
      }
   }
   return {patches:known.size,left:queue.length}
}
