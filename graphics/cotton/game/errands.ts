import type {Aim,Errand} from '../../src/gameplay/errands'
import {V} from '../../src/math'
import {canes} from '../parts/roll'
import {middle} from '../parts/steps'
import {mouth} from '../parts/frogs'
import {clouds} from '../parts/climb'
import {stars} from '../parts/mobile'
import {coil,ground,onTop} from '../stage/land'
import {gate} from '../stage/village'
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
   {id:'lullaby',title:'A song for people who cannot sleep',main:true,
      known:r=>r.journal.flags.has('met:nod')||r.great.done>0||r.journal.flags.has('tablet'),
      note:()=>'In the village of Nod stands an old Echo Tablet. The song on it is said to be so quiet that nobody has ever heard its end awake.',
      done:r=>r.journal.flags.has('lullaby'),
      here:r=>r.where===5,
      aim:r=>({at:r.book.get('tablet').at,hint:'The Echo Tablet in Nod'})},
   {id:'lake',title:'The round thing in the lake',main:true,
      known:r=>r.great.all,
      note:r=>r.jan.awake?'Sir Floofalot remembers.':r.jan.song?'Somebody stands on it who lets nobody pass, and does not know why.':'Three rings shine on the water, one within the other. They are waiting for a song.',
      done:r=>r.journal.flags.has('home'),
      here:r=>r.jan.battling,
      aim:r=>r.journal.flags.has('lullaby')?r.jan.objective():undefined},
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
      aim:r=>r.bale.gone?{at:r.book.get('moon').at,hint:'Take what lay in the bale'}:r.journal.carries('rain')?{at:r.book.get('moon').at,hint:'Play the Rain Song beside the bale'}:undefined},
   {id:'sheep',title:'Seven sheep, and nobody asleep',
      known:r=>r.journal.flags.has('met:dragee')||r.journal.flags.has('saw:sheep'),
      note:()=>'Dame Dragée counts sheep. They would have to go through the little gate, one after the other. Six walk away from whoever comes near. The black one does not.',
      done:r=>r.journal.inventory.has('star1'),tally:r=>[r.flock.counted,7],
      here:r=>r.where===6,
      aim:r=>r.flock.done?{at:r.book.items.find(o=>o.id==='star1')!.at,hint:'A Star Seed, from the cap of Dame Dragée'}:{at:new V(gate.x,ground(gate.x,gate.n),-gate.n),hint:'Bring the sheep through the little gate'}},
   {id:'stars',title:'Seven stars on threads',
      known:r=>r.journal.flags.has('met:nonpareil')||r.mobile.shining>0,
      note:r=>r.journal.carries('boomerang')?'When the moon goes by, a star rings and shines for a while. All seven have to shine at the same time.':'Seven stars hang over the lake and wait for the moon. But the moon has fallen out of the sky.',
      done:r=>r.journal.inventory.has('star2'),tally:r=>[r.mobile.done?7:r.mobile.shining,7],
      here:r=>r.mobile.shining>0,
      aim:r=>r.mobile.done?{at:r.book.items.find(o=>o.id==='star2')!.at,hint:'The star that has let go'}:r.journal.carries('boomerang')?{at:nearest(r,stars.filter((_,i)=>r.mobile.left[i]<=0)),hint:'Throw the moon at all seven stars'}:undefined},
   {id:'clouds',title:'A bed on the clouds',
      known:r=>r.journal.flags.has('met:nougat')||r.floor.stood!==undefined&&r.climb.movers.includes(r.floor.stood),
      note:()=>'Clouds lie over the west of the lake, one above the other. They sink under whoever stands on them, and in the rain there are none.',
      done:r=>r.journal.inventory.has('star3'),
      here:r=>r.climb.movers.includes(r.floor.stood!),
      aim:r=>({at:r.climb.movers.includes(r.floor.stood!)?r.book.items.find(o=>o.id==='star3')!.at:new V(clouds[0].x,clouds[0].y,-clouds[0].n),hint:'From cloud to cloud'})}
]
