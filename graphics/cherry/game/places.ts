import {V,TAU,mix} from '../../src/math'
import type {Good,Item} from '../../src/gameplay/atlas'
import type {Point} from '../../src/gameplay/atlas'
import {Course} from '../../src/environment/course'
import {cap,deckOf,isleOf,landing,mouth,paths,terrace,tread,vestibule} from '../stage/isles'
import {brackets,buds,crawl,den,flower,foot,ground,ledge,ledges,lenses,limbOf,polar,shore,slide,spot,stump} from '../stage/hollows'
import {flaky,rimOf,shelfBark,shelfHall,shelfTrunk} from '../stage/shelves'
import {balconies,balconyOf,boards,brackets as fungi,brittle,crown,fungus,ground as earth,aloft,inGap,nest,off,plates,scales,seat,shelfOf,shelf as floorOf,floorY,vine} from '../stage/heartwood'
import {barrow,bees,nest as crow,pillars,south,southEast,southWest,east,northEast,standOf,stepAt,timekeeper,windRoad} from '../stage/canopy'
import {about,ball,carpet,entry,roofAt,tablet,throne,windAt} from '../stage/court'
import {belfry as belfryOf,byCrane,court,cradle,flight,forecourt,grand,landing as halfway,mount,pairs,roost,spring as bounce,steps,threshold,tier,upon} from '../stage/terraces'
import {along,frame} from './winds'

export type {Good,Item}
export type PlaceKind='lantern'|'sign'|'chest'|'bell'|'breeze'|'mushroom'|'gate'|'curtain'|'lens'|'bud'|'breath'|'lid'|'drum'|'perch'
   // The gate that listens, the stone with the tune on it, and spots that are
   // only there to be pointed at.
   |'songGate'|'tablet'|'spot'|'stall'
export interface Place{
   id:string
   kind:PlaceKind
   at:V
   area:number
   text:string
   angle?:number
   // What a signpost shows. See woodSign.
   mark?:number
   needs?:string[]
   // A petal stream runs along a line. A mushroom throws to a target.
   line?:V[]
   target?:V
   crest?:number
   span?:number
   asks?:boolean
   // Wayside lamps save a spot inside a section. They do not count as the
   // lantern that opens the next one.
   stop?:number
   // Bells hang where nobody can reach them. How they hang is drawn.
   hung?:{from:V;crook?:V}
   phrase?:number
}
// Standing room that is not part of an isle.
export interface Slab{
   id:string
   kind:'stone'|'cloud'|'raft'|'shelf'|'bark'|'pan'|'box'
   x:number;n:number;y:number
   w:number;d:number
   home:V
   needs?:string
   road?:Course
   dx:number;dn:number;dy:number
   gone:boolean
   // The lens looks past it.
   thin?:boolean
   // How far it reaches in a direction, if it is neither round nor oval.
   rim?:(dx:number,dn:number)=>number
}
export interface Hopper{id:string;area:number;at:V;roam:number;flies?:boolean;horn?:boolean;hangs?:boolean;fans?:boolean
   // Which way it looks when it is at home, and the amber it has to break.
   turn?:number;breaks?:string;sun?:V}
export const place=(x:number,n:number,y=tread(x,n))=>new V(x,y,-n)
export function holds(s:Slab,x:number,n:number,margin=.05){
   if(s.gone)return false
   const dx=x-s.x,dn=n-s.n
   if(s.rim)return Math.abs(dx)<4&&Math.abs(dn)<4&&Math.hypot(dx,dn)<s.rim(dx,dn)+margin
   return (dx/(s.w+margin))**2+(dn/(s.d+margin))**2<1
}
export const start=()=>landing.clone()
export const stepReach=1.02
// A chest can be stood on, open or not.
export const lidTop=.64
// Where the leaf ties up, and the spray it sails through on the way. It keeps
// an arm's length off the columns beside the fall.
export const leafRoad=new Course([[26.05,-43.5,39.2],[23.8,-40.3,38.9],[21,-35.3,38.2],[18.6,-33.3,37.9],[15.7,-35.5,37.5],[13.05,-39.3,37.08]],.4)
// Broad behind the middle, drawn out to a tip in front: how wide it is along
// its length, and how far it reaches at an angle from its tip.
export const leaf={long:2.12,half:(v:number)=>1.56*Math.max(0,1-Math.abs(v)**2.1)**.66*(1-.24*v)}
const outline=Array.from({length:65},(_,i)=>{
   const a=i/64*Math.PI,s=Math.sin(a),c=Math.cos(a)
   let near=0,far=2.4
   for(let k=0;k<22;k++){const r=(near+far)/2;r*s<leaf.half(r*c/leaf.long)*.93&&Math.abs(r*c)<leaf.long*.95?near=r:far=r}
   return near
})
export function leafRim(angle:number){
   const f=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))/Math.PI*64,i=Math.min(63,Math.floor(f))
   return outline[i]+(outline[i+1]-outline[i])*(f-i)
}
export const spray=(()=>{const s=leafRoad.near(19.2,-32.2).station;return {from:s-3.2,to:s+2.6}})()

