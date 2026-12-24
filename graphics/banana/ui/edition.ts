import {berryLore,type Lore} from '../../berry/ui/song'
import type {Edition,Tale} from '../../berry/ui/screen'
import {STORY,type Line} from '../../../src/game/story'
import {hourAt} from '../game/sky'
import {areas} from '../game/route'
import {cave,chamber,far,floorY,gantryY,hall,highDeck,indoors,landingY,lowDeck,perch,press,slabs,towers,upper,yard} from '../stage/plan'
import {drawChart,mapX,mapY} from './chart'
import {below,cellarPin,drawCellar} from './cellar'
import type {Run} from '../game/run'
import {drawShaft,shaftPin,within} from './shaft'
import {aloft,drawRoofs,roofPin} from './roofs'
import {inTower} from '../stage/tower'
import {depot,inVault,loge} from '../stage/depot'
import {around,drawRound,roundPin} from './round'
import {lampName} from '../../world/names'

// The label he wears is something only this island knows about.
const towerOf=(run:Tale)=>(run as unknown as Run).trail.tower
const roofsOf=(run:Tale)=>(run as unknown as Run).trail.roofs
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
   balcony:{name:'The Foreman’s Balcony',blurb:'From here somebody kept an eye on everything.'},
   roots:{name:'The Root Chamber',blurb:'The jungle next door has come in through the walls. It holds on to a thorn of its own.'},
   lake:{name:'The Syrup Lake',blurb:'A whole lake of banana syrup. The red wheel in the west lets it out, and what swims comes up with it again.'},
   bed:{name:'The Ground of the Lake',blurb:'Nobody has walked here for a long time. Three rafts are tied to the path.'},
   gantry:{name:'Under the Vault',blurb:'Three thick roots end up here, one in the west, one in the east, one in the south.'},
   shore:{name:'The Far Shore',blurb:'The fourth wheel hung over this bank. A tunnel leads back to where the thorn grew.'},
   tunnel:{name:'The Old Tunnel',blurb:'A bridge on two ropes makes it a short way back.'},
   bridge:{name:'The Letter Bridge',blurb:'High over the yard. On the other side stands the tower.'},
   reception:{name:'The Reception',blurb:'Whoever comes in gets a label. The big tube reads it and does the rest.'},
   gifts:{name:'The Hanging Presents',blurb:'Nobody ever unpacked them. Whoever does has a floor.'},
   ledge:{name:'The Ledge',blurb:'The first of three valves stands here. They let the air back into the tubes.'},
   ring:{name:'The Sorting Ring',blurb:'It turns and turns. Behind each flap is a deck, and each flap knows one label.'},
   street:{name:'The Stamping Street',blurb:'The belt runs against us, and the stamps do not ask. The last label is the one that counts.'},
   trays:{name:'The Trays',blurb:'From the letters up to the clock, over the top, and down again.'},
   letters:{name:'The Letters Nobody Got',blurb:'Soft to land on. The tube with the arrow goes back up.'},
   office:{name:'The Dead Letter Office',blurb:'Only for letters without a label. Water washes ink away.'},
   clock:{name:'The Clock Chamber',blurb:'It stopped on the day the factory did.'},
   ticking:{name:'The Clock Chamber',blurb:'Tick, tock. Every wheel turns again, and the hands show what shift it is.'},
   terrace:{name:'The Clock Balcony',blurb:'Whoever winds the clock has the best view of the island. One blow on the time clock, and the next shift begins.'},
   camp:{name:'The Roofers’ Camp',blurb:'They only wanted to mend one tile. That was long ago, and it is very pleasant here.'},
   zinc:{name:'The Roof of the Hall',blurb:'By day warm air comes out of the flues. By night the baskets run, and everybody snores.'},
   palms:{name:'The House of Glass',blurb:'Moonflowers grow here. They open by night, and they carry whoever climbs on them.'},
   doves:{name:'The Pigeons',blurb:'There is no stair. Who needs a stair?'},
   mast:{name:'The Big Banana',blurb:'It turns with the wind: along the roof by day, out to sea by night.'},
   west:{name:'The Western Line',blurb:'Baskets on a rope, high over the harbour. A round disc lifts the arm out of the way.'},
   other:{name:'The Eastern Line',blurb:'It runs the other way round, past the water tank.'},
   tank:{name:'The Water Tank',blurb:'The wheel up here opens the big flues.'},
   star:{name:'The Nest on the Chimney',blurb:'Somebody collects everything that glitters.'},
   gateway:{name:'The Big Gate',blurb:'It has a bow on it, like everything that leaves this house.'},
   round:{name:'The Shipping Hall',blurb:'Somebody in here has been packing for eighty years. Nobody ever told him to stop.'},
   sending:{name:'The Shipping Hall',blurb:'Four parcels are still going round. Each has a picture on it, and so has each door.'},
   open:{name:'The Shipping Hall',blurb:'All doors are open, and the bread is still warm.'},
   loge:{name:'The Round Gallery',blurb:'They all stood up here and watched him. The warm air comes up this far.'},
   whistle:{name:'The Great Whistle',blurb:'It has five voices, and the whole island can hear it: you may go home now.'}
}
function location(run:Tale){
   const {x,y,z}=run.hero.p,n=-z
   if(around(run.hero.p)){const {flags}=run.journal;return inVault(x,n,y)&&x<depot.x-depot.r?spots.gateway:y>loge.y-1?spots.loge:flags.has('home')?spots.open:flags.has('container')?spots.sending:spots.round}
   if(inTower(x,n,y,.4)){
      const w=towerOf(run).where()
      return spots[w==='chamber'||w==='shelf'?run.journal.flags.has('pendulum')?'ticking':'clock':w==='trays'||w==='crown'||w==='high'?'trays':w==='street'||w==='arrival'||w==='end'?'street':w==='letters'||w==='gangway'&&y<40?'letters':w==='office'?'office':w==='gifts'||w==='west'?'gifts':w==='ledge'?'ledge':w==='reception'||w==='gangway'?'reception':'ring']
   }
   if(aloft(run.hero.p)){
      const w=roofsOf(run).at
      return spots[w==='balcony'?'terrace':w==='camp'?'camp':w==='palms'?'palms':w==='dove'?'doves':w==='mast'?'mast':w==='west'?'west':w==='east'?'other':w==='tank'?'tank':w==='star'?'star':w==='whistle'?'whistle':'zinc']
   }
   if(n<-31.4&&y>38&&n>-46.2)return spots.bridge
   if(indoors(x,n,y)){
      if(below(run.hero.p)){
         if(n<cave.n0-.4)return x>chamber.x1?spots.tunnel:x>chamber.x0-1?spots.roots:areas[2]
         return y>gantryY-1?spots.gantry:y<-2?spots.bed:x>far.x0-1&&n<14.4?spots.shore:spots.lake
      }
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
   guardian:'Bannamageddon',phrases:['D E','F G','A F','A G F','E D'],
   clear:'Your Banana Factory lanterns, treasures and progress will be cleared. The other islands are kept.',
   ending:{stamp:'Banana Factory · The Shipping Hall',title:'Bannamageddon remembers',
      quote:'“I was built to send good things to everybody.”',
      words:'The whistle blows every morning again.',saved:'Your journey is saved in the Shipping Hall.',
      unsaved:'The Shipping Hall will keep your place for this visit.'},
   lamps:lampName.banana,
   treasure:run=>run.book.items.filter(o=>o.kind==='gem').length,
   stamp:run=>(around(run.hero.p)?'round'+[...run.journal.flags].filter(id=>/^(to[JTPB]\w+|mended|home)$/.test(id)).join():'')+['westSwitch','eastSwitch','feed'].filter(id=>run.journal.flags.has(id)).join()+run.journal.completed+(below(run.hero.p)?'cellar'+[...run.journal.flags].filter(id=>/^(raft|root|swing)|^(tunnel|sword|wheelF)$/.test(id)).join():'')+(within(run.hero.p)?'tower'+towerOf(run).label+[...run.journal.flags].filter(id=>/^(gift\d|air[ABC]|spineOn)$/.test(id)).join():'')+(aloft(run.hero.p)?'roofs'+Math.round(roofsOf(run).vane.angle*9)+[...run.journal.flags].filter(id=>/^(stay[ABC]|draft|whistle|nightShift)$/.test(id)).join():''),
   chart:(canvas,run)=>around(run.hero.p)?drawRound(canvas,run.journal.flags):aloft(run.hero.p)?drawRoofs(canvas,run.journal.flags,roofsOf(run).vane.angle):within(run.hero.p)?drawShaft(canvas,run.journal.flags,towerOf(run).label):(below(run.hero.p)?drawCellar:drawChart)(canvas,run.journal.flags,run.journal.completed),
   pin:(run,at)=>around(run.hero.p)?roundPin(at):aloft(run.hero.p)?roofPin(at):within(run.hero.p)?shaftPin(at):below(run.hero.p)?cellarPin(at):undefined,
   hour:hourAt,mapX,mapY
}
export const lore:Lore={...berryLore,level:4,island:'Banana Factory',gate:'The Great Whistle · Song gate',
   opened:'All eleven notes! Put away the melodica, and listen.',first:'You did it! The wheels are turning.',
   second:'Left, right. And on!',third:'Now a little lower…',last:'And the last one, long and warm.'}
const tale=STORY[4]
export const story:{intro:Line[];before?:Line[];after?:Line[]}={intro:tale.intro,before:tale.before,after:tale.after}
void hall
