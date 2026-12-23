import {dances} from '../game/encore'
import {button} from '../../berry/ui/kit'
import './encore.css'
import {berryLore,type Lore} from '../../berry/ui/song'
import type {V} from '../../src/math'
import type {Edition,Tale} from '../../berry/ui/screen'
import type {Run} from '../game/run'
import {STORY,type Line} from '../../../src/game/story'
import {hourAt} from '../game/sky'
import {areas} from '../game/route'
import {hollow} from '../stage/hollows'
import {aboard,aloft} from '../stage/heartwood'
import {inside,isleAt} from '../stage/isles'
import {drawChart,mapX,mapY} from './chart'
import {aloftOn} from './cutaway'
import {upThere} from './heights'
import {under} from './plan'

// The first page is a place of its own, and so is the foot of the tree.
const lookout={name:'The Lookout',blurb:'The petal stream leaves from the edge. Lean into it, and it will carry you down to the isles.'}
const foot={name:'The Orchard Floor',blurb:'The ground the great tree stands on. Its trunk is still shut, but the gems are not.'}
const doorstep={name:'The Orchard Floor',blurb:'The ground the great tree stands on. A stair leads up between two roots, and the way in is open.'}
const deck={name:'The Dancers’ Deck',blurb:'Here the whole island danced once a year, round the place where the tree breathes out.'}
function location(run:Tale){
   const {x,y,z}=run.hero.p,j=run.journal
   if(j.flags.has('home')&&(run as unknown as Run).trail.court.here)return {name:areas[5].name,blurb:run.seeds===3?'Three Star Seeds, one new heart. The king still keeps the beat.':'Pitt’s petals carry us back to the hidden seeds. Three grow a Heart Container.'}
   if(j.completed>1&&aboard(x,-z,y))return y>aloft.y-1.5?deck:areas[2]
   if(!j.completed&&j.checkpoint==='home'&&isleAt(x,-z,y)?.id==='first')return lookout
   const isle=y<58&&!inside(x,-z,y)&&!hollow(x,-z,y)?isleAt(x,-z,y)?.id:undefined
   if(isle==='heart')return j.flags.has('rootDoor')?doorstep:foot
   // Whoever has gone back for a gem is where he is.
   if(isle&&isle!=='first')return areas[0]
   return areas[run.section]
}
// Up in the crown he is where he is. Inside the tree there is a window.
const onChart=(run:Tale,{x,y,z}:V)=>{const high=run.journal.completed>3?upThere(x,-z,y):undefined;return high??(run.journal.completed>2&&y>aloft.y-1.5)?high:under(x,-z,y)??aloftOn(x,-z,y)}
const lampName:Record<string,string>={lampLight:'Lamp isle',millLight:'The mill',pondLight:'The pond',light1:'Orchard Gate',farLight:'The far ledge',beachLight:'The beach',light2:'The great flower',trunkLight:'Foot of the trunk',westLight:'West window',light3:'Dancers’ Deck',
   perchLight:'End of the bough',eastLight:'Eastern bough',light4:'The crown',stepsLight:'First terrace',bellLight:'The bell house',light5:'The Song Gate'}
export const cherry:Edition={
   title:'Cherry Sky',areas,location,
   last:'court',rest:'The dancing floor',again:'Back to the court',
   guardian:'King Pitt',phrases:['D B G','D B A','C A F','G'],
   clear:'Your Cherry Sky lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Cherry Sky · The King’s Court',title:'King Pitt remembers',
      quote:'“It was only a hat. The dance was me.”',
      words:'The whole sky waltzes again.',saved:'Your journey is saved on the dancing floor.',
      unsaved:'The dancing floor will keep your place for this visit.'},
   status:run=>(run as unknown as Run).trail.status,
   mapExtra(run){
      if(!run.journal.flags.has('home'))return ''
      const ready=(run as unknown as Run).gifts.canDance
      const stops=dances.map(({lamp,name,seed})=>{
         const found=run.journal.inventory.has(seed)
         if(!ready)return `<span>${found?'★':'☆'} ${name}</span>`
         return button('fly:dance-'+lamp,(found?'★ ':'☆ ')+name,found?'found':'',name+(found?' · Seed found':' · Seed missing'))
      })
      return `<fieldset class="encore" ${ready?'':'disabled'}><legend>${ready?'Pitt’s petal rides':'Land to ride'} · ${run.seeds}/3 seeds</legend>${stops.join('')}</fieldset>`
   },
   lamps:lampName,
   // The petals are good for something here only.
   bag:run=>(run as unknown as Run).gifts.bag.filter(o=>/^Heart/.test(o.name)),
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length,
   stamp:run=>['cloudBell','pondBell','highBell','sawHollows','sealLight','sealGlow','bloom','farLight','beachLight','sawTrunk','trunkLight','rootDoor','paneNorth','windowWest','westLight','trunkWest','trunkEast','windowEast','crownDoor','parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','barrow','dinnerBell','sawEye','watcher','stepsLight','crane','bellLight','grandStair','songGate','metPitt','king','home'].map(x=>Number(run.journal.flags.has(x))).join('')+run.journal.completed,
   chart:(canvas,run)=>drawChart(canvas,run.journal.flags,run.journal.completed),
   hour:hourAt,
   mapX,mapY,pin:onChart
}
export const lore:Lore={...berryLore,level:3,island:'Cherry Sky',gate:'The King’s Terraces · Song gate',
   opened:'The gate is open! Put away the melodica to meet the king.',first:'You did it! The petals are turning.',
   second:'One, two, three. And three more!',third:'Now a little lower…',last:'And the last one, long and warm.'}
const tale=STORY[3]
// Up here he has just caught his crown again when they meet.
const before:Line[]=[
   {who:'cherry',name:'The king with two heads',text:'Phew! That wind. It blew my name away, and now it wants my crown as well. Who are YOU?',mood:'angry'},
   {who:'cherry',name:'The king with two heads',text:'You want it too! Everybody wants it. Well then: may I have this dance?',mood:'angry'},
   {who:'pip',text:'As long as he wears that crown, nobody can bop him. A pebble will knock it right off!'}]
export const story={intro:tale.intro,before,after:tale.after!}
