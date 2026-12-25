import type {Aim,Errand} from '../../src/gameplay/errands'
import {balcony,decks,dial,fromC,onDeck,toA,type Deck,halt,leafA,niche,rest,shelf,source,spark} from '../stage/hearths'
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
const trees=(r:Run):Aim=>{
   const has=(id:string)=>r.journal.flags.has(id),hot=r.trail.ember>0,at=(id:string)=>r.fires.bowls.find(o=>o.id===id)!.at,{p}=r.hero,up=p.y>8,near=(o:Deck)=>up&&Math.hypot(p.x-o.x,p.z+o.n)<5.4
   if(has('leafTie'))return hot||near(decks.c)?{at:at('flameLeaves'),hint:'Over the bridge with the flame'}:{at:at('leafB'),hint:'Take fire from the bowl'}
   if(has('leafB'))return near(decks.b)?{at:onDeck(decks.c,fromC,3.9,.9),hint:'Set fire to the knot that holds the bridge'}:up?{at:onDeck(decks.b,toA,3),hint:'Over to the next tree, by vine'}:{at:r.book.get('groveCap').at,hint:'Up into the tree by mushroom'}
   if(has('leafA'))return up?{at:at('leafB'),hint:'Shoot the flame over to the next tree'}:{at:r.book.get('groveCap').at,hint:'Up into the tree by mushroom'}
   return hot?{at:up?at('leafA'):r.book.get('groveCap').at,hint:'Up into the tree by mushroom'}:{at:at('groveFire'),hint:'Take fire from the bowl'}
}
export const flames:(readonly [id:string,name:string,lamp:string,guide?:(r:Run)=>Aim])[]=[['flameWater','The Flame of Water','fallsLight',water],['flameBreath','The Flame of Breath','headLight',breeze],['flameStone','The Flame of Stone','courtLight',floor],['flameLeaves','The Flame of Leaves','groveLight',trees]]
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
   {id:'boots',title:'The shrine with the wings',
      known:r=>r.journal.flags.has('shrineOpen'),
      note:()=>'Beside the temple a little shrine has opened. There are wings on its door.',
      done:r=>r.journal.carries('boots'),
      here:r=>r.hero.p.y>11&&Math.hypot(r.hero.p.x,r.hero.p.z)<16,
      aim:r=>({at:r.book.get('bootsChest').at,hint:'The little shrine beside the temple'})},
   {id:'temple',title:'What roars in the temple',main:true,
      known:r=>r.gate.open,
      note:r=>{const f=r.journal.flags;return f.has('zilly')?'The hill is Grapezilla, asleep, and the big drum in the cave is what her heart keeps time with. Somebody ought to play it its song.':f.has('hallOpen')?'A shadow with teeth, as high as a house. But it only ever stays on that one wall.':'The door stands open. It is dark in there, and something roars.'},
      done:r=>r.jan.song,
      aim:r=>r.gate.open?r.hollow.objective:undefined},
   {id:'mama',title:'Five knots in her dream',main:true,
      known:r=>r.jan.song,
      note:()=>'Grapezilla walks in her sleep, with the temple on her back, and she walks towards the village. Something grey has tied five knots into her dream.',
      done:r=>r.journal.flags.has('container'),
      tally:r=>[5-r.colossus.left,5],
      here:r=>r.colossus.up,
      aim:r=>r.colossus.awake?r.colossus.home.objective:r.colossus.objective},
   {id:'muscat',title:'The little bunch',
      known:r=>r.journal.flags.has('met:mama')||r.brood.found>0,
      note:r=>r.brood.complete?'All five are home. Mama Muscat has something in the soup for you.':'Do, Re, Mi, Fa and Sol are playing hide-and-seek, and nobody is looking for them. They giggle when somebody comes near, and follow whoever finds them home to the village.',
      done:r=>r.journal.flags.has('muscat')&&r.journal.inventory.has('star1'),
      tally:r=>[r.brood.found,5],
      here:r=>r.brood.kids.some(k=>k.state==='row')&&r.brood.found===5||r.brood.complete,
      aim:r=>r.journal.flags.has('muscat')?{at:r.book.items.find(o=>o.id==='star1')!.at,hint:'A Star Seed, out of the soup!'}:r.brood.found===5?{at:r.book.get('mama').at,hint:'Take the little ones home'}:undefined}
]
