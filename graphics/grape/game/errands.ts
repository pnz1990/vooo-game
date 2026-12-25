import type {Errand} from '../../src/gameplay/errands'
import type {Run} from './run'

export const flames=[['flameWater','The Flame of Water','fallsLight'],['flameBreath','The Flame of Breath','headLight'],['flameStone','The Flame of Stone','courtLight'],['flameLeaves','The Flame of Leaves','groveLight']] as const
export const errands:Errand<Run>[]=[
   {id:'flames',title:'Four flames for the temple gate',main:true,
      note:()=>'Four bowls stand at the gate under the hill, and none of them burns. The jungle has the fire: west, north, east, and high up.',
      done:r=>flames.every(([id])=>r.journal.flags.has(id)),
      tally:r=>[flames.filter(([id])=>r.journal.flags.has(id)).length,4],
      aim:r=>{
         if(r.hero.p.z>62)return {at:r.book.get('hubLight').at,hint:'Down to the lake'}
         const next=flames.filter(([id])=>!r.journal.flags.has(id)).map(([,name,lamp])=>({name,at:r.book.get(lamp).at})).sort((a,b)=>a.at.distanceToSquared(r.hero.p)-b.at.distanceToSquared(r.hero.p))[0]
         return next&&{at:next.at,hint:next.name}
      }},
   {id:'muscat',title:'The little bunch',
      known:r=>r.journal.flags.has('met:mama')||r.brood.found>0,
      note:r=>r.brood.complete?'All five are home. Mama Muscat has something in the soup for you.':'Do, Re, Mi, Fa and Sol are playing hide-and-seek, and nobody is looking for them. They giggle when somebody comes near, and follow whoever finds them home to the village.',
      done:r=>r.journal.flags.has('muscat')&&r.journal.inventory.has('star1'),
      tally:r=>[r.brood.found,5],
      here:r=>r.brood.kids.some(k=>k.state==='row')&&r.brood.found===5||r.brood.complete,
      aim:r=>r.journal.flags.has('muscat')?{at:r.book.items.find(o=>o.id==='star1')!.at,hint:'A Star Seed, out of the soup!'}:r.brood.found===5?{at:r.book.get('mama').at,hint:'Take the little ones home'}:undefined}
]
