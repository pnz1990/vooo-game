import {V,mix,TAU} from '../../src/math'
import {ground} from '../../src/world/land'
import type {Item,Good} from '../../berry/game/places'
import type {Point,Road} from '../../berry/game/route'
import {crack,crucible,floorOfCrater,hall,lake,onHall,raise,shoulder,storeys,rimRoad} from '../stage/mountain'

export type {Item,Good}
export type PlaceKind='lantern'|'sign'|'chest'|'switch'|'vent'|'gate'|'tablet'|'home'
export interface Place {
   id:string
   kind:PlaceKind
   at:V
   area:number
   text:string
   angle?:number
   // What a signpost shows. See woodSign.
   mark?:number
   // A vent throws its rider over 'via' to the target.
   target?:V
   via?:V
   span?:number
   asks?:boolean
   needs?:string[]
}
// Standing room that is not part of the mountain. Columns stay put. The
// rest move, and carry whoever is on them.
export interface Slab {
   id:string
   kind:'column'|'crumble'|'raft'|'swing'
   x:number;n:number;y:number
   w:number;d:number
   home:V
   sway?:readonly [east:number,north:number]
   rate:number
   phase:number
   dx:number;dn:number;dy:number
   touched:number
   gone:boolean
   foot:number
}
export interface Runner {id:string;area:number;from:V;to:V;pace:number}
export interface Boulder {id:string;from:V;to:V;plate:string}
export const place=(x:number,n:number,y=ground(x,-n))=>new V(x,y,-n)
export const holds=(s:Slab,x:number,n:number,margin=.04)=>!s.gone&&((x-s.x)/(s.w+margin))**2+((n-s.n)/(s.d+margin))**2<1
export const start=()=>place(0,-5)
export const swingLength=4.6
export const ventReach=1.02

