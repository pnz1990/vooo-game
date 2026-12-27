import type {Aim,Errand} from '../../src/gameplay/errands'
import {V} from '../../src/math'
import {canes} from '../parts/roll'
import {middle} from '../parts/steps'
import {mouth} from '../parts/frogs'
import {coil,ground,onTop} from '../stage/land'
import type {Run} from './run'

const nearest=(r:Run,list:readonly V[])=>list.slice().sort((a,b)=>a.distanceToSquared(r.hero.p)-b.distanceToSquared(r.hero.p))[0]
const hill=(r:Run):Aim=>{
   if(!r.roll.free){const left=canes.filter((_,i)=>r.roll.canes[i].gone<0).map(o=>new V(o.x,ground(o.x,o.n),-o.n));return {at:nearest(r,left),hint:'Knock the canes out from under the hill'}}
   return r.floor.stood===r.roll.mover?{at:r.book.get('hillCrystal').at,hint:'Along the top of the rolling hill'}:{at:new V(onTop.x,ground(onTop.x,onTop.n),-onTop.n),hint:'Up on to the hill, from the south'}
}
const steps=(r:Run):Aim=>r.steps.by&&r.steps.listening?{at:middle(r.steps.next),hint:'Jump what the Steps have sung'}:{at:middle(0),hint:'Jump on the Singing Steps'}
const spring=(r:Run):Aim=>{
   const {p}=r.hero,high=p.y>10&&-p.z>38
   if(r.coil.up)return {at:new V(p.x,p.y,p.z),hint:'Lean against the key and walk round'}
   if(!high)return {at:mouth,hint:'Into Gumbo’s bubble'}
   return r.bubble.known?{at:new V(coil.x,coil.y,-coil.n),hint:'Through the needles, with a bubble'}:{at:r.book.get('bubble').at,hint:'Talk to the frog on the shelf'}
}
export const three:readonly (readonly [id:'hill'|'steps'|'coil',name:string,lamp:string,guide?:(r:Run)=>Aim])[]=[['hill','The Rolling Hill','hillLight',hill],['steps','The Singing Steps','stepsLight',steps],['coil','The Coil','pondSign',spring]]
export const errands:Errand<Run>[]=[
   {id:'three',title:'Three things that have stopped',main:true,
      note:()=>'The Rolling Hill does not roll, the Singing Steps do not sing, and the Coil does not turn. By each of them stands a crystal that has gone dark.',
      done:r=>r.great.all,
      tally:r=>[r.great.done,3],
      aim:r=>{
         const next=three.filter(([id])=>!r.great.has(id)).map(([,name,lamp,guide])=>({name,at:r.book.get(lamp).at,guide})).sort((a,b)=>a.at.distanceToSquared(r.hero.p)-b.at.distanceToSquared(r.hero.p))[0]
         if(!r.great.has('coil')&&r.hero.p.y>9&&-r.hero.p.z>38)return spring(r)
         return next&&(next.guide&&(next.at.distanceTo(r.hero.p)<34||r.floor.stood===r.roll.mover)?next.guide(r):{at:next.at,hint:next.name})
      }},
   {id:'drizzle',title:'The cloud that cries',
      known:r=>r.journal.flags.has('saw:drizzle'),
      note:()=>'Behind the Rolling Hill lives a little cloud. It is afraid of everybody who moves.',
      done:r=>r.journal.carries('rain'),
      here:r=>r.where===3,
      aim:r=>({at:r.drizzle.p,hint:'Stand still near the little cloud'})},
   {id:'bale',title:'What shines in the bale',
      known:r=>r.journal.flags.has('saw:bale')||r.journal.flags.has('told:bale'),
      note:r=>r.journal.carries('rain')?'A bale of floss as high as a house, in the east by the stream. No sword gets through it. But floss does not like to get wet.':'A bale of floss as high as a house, in the east by the stream. Something in it shines, and no sword gets through.',
      done:r=>r.bale.taken,
      here:r=>r.bale.by<17,
      aim:r=>r.bale.gone?{at:r.book.get('moon').at,hint:'Take what lay in the bale'}:r.journal.carries('rain')?{at:r.book.get('moon').at,hint:'Play the Rain Song beside the bale'}:undefined}
]