export class Directory{
   readonly items:Item[]=[]
   readonly places:Place[]=[]
   readonly foes:Hopper[]=[]
   readonly slabs:Slab[]=[]
   readonly named=new Map<string,Place>()
   area=0
   constructor(){
      this.blossomIsles()
      this.rootHollows()
      this.hollowTrunk()
      this.canopy()
      this.terraces()
      this.theCourt()
      this.briars()
      // One snail, five places. Always the one Vooo happens to come by.
      for(const [area,x,n,y,to] of [[0,-13.7,-76.1,35.25,[-16.6,-78.6]],[1,.4,-4.2,27.18,[1.2,-8]],[2,4.2,-3.8,46.5,[1.2,-1.4]],[3,1.4,-3.3,96,[-1.2,-.4]],[4,86.2,21.8,134,[86.6,17]]] as [number,number,number,number,Point][]){
         this.area=area
         this.put('moss'+area,'stall',new V(x,y,-n),'Moss, who trades',{faces:to})
      }
   }
   on(id:string,x:number,n:number){return new V(x,cap(isleOf.get(id)!,x,n),-n)}
   // Props are built looking south, towards +z. Give the point their visitor
   // comes from, never a bare angle.
   put(id:string,kind:PlaceKind,at:V,text='',{faces,...more}:Partial<Place>&{faces?:Point}={}):Place{
      const mark:Place={id,kind,at,area:this.area,text,...more}
      if(faces)mark.angle=Math.atan2(faces[0]-at.x,-faces[1]-at.z)
      this.places.push(mark);this.named.set(id,mark)
      if(kind==='chest'){
         const c=Math.cos(mark.angle??0),s=Math.sin(mark.angle??0)
         this.slab(id+'Lid','box',[at.x,-at.z],at.y+lidTop,.47,{thin:true,rim:(dx,dn)=>Math.hypot(dx,dn)/Math.max(.01,Math.abs(dx*c+dn*s)/.45,Math.abs(dx*s-dn*c)/.32)})
      }
      return mark
   }
   // A chest that nobody can open before he has been to the Banana Factory.
   briars(){
      this.area=0
      this.put('roseCloud','chest',new V(-62,37.37,84.9),'A rose for the thorn',{faces:[-58,-80]})
   }
   get(id:string){return this.named.get(id)!}
   item(id:string,kind:Good,at:V,offset=.43){this.items.push({id,kind,at:at.clone().setY(at.y+offset),area:this.area})}
   // A row of gems along a way, from one station to another.
   row(id:string,road:Course,count:number,from=0,to=road.length,arc=0,side=0){
      for(let i=0;i<count;i++){const f=i/Math.max(1,count-1);this.item(id+i,'gem',road.at(mix(from,to,f),side),.43+arc*Math.sin(f*TAU/2))}
   }
   slab(id:string,kind:Slab['kind'],[x,n]:Point,y:number,w:number,more:Partial<Slab>={}){
      const s:Slab={id,kind,x,n,y,w,d:w,home:new V(x,y,-n),dx:0,dn:0,dy:0,gone:false,...more}
      this.slabs.push(s)
      return s
   }
   foe(id:string,at:V,roam=5,flies=false,more:Partial<Hopper>={}){this.foes.push({id,at,roam,area:this.area,flies,...more})}
   blossomIsles(){
      this.area=0
      const at=(x:number,n:number,y:number)=>new V(x,y,-n)
      // Down from the lookout, over the meadow, past the gate and the pink
      // falls, and round to the western isle. Everything that will matter
      // later goes by underneath.
      const line=[at(-1.5,-168.4,59.9),at(-.6,-163.4,60.6),at(3.4,-151,57),at(9.4,-126,47.6),at(8.4,-99,41.8),at(3.4,-72,42.6),at(-4.6,-52,44),at(-20.4,-41.6,45.4),at(-38,-45,45.6),at(-50.4,-56.4,44.4),at(-56.8,-67.4,41.6),at(-60.6,-73,38.6),at(-62.2,-74.4,37.66)]
      const breeze=this.put('breeze','breeze',this.on('first',-1.5,-168.4),'Step into the petal stream. Lean left and right, and hop!',{line})
      // Sixteen gems weave along it. Together they are the waltz.
      const f=frame()
      for(let i=0;i<16;i++){
         along(breeze,.07+.84*i/15,f)
         const lean=1.55*Math.sin(i*.82+.4),rise=i%5===4?1.05:.15
         this.item('wind'+i,'gem',f.at.clone().addScaledVector(f.side,lean).addScaledVector(f.up,rise),.72)
      }
      // The lamp isle.
      const lamp=this.on('lamp',-65.6,-77.2)
      this.put('breezeBack','breeze',lamp,'Ride back up',{asks:true,line:[at(-65.6,-77.2,lamp.y+.3),at(-64.5,-82.4,43.2),at(-63.6,-94,52),at(-52,-118,62),at(-30,-146,68),at(-13.6,-164,65),at(-6.2,-172.2,60.4),at(-5.4,-172.6,59.66)]})
      this.put('lampLight','lantern',this.on('lamp',-59.4,-73.6),'Pip lit a rest lamp. Over the rope bridge next!',{stop:1})
      this.put('east','sign',this.on('lamp',-50.4,-74.4),'East: the rope bridge. North, over the clouds: the great tree.',{mark:0,faces:[-53.6,-77.4]})
      this.row('lamp',paths.lamp,5,2.4,15)
      this.slab('nook','stone',[-77.3,-76.4],35.7,2)
      this.put('nookChest','chest',at(-78,-76.5,35.7),'Treasure Bell',{faces:[-74,-76]})
      this.item('nookgem0','gem',this.on('lamp',-71.6,-75.6));this.item('nookgem1','gem',at(-75.9,-76.2,35.7))
      this.row('rope',deckOf.get('lampBridge')!.road,4,3.4,15)
      // The root isle, where every way meets.
      this.put('cross','sign',this.on('root',-16.4,-77.6),'Up the root bridge: the Orchard Gate. Down the steps: the meadow and the mill.',{mark:4,faces:[-20.6,-79.2]})
      this.row('root',paths.root,3,3.5,12)
      this.row('climb',deckOf.get('rootBridge')!.road,6,4,28)
      this.foe('bomb0',this.on('root',-23.6,-72.8),3.4)
      this.item('rootHeart','heart',this.on('root',-13.4,-80))
      // The gate in the rock. Seen first, opened last.
      this.put('orchardGate','gate',at(mouth.x,mouth.n,mouth.y),'Two silver bells hold this gate shut.',{needs:['pondBell','highBell'],faces:[mouth.x,mouth.n-6]})
      this.item('deck0','gem',at(terrace.x+3.8,terrace.n-2.4,terrace.y));this.item('deck1','gem',at(terrace.x+5.2,terrace.n-1,terrace.y));this.item('deck2','gem',at(terrace.x+3.9,terrace.n+1.6,terrace.y))
      // The stairs up the cliff are open to anybody curious.
      this.row('stair',deckOf.get('deckStair')!.road,4,3.4,13)
      this.put('floor','sign',this.on('heart',-12.9,-26.2),'The Orchard Floor. The trunk only opens from below. Once around the tree, for luck!',{mark:3,faces:[-11.9,-29.4]})
      this.row('orchard',paths.orchard,12,2,paths.orchard.length-1)
      // The second one waits on the back of a great root.
      this.items.find(o=>o.id==='orchard1')!.at.y=46.36
      this.item('orchardHeart','heart',this.on('heart',-1.6,28))
      // The meadow and the plank bridge.
      this.row('steps',deckOf.get('meadowSteps')!.road,3,1.4,5.8)
      this.row('meadow',paths.meadow,6,4,20)
      this.put('bop','sign',this.on('meadow',-6.6,-93.8),'Cherry Bombs hop at you. Jump on them, and never let one touch you!',{mark:1,faces:[-7.4,-89.6]})
      this.foe('bomb1',this.on('meadow',-1.4,-98.4),5);this.foe('bomb2',this.on('meadow',5.8,-91),4.6)
      this.item('meadowHeart','heart',this.on('meadow',-13.8,-97.6))
      this.row('plank',deckOf.get('plankBridge')!.road,4,2,12)
      // Three floating stones, each a double jump above the last.
      const hop:[Point,number,number][]=[[[37.5,-83.4],33.55,1.2],[[40.7,-82.6],35.1,1.15],[[43.1,-79.4],36.5,1.15]]
      hop.forEach(([p,y,w],i)=>{this.slab('floe'+i,'stone',p,y,w);this.item('hop'+i,'gem',at(p[0],p[1],y))})
      // The mill isle keeps the slingshot.
      this.put('millLight','lantern',this.on('mill',49.4,-83.4),'A rest lamp by the old windmill.',{stop:2})
      this.row('mill',paths.mill,5,2.6,14)
      this.foe('bomb3',this.on('mill',60.4,-77.6),4.6);this.foe('bomb4',this.on('mill',53.4,-75.6),3.6)
      this.put('sling','chest',this.on('mill',67.2,-83.8),'Slingshot',{faces:[62,-83.8]})
      this.put('tap','sign',this.on('mill',53.6,-72.4),'The silver bell calls the clouds. Nobody has an arm that long. A pebble does!',{mark:2,faces:[56,-74.6]})
      const hang=(id:string,x:number,n:number,y:number,text:string,more:Partial<Place>)=>this.put(id,'bell',at(x,n,y),text,more)
      hang('cloudBell',58.7,-65.6,42.6,'The clouds came when you called!',{hung:{from:this.on('mill',61.4,-70.6),crook:at(58.7,-65.6,44.5)},phrase:0,angle:Math.PI})
      this.row('cloud',deckOf.get('cloudWay')!.road,6,3,17)
      this.slab('puff1','cloud',[56.3,-59.7],40.7,1.45,{needs:'cloudBell'});this.slab('puff2','cloud',[60.4,-57.2],42.7,1.7,{needs:'cloudBell'})
      this.item('puffgem','gem',at(56.3,-59.7,40.7));this.item('star1','star',at(60.7,-57.1,42.7))
      // The pond isle, its bell, and the mushroom that knows the way up.
      this.put('pondLight','lantern',this.on('pond',45,-54.6),'A rest lamp by the pond.',{stop:3})
      this.row('pond',paths.pond,5,4,17)
      hang('pondBell',43,-44.4,44.3,'One! A light went up on the Orchard Gate.',{hung:{from:this.on('pond',47.6,-41.2),crook:at(43,-44.4,46.1)},phrase:1,angle:Math.PI})
      this.foe('bomb5',this.on('pond',36.4,-50.2),3.8)
      this.put('mushroom','mushroom',this.on('pond',46.4,-37.2),'Boing! Up to the ledge.',{target:at(51.6,-31.4,45.72),crest:2.1,span:1.62})
      const lip=[at(47.6,-36,43.6),at(48.9,-34.6,46),at(50.2,-33,46.9)]
      lip.forEach((p,i)=>this.item('boing'+i,'gem',p,0))
      this.item('perchHeart','heart',this.on('perch',54.4,-32.6));this.item('perchgem0','gem',this.on('perch',50.2,-29.4));this.item('perchgem1','gem',this.on('perch',53.6,-28.2))
      // Halfway down again. From below it is out of anyone's reach.
      this.slab('ledge','stone',[46.7,-32.9],42.6,1.3)
      hang('highBell',58.2,-23.2,50.6,'Two! The Orchard Gate is open.',{hung:{from:at(57.8,-22.8,55.4)},phrase:2,angle:Math.PI*.84})
      // The leaf that ferries back along the cliff, and what the fall hides.
      this.slab('leaf','raft',[leafRoad.at(0).x,-leafRoad.at(0).z],leafRoad.at(0).y,1.62,{road:leafRoad})
      this.row('sail',leafRoad,5,3.2,leafRoad.length-3.2)
      this.slab('grotto','stone',[17.6,-28.2],37.9,1.95)
      this.put('fallChest','chest',at(17.4,-27.4,37.9),'Magnet Blossom',{faces:[17.9,-31]})
      // Through the gate.
      this.put('light1','lantern',at(vestibule.x-1.35,vestibule.from+5.6,vestibule.y))
      this.put('curtain','curtain',at(vestibule.x,vestibule.to-1.2,vestibule.y),'The Root Hollows are still asleep. They open soon!')
   }
   // Under the turf. Two ways lead round the great flower, and it does not
   // matter which one is taken first.
   rootHollows(){
      this.area=1
      // On the floor of the hall, or on one of its ledges.
      const low=(deg:number,r:number)=>{const [x,n]=polar(deg,r);return new V(x,ground(x,n),-n)}
      const up=(id:string,deg:number,r:number)=>{const [x,n]=polar(deg,r);return new V(x,ledge(ledges.find(o=>o.id===id)!,x,n),-n)}
      const face=(p:V):Point=>[p.x,-p.z]
      this.put('hollows','sign',up('balcony',5.5,17),'The Root Hollows. Two buds feed the flower: one drinks light, one wants a glow.',{mark:4,faces:face(up('balcony',14,19.4))})
      this.row('ramp',limbOf.get('ramp')!.road,5,2.4,15.4)
      // The high road: roots, a stair of bracket fungus, and dew.
      this.row('spoke',limbOf.get('spoke1')!.road,3,3,9)
      brackets.forEach(([deg,r,y,w],i)=>{const [x,n]=polar(deg,r);this.slab('bracket'+i,'shelf',[x,n],y,w,{rim:rimOf(shelfHall[i])});this.item('shelf'+i,'gem',new V(x,y,-n))})
      this.row('spokeb',limbOf.get('spoke2')!.road,2,4.4,8)
      for(const o of lenses)this.put(o.id,'lens',o.at.clone().setY(o.foot))
      this.put('dew','sign',up('dew',88.6,17.4),'Dew carries light. Knock on a drop with [shield], or shoot it. The dots show where its light goes next.',{mark:2,faces:face(up('dew',95.4,16.2))})
      this.item('dewgem','gem',up('dew',91,19))
      this.row('fern',limbOf.get('fern')!.road,3,3,8.4)
      this.put('farLight','lantern',up('far',152.4,19.6),'A rest lamp among the ferns. That first dewdrop is within reach from here!',{stop:1})
      this.item('fargem','gem',up('far',177,16.8))
      this.put('sealLight','bud',buds.sealLight.clone())
      // These fall out of the shy mushrooms once light has touched them.
      this.item('cap0','gem',up('far',166,18.6));this.item('cap1','gem',up('far',170.4,17.8));this.item('cap2','gem',up('far',175.4,18.9));this.item('capHeart','heart',up('far',170.8,19.3))
      this.put('slide','sign',up('far',173.8,16.6),'Down the old root. Mind your knees!',{mark:0,faces:face(up('far',171,18.6))})
      // Surfing: gems in waves, and some that ask for a hop.
      for(let i=0;i<11;i++){const s=3.6+i*2.7,high=i%4===3;this.item('surf'+i,'gem',slide.at(s,high?0:.62*Math.sin(i*1.15)),high?1.7:.62)}
      // The low road: a beach, and somebody asleep on it.
      this.put('beachLight','lantern',low(343.5,14.5),'A rest lamp by the water.',{stop:2})
      this.put('glow','sign',low(329,13.7),'Glow-worms go where the fruit is ripe. Shoot one down, hop on, hold tight.',{mark:2,faces:face(low(338,13.6))})
      this.item('beach0','gem',low(336,10));this.item('beach1','gem',low(327,8.6));this.item('beach2','gem',low(303,13.2))
      this.item('beachHeart','heart',low(351,9.4))
      for(let i=0;i<9;i++){const f=i/8,s=shore+1.6+f*(foot-shore-4.4);this.item('ride'+i,'gem',crawl.at(s,(i%3===1?.24:i%3===2?-.24:0)),1.5+(i%3===2?.75:0))}
      this.put('denChest','chest',spot(den.deg,den.r+.55,den.y),'Dew Flask',{faces:polar(den.deg,den.r-3)})
      for(const [i,f] of [.2,.42,.64].entries())this.item('coil'+i,'gem',crawl.at(foot+f*(crawl.length-foot)),1.5)
      this.put('sealGlow','bud',buds.sealGlow.clone())
      // The floor in the east, for whoever fell or went looking.
      const throwTo=up('dew',92.4,17.2)
      this.put('spore','mushroom',low(88,13.9),'Boing! Up to the dewdrop.',{target:throwTo,crest:3.4,span:1.75})
      this.item('floor0','gem',low(30,12.6));this.item('floor1','gem',low(46,13.2));this.item('floor2','gem',low(62,12.4));this.item('floor3','gem',low(108,13.4));this.item('floor4','gem',low(126,12.6))
      this.item('floorHeart','heart',low(141,16.2))
      this.foe('bomb6',low(40,14.4),3);this.foe('bomb7',low(116,13.4),3.2);this.foe('bomb8',low(334,15.2),2.6)
      this.foe('moth0',spot(80,9.3,37.9),1.1,true);this.foe('moth1',spot(134,14.4,36.8),1.3,true)
      this.foe('moth2',spot(270,11.6,30),1.4,true);this.foe('moth3',spot(214,17.2,30.2),1.1,true)
      // Awake: a lap of honour on its petals, and the lantern before it.
      const lap=([[stump.deg,stump.r,stump.y+.55],[236,10.4,35.5],[262,11,36.5],[300,12.2,37],[335,12.6,37.7],[8,12.3,38.2],[40,12.2,38.4],[72,12.6,38.3],[104,12.4,37.7],[130,10.6,36.2],[158,9,34],[192,8.8,32],[228,8,30.8],[268,8.6,30.2],[306,9,29.8],[334,8.8,29.2],[350,8.6,28.4]] as const).map(([d,r,y])=>spot(d,r,y))
      this.put('spiral','breeze',new V(lap[0].x,stump.y,lap[0].z),'Awake at last! Ride its petals round the hall.',{line:lap,needs:['bloom']})
      const f=frame(),o=this.get('spiral')
      for(let i=0;i<10;i++){along(o,.09+.8*i/9,f);this.item('lap'+i,'gem',f.at.clone().addScaledVector(f.side,1.3*Math.sin(i*.9)),.72)}
      this.put('light2','lantern',low(11,7.3),'It will not burn while the flower sleeps. Two buds, one of light and one of glow.',{needs:['bloom']})
      this.put('bloom','bud',new V(flower.x,flower.y,0))
   }
   // Up through the great tree. It holds its breath, and every window that is
   // opened makes the wind in the shaft climb one storey higher.
   hollowTrunk(){
      this.area=2
      const low=(deg:number,r:number)=>{const p=seat(deg,r,floorY);p.y=earth(p.x,-p.z);return p}
      const on=(id:string,deg:number,r:number)=>{const o=shelfOf.get(id)!,p=seat(deg,r,o.y);p.y=Math.max(o.y-.1,floorOf(o,p.x,-p.z));return p}
      const face=(p:V):Point=>[p.x,-p.z],ring=(id:string,y0:number,y1:number,count:number,turn=0)=>{for(let i=0;i<count;i++)this.item(id+i,'gem',seat(turn+i*118,.5,count>1?mix(y0,y1,i/(count-1)):y0),0)}
      this.put('breath','breath',new V(flower.x,flower.y,-flower.n),'Climb into the flower',{needs:['bloom']})
      this.put('trunkLight','lantern',low(14,5.6),'A rest lamp inside the great tree.',{stop:1})
      this.put('trunk','sign',low(346,6.4),'The Hollow Trunk. When its windows open, it breathes. When it breathes, it lifts.',{mark:4,faces:face(low(346,3))})
      this.put('amber','sign',low(334,8.6),'The door grew shut a hundred years ago. By now the amber is old and brittle. Do knock!',{mark:3,faces:face(low(338,5.2))})
      this.item('floorHeart2','heart',low(214,8.2));this.item('trunk0','gem',low(318,8.6));this.item('trunk1','gem',low(312,10));this.item('trunk2','gem',low(98,6.9));this.item('trunk3','gem',low(180,7.6))
      this.put('nicheChest','chest',on('niche',143,8.95),'Heart Petal',{faces:face(seat(141,3,50))})
      ring('puffa',48.4,49.7,2);ring('puffb',51.7,54.9,3,60);ring('puffc',57.4,61.4,3,200);ring('puffd',64,70.6,4,20);ring('puffe',73.8,79.4,3,140)
      ring('crown',83,95.4,6,40)
      // The first ledge, and the fungus that grows from there.
      this.item('firsta','gem',on('first',58,7));this.item('firstb','gem',on('first',84,6.4))
      this.foe('bomb9',on('first',60,6.4),2)
      fungi.forEach(([deg,r,y,w],i)=>{const p=seat(deg,r,y);this.slab('bracket'+i+'t','shelf',face(p),y,w,{thin:true,rim:rimOf(shelfTrunk[i])});this.item('fungi'+i,'gem',p)})
      // Somebody lived here once.
      this.put('note','sign',on('walk',181,6.85),'A note on a tiny door: “Gone up to the dance. Back by supper.” Moss grows on it.',{mark:2,faces:face(seat(184,4,61))})
      this.foe('beetle2',on('walk',204,6.4),4,false,{horn:true,turn:Math.PI*.4})
      this.item('walk0','gem',on('walk',166,5.8));this.item('walk1','gem',on('walk',204,5.9));this.item('walk2','gem',on('walk',211,7.2))
      brittle.forEach(([deg,r,y,w],i)=>{const p=seat(deg,r,y);this.slab('brittle'+i,'bark',face(p),y,w,{thin:true,rim:()=>w*flaky});this.item('loose'+i,'gem',p)})
      this.put('honey','sign',on('perch',298.6,6.75),'Honey is heavy. When one leaf goes down, the other goes up.',{mark:2,faces:face(seat(289,5.7,65))})
      this.slab('panNear','pan',face(seat(scales.near.deg,scales.near.r,scales.y)),scales.y,scales.w,{thin:true});this.slab('panFar','pan',face(seat(scales.far.deg,scales.far.r,scales.y)),66.9,scales.w,{thin:true})
      this.item('sill0','gem',on('sillWest',338,6));this.item('sill1','gem',on('sillEast',26,6));this.item('sill2','gem',on('sillEast',50,6))
      // Out on the balcony, with all of the first morning below.
      const west=balconyOf.get('balconyWest')!,east=balconyOf.get('balconyEast')!,out=(o:typeof balconies[number],side:number,r:number)=>inGap(o.gap,side,r,o.y)
      this.put('westLight','lantern',out(west,-1.7,9.7),'A rest lamp with a view. There is where we began!',{stop:2})
      this.put('bark','sign',out(west,2.1,10.9),'The Bark Road. Loose in places. Do not stop to look down!',{mark:0,faces:face(out(west,.6,9.9))})
      this.put('trunkWest','bell',new V(-17.4,79.6,6.2),'One! High up in the tree something turned.',{hung:{from:new V(-17.4,86.4,6.2)},phrase:0,angle:Math.PI*.8})
      for(const [i,o] of boards.entries()){const p=seat(o.deg,9.9,o.y);this.item('board'+i,'gem',p)}
      const steps=(id:string,list:typeof plates,kind:Slab['kind'])=>list.forEach((s,i)=>{const p=off(s);this.slab(id+(list.length>1?i:''),kind,face(p),s[1],s[2],{thin:true,rim:kind==='bark'?()=>s[2]*flaky:s===fungus?rimOf(shelfBark):undefined})})
      steps('fungus',[fungus],'shelf');steps('nest',[nest],'shelf');steps('plate',plates,'bark')
      for(const [i,s] of plates.entries())this.item('flake'+i,'gem',off(s))
      this.item('nestHeart','heart',off(nest));this.foe('bomb10',off(fungus),1.2)
      this.row('vine',vine.road,6,1.6,vine.road.length-1.4)
      this.put('trunkEast','bell',new V(17.6,79.2,7.2),'Two! The Crown Door is turning!',{hung:{from:new V(17.6,85.6,7.2)},phrase:3,angle:Math.PI*1.2})
      this.foe('beetle1',out(east,1.2,10),4,false,{horn:true,turn:Math.PI*1.2,breaks:'windowEast',sun:out(east,1.75,10.1)})
      // Above it all: the loft where the honey comes from, and the lid.
      this.put('loftChest','chest',on('loft',236,7.3),'Cherry Twins',{faces:face(seat(236,3,79))})
      this.item('loftHeart','heart',on('loft',112,6.4));this.item('loft0','gem',on('loft',134,6));this.item('loft1','gem',on('loft',160,6.4));this.item('loft2','gem',on('loft',188,6));this.item('loft3','gem',on('loft',212,6.4))
      this.put('crownDoor','lid',seat(0,0,crown.y),'',{needs:['trunkWest','trunkEast']})
      this.put('light3','lantern',new V(aloft.x-1.9,aloft.y,-(aloft.n-4.2)),'A light in the crown of the oldest tree.')
      this.put('curtain3','curtain',new V(aloft.x,aloft.y,-(aloft.n-aloft.d)),'The boughs are still in bud. The Canopy opens soon!',{faces:[aloft.x,aloft.n]})
   }
   // Out on the boughs, and on the wind between them. A parasol makes the
   // difference: before it a fall is a mishap, and afterwards a way down.
   canopy(){
      this.area=3
      const face=(p:V):Point=>[p.x,-p.z],at=(x:number,n:number,y:number)=>new V(x,y,-n)
      const on=(id:string,x:number,n:number)=>{const o=standOf.get(id)!;return at(o.x+x,o.n+n,o.y)}
      const along3=(id:string,b:typeof south,from:number,to:number,count:number,weave=0)=>{for(let i=0;i<count;i++){const p=b.on(mix(from,to,count>1?i/(count-1):0),weave*Math.sin(i*1.4)),y=tread(p.x,-p.z,p.y+.9);this.item(id+i,'gem',p.setY(Math.max(p.y,y)))}}
      // The southern bough, and what the dancers left at its end.
      this.put('canopy','sign',south.on(south.near(.9,-15.6).s,1.5),'The Canopy. The dancers kept their parasols at the end of this bough.',{mark:0,faces:face(south.on(south.near(1.3,-13.6).s,.2))})
      along3('south',south,south.near(1,-17.4).s,south.near(-3.4,-30.4).s,6,.6)
      this.foe('bomb11',south.on(south.near(.5,-20.8).s),2.6);this.foe('bomb12',south.on(south.near(-1.5,-26.8).s),2.2)
      this.put('parasol','chest',on('perch',-.55,-1.1),'Dancers’ Parasol',{faces:face(on('perch',.9,3))})
      this.put('perchLight','lantern',on('perch',-1.55,.75),'A rest lamp at the end of the bough.',{stop:1})
      // Up with the wind, and over.
      const gulf=pillars[0]
      for(let i=0;i<5;i++){const a=i*2.1;this.item('gulf'+i,'gem',at(gulf.x+Math.cos(a)*.9,gulf.n+Math.sin(a)*.9,91+i*4.4),0)}
      const over=southEast.on(southEast.near(18.4,-17.9).s)
      for(let i=0;i<4;i++){const f=(i+.8)/4.4;this.item('over'+i,'gem',at(mix(gulf.x,over.x,f),mix(gulf.n,-over.z,f),mix(gulf.top-.6,over.y+1.4,f)),0)}
      // The south-eastern bough: silk, and three paper wheels.
      this.put('wheels','sign',southEast.on(southEast.near(21.4,-20.6).s,1.15),'Three paper wheels. When all of them sing, the wind remembers its road.',{mark:2,faces:face(southEast.on(southEast.near(19.4,-18.8).s))})
      along3('silk',southEast,southEast.near(21,-20.3).s,southEast.near(31,-29).s,5,.3)
      for(const [i,[x,n]] of ([[23.6,-22.6],[28.6,-26.9]] as const).entries()){const o=southEast.near(x,n),p=southEast.on(o.s);this.foe('silk'+i,new V(p.x,p.y+5.4,p.z),4.35,false,{hangs:true,turn:Math.atan2(o.way[0],o.way[1])})}
      this.item('windowHeart','heart',on('window',-.9,-1.3))
      // The wind road: gems in a long slow wave, like the first one.
      for(let i=0;i<16;i++){
         const f=.05+.87*i/15,p=windRoad.getPointAt(f),w=windRoad.getTangentAt(f),l=Math.hypot(w.x,w.z),lean=1.5*Math.sin(i*.8)
         this.item('gale'+i,'gem',p.add(new V(-w.z/l*lean,.8+.5*Math.cos(i*.8),w.x/l*lean)),0)
      }
      // The eastern bough, from its tip to the heart of the tree.
      along3('east',east,east.near(43,-8.4).s,east.near(24.6,-7.2).s,6,.7)
      this.foe('bomb13',east.on(east.near(36.6,-8.9).s),2.4);this.foe('bomb14',east.on(east.near(30.4,-8.3).s),2.6)
      this.put('eastLight','lantern',east.on(east.near(24,-7.1).s,1.3),'A rest lamp, and right below it a wind flower opens!',{stop:2})
      this.put('timekeeper','drum',timekeeper.at.clone(),'',{faces:[barrow.x,barrow.n]})
      this.put('supper','sign',east.on(east.near(22.2,-6.7).s,-1.5),'The dinner bell. Ring it for the bees. They are heavy sleepers, and light on their feet.',{mark:1,faces:face(east.on(east.near(24.6,-7.2).s,-.2))})
      const hook=at(18.6,-1.9,96.4)
      this.put('dinnerBell','bell',at(18.6,-1.9,93.8),'The dinner bell! Here they come, round and hungry. Hop from back to back!',{hung:{from:hook},phrase:2,angle:Math.PI*.6})
      bees.forEach(([x,n,y],i)=>this.item('bee'+i,'gem',at(x,n,y+2.7),0))
      // The north-eastern bough, the knot with the door, and the lookout.
      along3('north',northEast,northEast.near(17.6,11.6).s,northEast.near(25.6,17.8).s,3,.5)
      this.put('watch','sign',northEast.on(northEast.near(25,17.4).s,1.15),'The Watcher’s Door. It only looks up. From here it sees no more than your hat.',{mark:3,faces:face(northEast.on(northEast.near(23,15.8).s))})
      this.item('watchHeart','heart',on('lookout',-1.1,-.5));this.item('watch0','gem',on('lookout',.9,-1));this.item('watch1','gem',on('lookout',.3,1.5))
      this.put('blink','sign',on('lookout',-1.2,1),'It wakes for a pebble, and falls asleep again before you can say parasol.',{mark:3,faces:face(on('lookout',.6,-.4))})
      // Up through the roof of the world.
      for(let i=0;i<10;i++){const f=.08+.84*i/9;this.item('stair'+i,'gem',stepAt(f,.5*Math.sin(i*1.3)))}
      this.item('nestHeart2','heart',at(crow.x+1.6,crow.n-1.5,crow.y))
      this.put('light4','lantern',at(crow.x+1.1,crow.n+1.7,crow.y),'A light on top of the world.')
      // For whoever goes looking: a bough in the west, and a green barrow.
      const nook=southWest.near(-22.6,-20.5)
      this.put('westChest','chest',southWest.on(nook.s+2.6),'Heart Petal',{faces:face(southWest.on(nook.s-2))})
      along3('west',southWest,southWest.near(-15.4,-14).s,nook.s+.6,4,.4)
      // The sky is open now. A long line of gems leads home to the lookout, and
      // somebody has left something on the western isles.
      for(let i=0;i<9;i++){const f=i/8;this.item('home'+i,'gem',at(mix(-7.6,-4.4,f)+1.2*Math.sin(i*1.1),mix(-50,-160,f),mix(102.6,69.6,f)),0)}
      const w1=isleOf.get('west1')!,w2=isleOf.get('west2')!
      for(let i=0;i<5;i++){const a=-.3-i*.62;this.item('isle'+i,'gem',this.on('west1',w1.x+Math.cos(a)*5.4,w1.n+Math.sin(a)*4.2))}
      this.item('isleHeart','heart',this.on('west1',w1.x-5.6,w1.n-1.6))
      this.put('cloudChest','chest',this.on('west2',w2.x-5,w2.n-.6),'Heart Petal',{faces:[w2.x+2,w2.n-1.6]})
      const {x,n,y,face:way}=barrow,l=Math.hypot(way[0]-x,way[1]-n),ux=(way[0]-x)/l,un=(way[1]-n)/l
      this.put('barrowChest','chest',at(x-ux*.75,n-un*.75,y),'Storm Buckler',{faces:way})
      this.item('star2','star',at(x+ux*.45,n+un*.45,y))
   }
   // Up to the king, one terrace after the other. All of it dances, and most of
   // it has forgotten with whom.
   terraces(){
      this.area=4
      const at=(x:number,n:number,y:number)=>new V(x,y,-n),face=(p:V):Point=>[p.x,-p.z]
      // A line of gems out of the nest shows where the first terrace hangs.
      for(let i=0;i<8;i++){const f=(i+.6)/8.6;this.item('sail'+i+'k','gem',at(mix(crow.x+2,steps.x-3,f)+1.1*Math.sin(i*1.2),mix(crow.n+3,steps.n-3,f),mix(crow.y+2.6,steps.y+5.4,f)),0)}
      this.put('stepsLight','lantern',upon(steps,57.2,48.8),'A rest lamp on the first terrace. Do you hear that? One, two, three...',{stop:1})
      this.put('terraces','sign',upon(steps,63.9,55),'The King’s Terraces. Stones that turn: step on when they are low, step off when they are high.',{mark:0,faces:face(at(60.6,52,0))})
      this.foe('flurry0',upon(steps,61.6,57.4),4,false,{fans:true,turn:Math.PI*.95})
      this.item('steps0','gem',upon(steps,54.4,54.6));this.item('steps1','gem',upon(steps,56.2,57.8));this.item('steps2','gem',upon(steps,58.8,59))
      // Where one pair hands him over to the next.
      for(const [i,o] of pairs.entries())this.item('turn'+i,'gem',at(o.at.x+o.way[0]*3.9,-o.at.z+o.way[1]*3.9,o.at.y+2.5),0)
      // The roost, and who sleeps there.
      this.put('hush','sign',upon(roost,77.6,86.6),'Please do not wake her! Cranes sleep with one eye at a time. Only when both are open is a crane awake.',{mark:3,faces:face(at(74.4,83.6,0))})
      this.put('crane','perch',mount.clone())
      this.foe('flurry1',byCrane(5.4,7.4),4,false,{fans:true,turn:Math.PI*.9});this.foe('flurry2',byCrane(4.6,-7.6),4,false,{fans:true,turn:Math.PI*.4})
      this.foe('bomb15',byCrane(-4.4,8.6),3.4);this.foe('bomb16',byCrane(-6.2,-6.4),3.4)
      this.item('roostHeart','heart',byCrane(-8.6,1.2));for(let i=0;i<5;i++){const a=-1.2+i*.6;this.item('roost'+i,'gem',byCrane(-Math.cos(a)*8.2,Math.sin(a)*9.4))}
      this.put('roostChest','chest',upon(roost,96.4,104.4),'Heart Petal',{faces:[90,99]})
      // A string of gems all along her way. Lean for them.
      const w=new V(),out=new V(0,1,0)
      for(let i=0;i<28;i++){
         const f=.07+.86*i/27,p=flight.getPointAt(f);flight.getTangentAt(f,w)
         const right=new V(-w.z,0,w.x).normalize(),lean=1.7*Math.sin(i*.74)
         this.item('crane'+i,'gem',p.addScaledVector(right,lean).addScaledVector(out,.7),0)
      }
      // The bell house.
      this.put('bellLight','lantern',upon(belfryOf,86.2,18.6),'A rest lamp in the old bell house. The chime is still playing!',{stop:2})
      this.put('peal','sign',upon(belfryOf,82.2,20.8),'Three stones, three bells. Ring them as the chime plays: high, middle, low.',{mark:2,faces:face(at(83.6,17.6,0))})
      this.foe('flurry3',upon(belfryOf,86.4,23.4),2.4,false,{fans:true,turn:0})
      this.slab('tier','stone',[tier.x,tier.n],tier.y,tier.r)
      this.put('spring','mushroom',at(bounce.x,bounce.n,bounce.y),'',{target:at(tier.x+.35,tier.n,tier.y),crest:4.2,span:1.6})
      for(const [i,[x,n]] of ([[-.9,.9],[-.9,-.7],[.5,1.2]] as const).entries())this.item('tier'+i,'gem',at(tier.x+x,tier.n+n,tier.y))
      // Up the grand stair. Somebody practises on the landing.
      this.slab('halfway','stone',[halfway.x,halfway.n],halfway.y,halfway.r)
      this.foe('flurry4',at(halfway.x+.3,halfway.n,halfway.y),1.2,false,{fans:true,turn:-1.52})
      for(let i=0;i<12;i++){const s=2.4+(grand.length-4.6)*i/11;if(Math.abs(s-halfway.s)>2.2)this.item('grand'+i,'gem',grand.at(s,.72*Math.sin(i*1.05)))}
      // Under the king's chair, for whoever looks to the side.
      this.put('cradleChest','chest',upon(cradle,107,28.2),'Comet Scarf',{faces:[106.2,25]})
      this.item('cradleHeart','heart',upon(cradle,105,27.8))
      this.put('sling2','mushroom',upon(cradle,105.4,25.7),'Bouncy! This one throws you back up to the stair.',{target:at(halfway.x,halfway.n+.6,halfway.y),crest:2.2,span:1.7})
      // The last lantern, and the door of the king.
      this.put('light5','lantern',upon(forecourt,123.2,33.2),'The last lantern below the court.')
   }
   // Through the gate that listens, up the carpet, and onto the floor.
   theCourt(){
      this.area=5
      const roof=(a:number,r:number)=>{const p=about(a,r);return p.setY(roofAt(p.x,-p.z))}
      this.put('tablet','tablet',new V(tablet.x,tablet.y,-tablet.n),'',{faces:tablet.faces})
      this.put('songGate','songGate',upon(forecourt,threshold.x,threshold.n),'',{faces:[threshold.x,threshold.n-9]})
      this.item('gateHeart','heart',upon(forecourt,124.4,30.6))
      this.row('carpet',carpet,8,2.2,carpet.length-1.4,0)
      this.put('court','spot',about(entry,6.4,ball.y))
      const by=about(throne.angle-.17,8.75,throne.y)
      this.put('chair','sign',new V(by.x,upon(court,by.x,-by.z).y,by.z),'The king’s chair. It would do for a bear, and nobody has ever seen him sit in it.',{mark:3,faces:[court.x,court.n]})
      // The wind by the floor blows as high as his roof, and there is a view.
      this.put('courtBud','spot',upon(court,windAt.x,windAt.n))
      this.put('starRoof','spot',roof(Math.PI,1.7))
      this.item('star3','star',roof(Math.PI,1.7),.62)
      for(let i=0;i<10;i++)this.item('roof'+i,'gem',roof(Math.PI+.3+i*TAU/10,6.6))
   }
}
