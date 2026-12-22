import {V,TAU,mix} from '../../src/math'
import type {Good,Item} from '../../berry/game/places'
import type {Point} from '../../berry/game/route'
import {Course} from '../../berry/stage/course'
import {cap,deckOf,isleOf,landing,mouth,paths,terrace,tread,vestibule} from '../stage/isles'
import {along,frame} from './winds'

export type {Good,Item}
export type PlaceKind='lantern'|'sign'|'chest'|'bell'|'breeze'|'mushroom'|'gate'|'curtain'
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
   kind:'stone'|'cloud'|'raft'
   x:number;n:number;y:number
   w:number;d:number
   home:V
   needs?:string
   road?:Course
   dx:number;dn:number;dy:number
   gone:boolean
}
export interface Hopper{id:string;area:number;at:V;roam:number}
export const place=(x:number,n:number,y=tread(x,n))=>new V(x,y,-n)
export const holds=(s:Slab,x:number,n:number,margin=.05)=>!s.gone&&((x-s.x)/(s.w+margin))**2+((n-s.n)/(s.d+margin))**2<1
export const start=()=>landing.clone()
export const stepReach=1.02
// Where the leaf ties up, and the spray it sails through on the way.
export const leafRoad=new Course([[26.05,-43.5,39.2],[23.6,-39.4,38.9],[20.4,-33.4,38.2],[18.4,-31.2,37.9],[15.8,-34,37.5],[13.05,-39.3,37.08]],.4)
export const spray={from:9.2,to:15.6}

export class Directory{
   readonly items:Item[]=[]
   readonly places:Place[]=[]
   readonly foes:Hopper[]=[]
   readonly slabs:Slab[]=[]
   readonly named=new Map<string,Place>()
   area=0
   constructor(){
      this.blossomIsles()
   }
   on(id:string,x:number,n:number){return new V(x,cap(isleOf.get(id)!,x,n),-n)}
   // Props are built looking south, towards +z. Give the point their visitor
   // comes from, never a bare angle.
   put(id:string,kind:PlaceKind,at:V,text='',{faces,...more}:Partial<Place>&{faces?:Point}={}):Place{
      const mark:Place={id,kind,at,area:this.area,text,...more}
      if(faces)mark.angle=Math.atan2(faces[0]-at.x,-faces[1]-at.z)
      this.places.push(mark);this.named.set(id,mark)
      return mark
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
   foe(id:string,at:V,roam=5){this.foes.push({id,at,roam,area:this.area})}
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
      this.put('breezeBack','breeze',lamp,'Ride back up',{asks:true,line:[at(-65.6,-77.2,lamp.y+.3),at(-67.6,-82,43),at(-66,-94,52),at(-52,-118,62),at(-30,-146,68),at(-13.6,-164,65),at(-6.2,-172.2,60.4),at(-5.4,-172.6,59.66)]})
      this.put('lampLight','lantern',this.on('lamp',-59.4,-73.6),'Pip lit a rest lamp. Over the rope bridge next!',{stop:1})
      this.put('east','sign',this.on('lamp',-50.4,-74.4),'East: the rope bridge. North, over the clouds: the great tree.',{mark:0,faces:[-53.6,-77.4]})
      this.row('lamp',paths.lamp,5,2.4,15)
      this.slab('nook','stone',[-77.3,-76.4],35.7,2)
      this.put('nookChest','chest',at(-78,-76.5,35.7),'15 gems',{faces:[-74,-76]})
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
      this.row('sail',leafRoad,5,3.4,21)
      this.slab('grotto','stone',[17.6,-27.6],37.9,1.95)
      this.put('fallChest','chest',at(17.3,-26.9,37.9),'25 gems',{faces:[17.9,-31]})
      // Through the gate.
      this.put('light1','lantern',at(vestibule.x-1.35,vestibule.from+5.6,vestibule.y))
      this.put('curtain','curtain',at(vestibule.x,vestibule.to-1.2,vestibule.y),'The Root Hollows are still asleep. They open soon!')
   }
}
