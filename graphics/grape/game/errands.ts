import type {Aim,Errand} from '../../src/gameplay/errands'
import {balcony,dial,halt,leafA,niche,rest,shelf,source,spark} from '../stage/hearths'
import {V} from '../../src/math'
import type {Run} from './run'

// What there is to do for each flame, once he is there.
const water=(r:Run):Aim=>{
   const lit=r.journal.flags.has('fallsRest'),hot=r.trail.ember>0
   return hot?lit?{at:shelf,hint:'Through the curtain of water'}:{at:rest,hint:'Up beside the falls, and stay dry'}:lit?{at:rest,hint:'Fetch fire from the second bowl'}:{at:source,hint:'Take fire from the bowl'}
}
const breeze=(r:Run):Aim=>{
   const lit=r.journal.flags.has('breathRest'),hot=r.trail.ember>0
   if(!hot)return lit?{at:halt,hint:'Fetch fire from the second bowl'}:{at:spark,hint:'Take fire from the bowl'}
   return lit?{at:r.hero.p.y>8?niche:new V(leafA.x,r.hero.p.y,leafA.z),hint:'Up the wall on two leaves'}:{at:halt,hint:'Past the caves that breathe'}
}
const middle=new V(dial.x,dial.y,-dial.n),terrace=new V(balcony.x,balcony.y,-balcony.n-.9)
const floor=(r:Run):Aim=>r.hero.p.distanceTo(terrace)<7.5?{at:middle,hint:'Turn the rings until the fire runs in'}:{at:terrace,hint:'Up to the wheels above the court'}
export const flames:(readonly [id:string,name:string,lamp:string,guide?:(r:Run)=>Aim])[]=[['flameWater','The Flame of Water','fallsLight',water],['flameBreath','The Flame of Breath','headLight',breeze],['flameStone','The Flame of Stone','courtLight',floor],['flameLeaves','The Flame of Leaves','groveLight']]
export const errands:Errand<Run>[]=[
   {id:'flames',title:'Four flames for the temple door',main:true,
      note:()=>'Four bowls stand before the temple door, up on the hill, and none of them burns. The jungle has the fire: west, north, east, and high up.',
      done:r=>flames.every(([id])=>r.journal.flags.has(id)),
      tally:r=>[flames.filter(([id])=>r.journal.flags.has(id)).length,4],
      aim:r=>{
         if(r.hero.p.z>62)return {at:r.book.get('hubLight').at,hint:'Down to the lake'}
         const next=flames.filter(([id])=>!r.journal.flags.has(id)).map(([,name,lamp,guide])=>({name,at:r.book.get(lamp).at,guide})).sort((a,b)=>a.at.distanceToSquared(r.hero.p)-b.at.distanceToSquared(r.hero.p))[0]
         return next&&(next.guide&&next.at.distanceTo(r.hero.p)<30?next.guide(r):{at:next.at,hint:next.name})
      }},
   {id:'muscat',title:'The little bunch',
      known:r=>r.journal.flags.has('met:mama')||r.brood.found>0,
      note:r=>r.brood.complete?'All five are home. Mama Muscat has something in the soup for you.':'Do, Re, Mi, Fa and Sol are playing hide-and-seek, and nobody is looking for them. They giggle when somebody comes near, and follow whoever finds them home to the village.',
      done:r=>r.journal.flags.has('muscat')&&r.journal.inventory.has('star1'),
      tally:r=>[r.brood.found,5],
      here:r=>r.brood.kids.some(k=>k.state==='row')&&r.brood.found===5||r.brood.complete,
      aim:r=>r.journal.flags.has('muscat')?{at:r.book.items.find(o=>o.id==='star1')!.at,hint:'A Star Seed, out of the soup!'}:r.brood.found===5?{at:r.book.get('mama').at,hint:'Take the little ones home'}:undefined}
]
