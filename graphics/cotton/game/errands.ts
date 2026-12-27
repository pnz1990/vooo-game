import type {Aim,Errand} from '../../src/gameplay/errands'
import {V} from '../../src/math'
import {canes} from '../parts/roll'
import {middle} from '../parts/steps'
import {ground,onTop} from '../stage/land'
import type {Run} from './run'

const nearest=(r:Run,list:readonly V[])=>list.slice().sort((a,b)=>a.distanceToSquared(r.hero.p)-b.distanceToSquared(r.hero.p))[0]
const hill=(r:Run):Aim=>{
   if(!r.roll.free){const left=canes.filter((_,i)=>r.roll.canes[i].gone<0).map(o=>new V(o.x,ground(o.x,o.n),-o.n));return {at:nearest(r,left),hint:'Knock the canes out from under the hill'}}
   return r.floor.stood===r.roll.mover?{at:r.book.get('hillCrystal').at,hint:'Along the top of the rolling hill'}:{at:new V(onTop.x,ground(onTop.x,onTop.n),-onTop.n),hint:'Up on to the hill, from the south'}
}
const steps=(r:Run):Aim=>r.steps.by&&r.steps.listening?{at:middle(r.steps.next),hint:'Jump what the Steps have sung'}:{at:middle(0),hint:'Jump on the Singing Steps'}
export const three:readonly (readonly [id:'hill'|'steps'|'coil',name:string,lamp:string,guide?:(r:Run)=>Aim])[]=[['hill','The Rolling Hill','hillLight',hill],['steps','The Singing Steps','stepsLight',steps],['coil','The Coil','coilLight']]
export const errands:Errand<Run>[]=[
   {id:'three',title:'Three things that have stopped',main:true,
      note:()=>'The Rolling Hill does not roll, the Singing Steps do not sing, and the Coil does not turn. By each of them stands a crystal that has gone dark.',
      done:r=>r.great.all,
      tally:r=>[r.great.done,3],
      aim:r=>{
         const next=three.filter(([id])=>!r.great.has(id)).map(([,name,lamp,guide])=>({name,at:r.book.get(lamp).at,guide})).sort((a,b)=>a.at.distanceToSquared(r.hero.p)-b.at.distanceToSquared(r.hero.p))[0]
         return next&&(next.guide&&(next.at.distanceTo(r.hero.p)<34||r.floor.stood===r.roll.mover)?next.guide(r):{at:next.at,hint:next.name})
      }}
]