export class Directory{
   readonly items:Item[]=[]
   readonly places:Place[]=[]
   readonly foes:Runner[]=[]
   readonly slabs:Slab[]=[]
   readonly stones:Boulder[]=[]
   readonly named=new Map<string,Place>()
   area=0
   constructor(){
      raise()
      this.slopes()
      this.halls()
      this.shoulder()
      this.mine()
      this.crater()
   }
   // Props are built looking south, towards +z. Give the point their visitor
   // comes from, never a bare angle: every latch and lamp was once on the
   // far side.
   put(id:string,kind:PlaceKind,at:V,text='',{faces,...more}:Partial<Place>&{faces?:Point}={}):Place{
      const mark:Place={id,kind,at,area:this.area,text,...more}
      if(faces)mark.angle=Math.atan2(faces[0]-at.x,-faces[1]-at.z)
      this.places.push(mark);this.named.set(id,mark)
      return mark
   }
   get(id:string){return this.named.get(id)!}
   item(id:string,kind:Good,at:V,offset=.43){
      this.items.push({id,kind,at:at.clone().setY(at.y+offset),area:this.area})
   }
   gems(id:string,road:Road,count:number,arc=0,y?:number){
      for(let i=0;i<count;i++){
         const f=i/Math.max(1,count-1),s=f*(road.length-1),k=Math.min(road.length-2,Math.floor(s))
         const a=road[k],b=road[k+1]
         this.item(id+i,'gem',place(mix(a[0],b[0],s-k),mix(a[1],b[1],s-k),y),.43+arc*Math.sin(f*TAU/2))
      }
   }
   slab(id:string,kind:Slab['kind'],[x,n]:Point,y:number,w:number,d=w,more:Partial<Slab>={}){
      const s:Slab={id,kind,x,n,y,w,d,home:new V(x,y,-n),rate:.8,phase:0,dx:0,dn:0,dy:0,touched:-1,gone:false,foot:y-3,...more}
      this.slabs.push(s)
      return s
   }
   foe(id:string,from:V,to:V,pace=1){this.foes.push({id,from,to,pace,area:this.area})}
   slopes(){
      this.area=0
      this.put('trailhead','sign',place(-1.72,.4),'Strawblaze Volcano. Mind the glow! Lava burns, so jump it.',{faces:[0,-5],mark:2})
      this.gems('ash',[[.4,-1.6],[2.4,3],[4,8.4],[3.4,13]],8)
      // One stepping stone splits the first run. The second needs both.
      this.slab('stone1','column',[2.6,17.35],7.16,.86,.8,{foot:4.4})
      this.gems('first',[[3.4,14.7],[2.6,17.35],[1.5,20.4]],5,.72,7.3)
      this.foe('ember1',place(-2.2,22.7),place(3.6,22.2),.7)
      this.slab('stone2','crumble',[-.35,24.8],7.6,.84,.76,{foot:5})
      this.slab('stone3','column',[-1.3,27],7.7,.78,.72,{foot:5})
      this.gems('second',[[.3,23.1],[-.35,24.8],[-1.3,27],[-.6,29.2]],6,.6,7.86)
      this.item('heart1','heart',place(9.4,20.6))
      this.put('fork','sign',place(1.9,32.2),'Two seals hold the Smelter Gate. One sleeps under the cinder hill. One is on the cliff.',{faces:[.2,28],mark:4})
      this.foe('ember2',place(-8.6,35.9),place(-3.6,35.1),.75)
      this.gems('west',[[-2.5,34.6],[-7,35.7],[-13,37]],5)
      // The cellar. A heavy stone rides in a worn groove to its plate.
      this.stones.push({id:'boulder',from:place(-20.6,40.5),to:place(-24.7,42.6),plate:'west'})
      this.put('west','switch',place(-24.7,42.6),'The stone holds the seal down. One light on the gate!')
      this.put('heavy','sign',place(-19.1,37.5),'This plate wants something heavy. Lean into the stone to push it.',{faces:[-14.6,36.6],mark:0})
      this.put('cellar','chest',place(-25.5,37.2),'15 gems',{faces:[-19,38.6]})
      this.foe('ember3',place(14.6,39.4),place(8.4,36.6),.7)
      this.gems('east',[[3.4,34.9],[8.2,36.2],[14,37.6]],5)
      // Basalt columns climb the cliff behind the first steam vent.
      const perch=this.slab('perch','column',[21.4,42.6],12.9,1.9,1.7,{foot:7})
      this.slab('step1','column',[18.6,45.2],14.2,1.3,1.2,{foot:8})
      const top=this.slab('step2','column',[14.9,46.6],15.7,1.7,1.4,{foot:9})
      this.put('steam1','vent',place(17,38.2),'Steam! Step into the vent and let it lift you.',
         {target:place(perch.x,perch.n,perch.y)})
      this.item('perchgem0','gem',place(20.3,43.3,perch.y))
      this.item('perchgem1','gem',place(18.6,45.2,14.2));this.item('heart2','heart',place(22.2,43.1,perch.y))
      this.put('east','switch',place(top.x,top.n,top.y),'The cliff seal is awake. One light on the gate!')
      // Back under the vault, between its walls. The lantern stands far enough
      // behind that nobody can light it through the bars.
      this.put('smelter','gate',place(3,46),'Two seals hold this gate shut.',{needs:['west','east']})
      this.put('light1','lantern',place(5.1,49.2))
   }
   halls(){
      this.area=1
      const [low,middle,high]=storeys
      const at=(t:number,y:number,r=11.7)=>{const [x,n]=onHall(t,r);return place(x,n,y)}
      const row=(id:string,from:number,to:number,count:number,y:number,arc=0)=>{
         for(let i=0;i<count;i++){const f=i/(count-1);this.item(id+i,'gem',at(from+(to-from)*f,y),.43+arc*Math.sin(f*Math.PI))}
      }
      this.put('hallsign','sign',at(12,low,13.4),'Go round and up. The forge stands in the middle of the fire.',{faces:[1.4,46.6],mark:3})
      this.foe('coal1',at(17,low),at(43,low),.55)
      row('halla',14,44,5,low)
      this.slab('fall1','crumble',onHall(59.5),low+.06,.98,.98,{foot:7.6})
      row('hallb',49,70,4,low,.6)
      this.item('heart3','heart',at(86,low,13))
      this.slab('hook1','swing',onHall(117.5),low+.18,1.12,1.12,
         {sway:[-1.55*Math.cos(117.5*Math.PI/180),1.55*Math.sin(117.5*Math.PI/180)],rate:1.15})
      row('hallc',108,127,3,low,.35)
      this.put('valve1','switch',at(174.5,low,10.6),'The valve turns. Listen to the steam!')
      this.put('coffer','chest',at(174,low,13.1),'10 gems',{faces:[-1.8,71.6]})
      this.put('steam2','vent',at(153,low),'Up a storey on the steam!',{needs:['valve1'],target:at(193,middle),via:at(172,middle+3.1,10.2),span:1.9})
      row('halld',199,250,7,middle,.4)
      this.foe('coal2',at(228,middle),at(239,middle),.8)
      this.foe('coal3',at(258,middle,11.1),at(264,middle,12.7),.9)
      this.put('steam3','vent',at(272,middle),'Up a storey on the steam!',{target:at(291,high),via:at(281,high+2.4,10.6),span:1.7})
      this.foe('coal4',at(298,high),at(316,high),.55)
      row('halle',295,320,4,high)
      this.item('star1','star',at(332,high,13))
      const a=onHall(323,6.75)
      this.slab('bridge','column',a,high+.28,1.02,1.02,{foot:7.2})
      this.put('bellows','switch',place(4.9,63.3,hall.forge),'The bellows breathe again. The great flue is open!')
      this.put('hoard','chest',place(1.1,60.3,hall.forge),'25 gems',{faces:[5.6,59.4]})
      this.put('flue','vent',place(hall.x,hall.n,hall.forge),'Hold on tight!',{needs:['bellows'],
         target:place(37.4,71.2),via:place(15,64,54),span:4.08})
      const far=shoulder.at(3.2,-1.9)
      this.put('light2','lantern',place(far.x,-far.z))
   }
   shoulder(){
      this.area=2
      this.put('back2','vent',place(41.6,70.7),'Slide back to the forge',{asks:true,target:place(4.3,62.7,hall.forge),via:place(5,63.1,46.5),span:3.7})
      this.put('rafts','sign',place(38.4,76.3),'Cooled rock floats. Wait for the raft, then jump aboard.',{faces:[37.9,71.8],mark:2})
      const y=lake.level+.42
      this.slab('raft1','raft',[41.2,82.7],y,1.55,1.4,{sway:[.35,2.25],rate:.62,foot:y-.5})
      this.slab('cinder1','crumble',[42,88.5],y+.24,1.2,1.12,{foot:y-1})
      this.slab('raft2','raft',[42.5,94.4],y,1.5,1.4,{sway:[-.3,2.3],rate:.7,phase:2.1,foot:y-.5})
      this.gems('lake',[[41,79.4],[41.4,84],[42,88.5],[42.5,93.4],[42.6,99]],9,.3,y+.42)
      const islet=this.slab('islet','column',[47.6,88.3],y+.66,1.5,1.4,{foot:y-2})
      this.put('drift','chest',place(islet.x+.5,islet.n+.2,islet.y),'20 gems',{faces:[42,87.4]})
      this.foe('soot1',place(38.2,102.3),place(44.8,103),.6)
      this.gems('ledge',[[42.4,101.6],[41,106],[38,110.8]],5)
      const crown=this.slab('crown','column',[46.2,109.2],28.4,2.1,1.9,{foot:17})
      this.slab('crownstep','column',[43.1,111.8],25.4,1.2,1.1,{foot:17})
      this.put('geyser','vent',place(41.8,106.2),'The Crown is a long way up. Trust the geyser!',{target:place(45.6,108.8,crown.y),via:place(43,106.8,32.4),span:1.9})
      this.item('star2','star',place(46.9,109.8,crown.y))
      this.item('heart4','heart',place(43.1,111.8,25.4))
      this.foe('soot2',place(34.6,115.2),place(30.2,121.2),.6)
      this.gems('down',[[36,113.6],[32,118.8],[28.4,123.4]],5)
      this.put('light3','lantern',place(30.1,123.9))
   }
   mine(){
      this.area=3
      this.put('hub','sign',place(6.6,139.4),'Three tunnels, three seals. The gate on the far side counts them.',{faces:[12,140.6],mark:5})
      this.gems('shaft',[[22,131],[16,137],[9.5,141.4]],5)
      const perch=place(-1.4,135.3)
      this.put('steam4','vent',place(1.7,140),'Up to the gallery!',{target:perch,via:place(.6,138.4,24.1),span:1.5})
      this.gems('gallery',[[-3,134],[-7.6,130.3]],4)
      this.foe('drill1',place(-8.6,130.6),place(-4,133.3),.7)
      this.put('seal1','switch',place(-10.8,128.2),'One of the three is glowing.')
      this.gems('deep',[[9,147],[14.6,150],[18.4,152.4]],5)
      this.foe('drill2',place(18.6,151.4),place(22.4,155),.7)
      this.put('seal2','switch',place(22.2,152.2),'One of the three is glowing.')
      this.put('sump','chest',place(20,156),'A heart',{faces:[19.2,152.4]})
      this.slab('drift1','crumble',[crack.x,148.6],18.68,1.05,1.05,{foot:crack.level-.6})
      this.gems('crack',[[-8,148.2],[crack.x,148.6],[-15,149]],3,.7,18.6)
      this.put('seal3','switch',place(-16.6,149.6),'One of the three is glowing.')
      this.foe('drill3',place(-5.4,140.5),place(-11.6,139.3),.65)
      // Here the tunnel is cut through solid rock. Lower down it is not.
      this.put('crucible','gate',place(crucible.x,crucible.n),'Three seals hold the Crucible Gate.',{needs:['seal1','seal2','seal3'],faces:[-12.4,139.2]})
      this.put('light4','lantern',place(-27.6,133.9))
   }
   crater(){
      this.area=4
      this.put('tablet','tablet',place(-31.4,127.6),'An Echo Tablet',{faces:[-28.6,130]})
      this.gems('rim',[[-31.2,122.6],[-32.2,117.4]],4)
      this.foe('flare1',place(-31.3,120),place(-32,115.6),.6)
      const mid=rimRoad.near(-32,110.4)
      this.slab('hook2','swing',[mid.x,mid.n],26.72,1.18,1.18,{sway:[-.12,-1.62],rate:1.08})
      this.gems('gully',[[-32.1,113],[-31.8,110.4],[-31.4,107.8]],3,.4,27)
      this.gems('crest',[[-30.4,104.4],[-28,100.6],[-23.4,98.4]],5)
      this.put('light5','lantern',place(-18.3,96.6))
      this.put('rest','chest',place(-7.6,85.2),'A heart',{faces:[-11.4,88.4]})
      this.foe('flare2',place(3.4,83.6),place(11.6,87.8),.6)
      this.gems('bowl',[[-11,87.8],[0,83.6],[11,87.6],[16.2,95.6]],8)
      this.item('star3','star',place(16.7,101.4))
      this.put('songGate','gate',place(-14.6,100),'The gate hums in threes. It knows the Ember Call.',{faces:[-19,100]})
      this.put('drum','home',place(4.9,102.6,floorOfCrater),'The mountain’s drum')
      this.put('down5','vent',place(-16.8,106),'Slide down to the slopes',{asks:true,needs:['home'],target:place(1.6,4.4),via:place(-10,70,64),span:4.8})
   }
}
