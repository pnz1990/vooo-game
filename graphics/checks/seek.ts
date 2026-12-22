import {neutral} from '../berry/game/player'
import {tick,type Run} from '../cherry/game/run'
import {V} from '../src/math'

// Dashing or not, how many jumps (three stands for a late second one), and
// for how many seconds.
export type Move=[dash:boolean,jumps:number,time:number]
export const every:Move[]=[[true,0,.25],[true,1,2],[true,2,2],[false,2,2],[true,3,2]]
// Everything a stubborn player could stand on. From each patch of ground it
// tries every direction with a walk, a sprint, one jump and two, all with the
// real rules, and goes on from wherever those end.
export function flood(run:Run,from:V,within:(p:V)=>boolean,seen:(p:V)=>void,{grid=.5,turns=12,limit=9000,moves=every}={}){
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
         let second=false
         for(let i=0;i<time/tick;i++){
            const o=neutral();o.east=east;o.north=north;o.dash=dash
            o.hold=true
            if(jumps&&i===0)o.jump=true
            // The second jump at the top, or late, on the way down.
            if(jumps>1&&!second&&i>0&&(jumps===2?h.v.y<.4:h.v.y< -5)){o.jump=true;second=true}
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
