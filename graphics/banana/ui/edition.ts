import {berryLore,type Lore} from '../../berry/ui/song'
import type {Edition,Tale} from '../../berry/ui/screen'
import {STORY,type Line} from '../../../src/game/story'
import {hourAt} from '../game/sky'
import {areas} from '../game/route'
import {floorY,hall,highDeck,indoors,landingY,lowDeck,perch,press,slabs,towers,upper,yard} from '../stage/plan'
import {drawChart,mapX,mapY} from './chart'

const spots={
   gallery:{name:'The Gallery',blurb:'From up here one can see the whole machine. The loading door at its end leads out to the harbour.'},
   yard:{name:'The Crane Yard',blurb:'Four containers and a magnet. The big switch is on the roof of the crane house.'},
   towers:{name:'The Belt Towers',blurb:'One paddle turns both belts at once. Up the lane is where the barrels come from.'},
   below:{name:'Under the Quay',blurb:'An old plank walk, and nothing but the sea below. A basket goes up and down.'},
   floor:{name:'The Hall Floor',blurb:'Boilers, wheels and the Banana Patrol. The crates beside the belt lead back up.'},
   landing:{name:'The Landing',blurb:'The great belt ends here, right in front of the freight lift. The gear board hangs on the wall beside it.'},
   line:{name:'The Stamping Line',blurb:'Five stamps, one march. Run when they go up.'},
   rig:{name:'The Moving Floors',blurb:'Three floors on one rig. A target makes two of them change places.'},
   east:{name:'The Walk in the East',blurb:'The big switch up here lights the boilers. A line leads down to them.'},
   decks:{name:'Between the Boilers',blurb:'Two vents share one boiler. Whichever blows alone blows twice as high.'},
   walk:{name:'The Hung Walk',blurb:'Right under the roof. The big wheel stands here, and at the end there is a gutter.'},
   balcony:{name:'The Foreman’s Balcony',blurb:'From here somebody kept an eye on everything.'}
}
function location(run:Tale){
   const {x,y,z}=run.hero.p,n=-z
   if(indoors(x,n,y)){
      if(y<floorY-3)return areas[Math.min(2,areas.length-1)]
      if(y>perch.y-1.4)return spots.walk
      if(x>107.3&&y>22)return spots.east
      if(x<33&&n>26&&y>26)return spots.balcony
      if(y>lowDeck.y-1&&x>highDeck.x0-1&&x<lowDeck.x1+1&&n>highDeck.n0-1)return spots.decks
      if(x>press.x0&&x<press.x1&&n>press.n0&&y<press.roof)return spots.line
      if(y>floorY+.1&&slabs.some(q=>x>q.x0&&x<q.x1&&n>q.n0&&n<q.n1))return spots.rig
   }
   if(indoors(x,n,y))return y<19?spots.floor:x>21.6&&n< -21&&y>landingY-1?spots.landing:x<34&&run.journal.completed<1?spots.gallery:areas[Math.min(run.section,areas.length-1)]
   if(x>towers.one.x0-1)return spots.towers
   if(y<upper-1.4)return spots.below
   if(n>yard.n0-1&&x<yard.x1+1)return spots.yard
   return areas[0]
}
export const banana:Edition={
   title:'Banana Factory',areas,location,
   last:'shipping',rest:'The Shipping Hall',again:'Back to the hall',
   guardian:'Bannamageddon',phrases:['D E F G','A F A','G F E D'],
   clear:'Your Banana Factory lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Banana Factory · The Shipping Hall',title:'Bannamageddon remembers',
      quote:'“I was built to send good things to everybody.”',
      words:'The whistle blows every morning again.',saved:'Your journey is saved in the Shipping Hall.',
      unsaved:'The Shipping Hall will keep your place for this visit.'},
   lamps:{craneLight:'The crane yard',beltLight:'The first tower',light1:'The landing',pressLight:'The stamping line',eastLight:'The walk in the east',boilerLight:'Between the boilers',walkLight:'Under the roof',light2:'The Underworks'},
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length,
   stamp:run=>['westSwitch','eastSwitch','feed'].filter(id=>run.journal.flags.has(id)).join()+run.journal.completed,
   chart:(canvas,run)=>drawChart(canvas,run.journal.flags,run.journal.completed),
   hour:hourAt,mapX,mapY
}
export const lore:Lore={...berryLore,level:4,island:'Banana Factory',gate:'The Shipping Hall · Song gate',
   opened:'The gate is open! Put away the melodica to go in.',first:'You did it! The wheels are turning.',
   second:'Left, right. And on!',third:'Now a little lower…',last:'And the last one, long and warm.'}
const tale=STORY[4]
export const story:{intro:Line[];before?:Line[];after?:Line[]}={intro:tale.intro,before:tale.before,after:tale.after}
void hall
