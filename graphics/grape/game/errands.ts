import type {Aim,Errand} from '../../src/gameplay/errands'
import {balcony,decks,dial,fromC,onDeck,toA,type Deck,halt,leafA,niche,rest,shelf,source,spark,zipAt} from '../stage/hearths'
import {V} from '../../src/math'
import {painted,press} from '../stage/crossing'
import {wallsRead} from './people'
import type {Run} from './run'

// What there is to do for each flame, once he is there.
const water=(r:Run):Aim=>{
   const lit=r.journal.flags.has('fallsRest'),hot=r.trail.ember>0
   return hot?lit?{at:shelf,hint:'Through the curtain of water'}:{at:rest,hint:'Up beside the falls, and stay dry'}:lit?{at:rest,hint:'Fetch fire from the second bowl'}:{at:source,hint:'Take fire from the bowl'}
}
const breeze=(r:Run):Aim=>{
   const lit=r.journal.flags.has('breathRest'),hot=r.trail.ember>0
   if(!hot)return lit?{at:halt,hint:'Fetch fire from the second bowl'}:{at:spark,hint:'Take fire from the bowl'}
   return lit?{at:r.hero.stood>8?niche:new V(leafA.x,r.hero.p.y,leafA.z),hint:'Up the wall on two leaves'}:{at:halt,hint:'Past the caves that breathe'}
}
const middle=new V(dial.x,dial.y,-dial.n),terrace=new V(balcony.x,balcony.y,-balcony.n-.9)
// He has to stand up there. Whoever only walks past below it has not found the way up yet.
const floor=({hero:h}:Run):Aim=>h.stood>balcony.y-.7&&Math.hypot(h.p.x-terrace.x,h.p.z-terrace.z)<8?{at:middle,hint:'Turn the rings until the fire runs in'}:{at:terrace,hint:'Up to the wheels above the court'}
const trees=(r:Run):Aim=>{
   const has=(id:string)=>r.journal.flags.has(id),hot=r.trail.ember>0,at=(id:string)=>r.fires.bowls.find(o=>o.id===id)!.at,{p,stood}=r.hero,up=stood>8,near=(o:Deck)=>up&&Math.hypot(p.x-o.x,p.z+o.n)<5.4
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
      aim:r=>r.journal.flags.has('muscat')?{at:r.book.items.find(o=>o.id==='star1')!.at,hint:'A Star Seed, out of the soup!'}:r.brood.found===5?{at:r.book.get('mama').at,hint:'Take the little ones home'}:undefined},
   {id:'walls',title:'What the walls say',
      known:r=>r.journal.flags.has('walls:asked')||wallsRead(r).length>0,
      note:r=>{const n=wallsRead(r).length;return r.journal.flags.has('walls')?'All three are read. Old Sultana found something in her knitting for it.':n===3?'All three walls are free. Old Sultana, on the bench in the village, is dying to know what is on them.':'Round the lake stand three painted walls: by the Turning Court, in the north, and in the south behind the dell. Dry vines have grown over them, and dry vines burn like straw.'},
      done:r=>r.journal.flags.has('walls')&&r.journal.inventory.has('star2'),
      tally:r=>[wallsRead(r).length,3],
      here:r=>r.journal.flags.has('walls')||wallsRead(r).length===3||painted.some(o=>!r.journal.flags.has(o.id)&&o.at.distanceTo(r.hero.p)<(r.trail.ember>0?40:15)),
      aim:r=>{
         const f=r.journal.flags;if(f.has('walls'))return {at:r.book.items.find(o=>o.id==='star2')!.at,hint:'A Star Seed, out of the knitting!'}
         if(wallsRead(r).length===3)return {at:r.book.get('elders').at,hint:'Tell Old Sultana what is on the walls'}
         const next=painted.filter(o=>!f.has(o.id)).sort((a,b)=>a.at.distanceToSquared(r.hero.p)-b.at.distanceToSquared(r.hero.p))[0]
         return {at:r.book.get(next.id).at,hint:'Burn the vines off the painted wall'}
      }},
   {id:'zip',title:'Once round the temple',
      known:r=>r.journal.flags.has('met:zip'),
      note:r=>r.journal.flags.has('zip')?'A tie with Zip! His grandfather\'s Star Seed hangs over the landing.':'Zip the bat hangs from the highest deck in the Treetops. Jump off after him, open the parasol, stay in the wind behind him, and through nine of his twelve rings.',
      done:r=>r.journal.flags.has('zip')&&r.journal.inventory.has('star3'),
      here:r=>r.zip.flight.on||r.journal.flags.has('zip')||r.hero.p.distanceTo(zipAt)<7,
      aim:r=>r.journal.flags.has('zip')?{at:r.book.items.find(o=>o.id==='star3')!.at,hint:'A Star Seed, over the landing!'}:r.zip.flight.flying?{at:r.zip.flight.aim,hint:'After Zip, through the rings'}:r.zip.flight.on?{at:r.zip.flight.o.line[0],hint:'Jump, and open the parasol'}:{at:r.book.get('zip').at,hint:'A race with Zip'}},
   {id:'press',title:'A good year',
      known:r=>r.journal.flags.has('met:corky'),
      note:r=>r.journal.flags.has('press')?'A whole barrel, and a scarf the colour of it. Corky says it is a very good year.':'Corky has the best grapes and no feet. Tread them for him, on the top terrace: jump when the ring turns gold, and land when it has closed. Twelve good ones fill the barrel.',
      done:r=>r.journal.flags.has('press'),
      tally:r=>[Math.round(r.press.vat.level*12),12],
      here:r=>Math.hypot(r.hero.p.x-press.x,r.hero.p.z+press.n)<9,
      aim:r=>({at:new V(press.x,9.5,-press.n),hint:r.press.vat.on?'Jump when the ring turns gold':'Into the vat, and tread!'})}
]
