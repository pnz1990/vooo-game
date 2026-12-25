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
      }}
]
