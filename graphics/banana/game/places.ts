import {presents} from './gifts'
import type {V} from '../../src/math'
import type {Good,Item} from '../../src/gameplay/atlas'
import {anchors,at,cellAt,cellarY,far,feedY,floorY,gantryY,highDeck,isle,knot,landingY,lane,ledge,lowDeck,lowY,mast,nook,northBank,perch,press,racks,rafts,roofTop,slopeOf,tide,towers,upper} from '../stage/plan'
import {crown,eastEnd,eastLoft,ledgeA,northDeck,office,parcels,shelf,south as southDeck,street,tower,upY,westDeck,westLoft,type Label} from '../stage/tower'
import {bulbs,thorn} from './spots'
import {depot,loge} from '../stage/depot'
import {portico as gateway} from '../stage/plan'
import {balcony,boards,camp,dovecote,flues,hub,palms,roofY,starDeck,tank,wagon,west as lineW,east as lineE,whistleDeck} from '../stage/roofs'

export type {Good,Item}
export type PlaceKind='lantern'|'sign'|'chest'|'stall'|'switch'|'paddle'|'console'|'line'|'spot'|'board'|'wheel'|'valve'|'target'|'thorn'|'winch'|'bulb'|'air'|'punch'|'flap'|'tablet'|'songGate'
export interface Place{
   id:string;kind:PlaceKind;at:V;area:number;text:string
   angle?:number;mark?:number;needs?:string[]
   // Wayside lamps save a spot inside a section.
   stop?:number
   // What of it stands in the way: how wide and how high.
   solid?:[r:number,h:number]
   // A line to slide down on.
   to?:V
}
export interface Guard{id:string;area:number;from:V;to:V;tin?:boolean;
   // A stamp on legs, with this label, and the room it keeps to.
   stamp?:Label;room?:[x0:number,x1:number,n0:number,n1:number]
   // It sits in this parcel until somebody opens it.
   when?:string
   // It only stands on the roofs in one of the two shifts.
   shift?:'day'|'night'}
export const south=0,west=-Math.PI/2,east=Math.PI/2,north=Math.PI
export const start=()=>at(16.6,10.6,upper)
// Where the eye goes when somebody opens the belts.
export class Directory{
   readonly items:Item[]=[]
   readonly places:Place[]=[]
   readonly guards:Guard[]=[]
   readonly named=new Map<string,Place>()
   private put(id:string,kind:PlaceKind,p:V,text:string,more:Partial<Place>={}){
      const o:Place={id,kind,at:p,area:0,text:text||presents[id]?.name||'',...more}
      this.places.push(o);this.named.set(id,o)
      return o
   }
   private item(id:string,kind:Good,p:V,area=0){this.items.push({id,kind,at:p,area})}
   private count=0
   // Gems on a line, so many of them, at the height of a hand.
   private row(a:V,b:V,n:number,lift=.62,arch=0,area=0){
      for(let i=0;i<n;i++){const f=n>1?i/(n-1):0,p=a.clone().lerp(b,f);p.y+=lift+arch*4*f*(1-f);this.gem(p,area)}
   }
   private gem(p:V,area=0){this.item('gem'+this.count++,'gem',p,area)}
   private guard(id:string,from:V,to:V,area=0,tin=false){this.guards.push({id,area,from,to,tin})}
   get(id:string){const o=this.named.get(id);if(!o)throw Error('Nothing here is called '+id);return o}
   constructor(){
      const post:Partial<Place>={solid:[.17,1.4]}
      // ------------------------------------------------------- the high docks
      this.put('quaySign','sign',at(22.7,34.6,upper),'Crane yard: straight ahead. Belt towers: to the right. Two switches start the great belt!',{angle:-.5,mark:4,...post})
      this.put('stall','stall',at(26,34,upper),'',{angle:north-.35,solid:[.95,1.66]})
      this.put('craneLight','lantern',at(25.6,49.6,upper),'A lamp by the crane. It keeps our place.',{stop:1,...post})
      this.put('console','console',at(13.4,49.4,upper),'',{angle:south,solid:[.62,1.62]})
      this.put('westSwitch','switch',at(19,76.4,roofTop),'',{angle:south,solid:[.55,1.82]})
      this.put('beltLight','lantern',at(68.5,37.6,landingY),'A lamp on the tower. The wind up here!',{stop:1,...post})
      this.put('paddle','paddle',at(50,31.6,27),'')
      this.put('eastSwitch','switch',at(94.6,66.3,towers.east.y),'',{angle:south,solid:[.55,1.82]})
      this.put('eastLine','line',at(93.7,59.3,towers.east.y),'Slide down',{to:at(38.3,43.4,feedY)})
      this.put('mastLine','line',at(mast.x,mast.n,mast.y),'Slide down',{to:at(40.6,35,upper)})
      const {x,n}=cellAt(5,3)
      this.put('yardChest','chest',at(x,n,upper),'',{angle:west})
      this.put('dockChest','chest',at(26.4,34.9,lowY),'',{angle:west})
      // On the approach side of the crow’s nest, clear of the solid mast.
      this.item('star1','star',at(mast.x+.64,mast.n,mast.y+1.15))
      // Along the gallery and out of the loading door.
      this.row(at(15.6,-3.4,upper),at(15.6,2.8,upper),3);this.row(at(17,15,upper),at(18,23.4,upper),4);this.row(at(18.5,26.4,upper),at(18.5,36,upper),4)
      // Down to the yard, up the containers, and round the console.
      this.row(at(19,43,upper),at(19,51.6,upper),4);this.row(at(14.4,73.2,roofTop),at(14.4,78.6,roofTop),4);this.row(at(23.6,78.6,roofTop),at(23.6,73.2,roofTop),4)
      // Up both belts, and round the barrels.
      const up=(id:string,a:number,b:number,k:number,lift=.62)=>{const s=slopeOf.get(id)!;for(let i=0;i<k;i++)this.item('gem'+this.count++,'gem',s.point(s.long*(a+(b-a)*i/(k-1)),0).setY(s.height(s.long*(a+(b-a)*i/(k-1)))+lift))}
      up('beltA',.2,.85,6);up('beltB',.2,.85,6);up('lane',.12,.26,3);up('lane',.42,.58,3);up('lane',.76,.92,3)
      this.row(at(34,36.8,upper),at(42.6,36.8,upper),4)
      // Under the quay, where the sea can be heard.
      this.row(at(8.4,34.7,lowY),at(23.4,34.7,lowY),7)
      this.item('dockHeart','heart',at(6,34.6,lowY+.7));this.item('towerHeart','heart',at(64.2,64.4,towers.two.y+.7));this.item('yardHeart','heart',at(27.9,53.4,upper+.7))
      // Along the great belt, as it runs into the hall.
      this.row(at(35,36,feedY),at(35,20,feedY),6);this.row(at(35,4.4,19.5),at(35,-4.4,19.5),4);this.row(at(35,-8,20.6),at(35,-15,23.9),4)
      this.guard('quayGuard',at(41.6,33.4,upper),at(33.4,38.6,upper));this.guard('yardGuard',at(12.6,53,upper),at(14.8,49.8,upper));this.guard('dockGuard',at(13.6,34.7,lowY),at(20.6,34.7,lowY))
      // ------------------------------------------------------- the great hall
      this.put('light1','lantern',at(30,-25.2,landingY),'',{needs:['westSwitch','eastSwitch'],...post})
      this.put('hallSign','sign',at(38.2,-22.5,landingY),'Freight lift. Up: parcels. Down: do not go down. Out of order until somebody finds its wheels.',{angle:-.5,mark:2,...post})
      this.put('hallChest','chest',at(104.6,-26.4,floorY),'',{angle:west})
      this.item('hallHeart','heart',at(83.6,-27.4,floorY+.7));this.item('lipHeart','heart',at(13.4,-24.6,upper+.7))
      this.row(at(15.8,-8.8,upper),at(15.8,-23,upper),5)
      this.row(at(39,-14,floorY),at(39,-6,floorY),4);this.row(at(55.6,10,floorY),at(72,10,floorY),6);this.row(at(84,-16,floorY),at(103,-19,floorY),7);this.row(at(82,14,floorY),at(100,14,floorY),6);this.row(at(25,-12,floorY),at(25,10,floorY),6);this.row(at(48.4,24,floorY+1),at(33.6,25.4,upper-1),5)
      this.guard('hallGuard1',at(52,-12,floorY),at(66,-14,floorY));this.guard('hallGuard2',at(80,8,floorY),at(96,6,floorY));this.guard('hallGuard3',at(92,-18,floorY),at(104,-20,floorY));this.guard('hallGuard4',at(26,-14,floorY),at(26,6,floorY))
      this.machine()
   }
   // What the machine has lost, and what stands between him and it.
   private machine(){
      const post:Partial<Place>={solid:[.17,1.4],area:1},a:Partial<Place>={area:1}
      this.put('board','board',at(40.6,-28,landingY),'',a)
      this.put('hallStall','stall',at(24.8,-28.2,landingY),'',{angle:north,solid:[.95,1.66],area:1})
      // The stamping line and the small wheel.
      this.put('pressLight','lantern',at(58.2,22,floorY),'A lamp by the stamping line. Take your time.',{stop:1,...post})
      this.put('pressLever','switch',at(60.4,15,floorY),'',{angle:west,solid:[.55,1.82],area:1})
      this.put('wheelS','wheel',at(97.2,press.mid,press.y),'Take the small wheel',{angle:west,solid:[.4,.9],area:1})
      for(const x of [69.1,75.3,81.5,87.7])this.gem(at(x,press.mid,press.y+.62),1)
      this.gem(at(93.4,press.mid-1,press.y+.62),1);this.gem(at(93.4,press.mid+1,press.y+.62),1)
      this.item('lineHeart','heart',at(98.6,21.4,press.y+.7),1)
      // The floors that hang from one another, and the walk in the east.
      this.put('floorsA','target',at(racks[1],-.5,25.1),'',a);this.put('floorsB','target',at(racks[2],-.5,25.1),'',a)
      this.item('star2','star',at((nook.x0+nook.x1)/2,(nook.n0+nook.n1)/2,nook.y+1.15),1)
      for(const [x,n] of [[84.4,-9.2],[87.8,-9.2],[84.4,-4.8],[87.8,-4.8]] as const)this.gem(at(x,n,nook.y+(n<-7?1:0)+.62),1)
      this.put('eastLight','lantern',at(110.8,-8.4,23),'A lamp high over the hall. What a view!',{stop:1,...post})
      this.put('steamSwitch','switch',at(110.9,3.4,23),'',{angle:west,solid:[.55,1.82],area:1})
      this.put('hallLine','line',at(109,9.7,23),'Slide down',{to:at(77.6,12.4,floorY),area:1})
      this.row(at(110,12,23),at(110,26,23),5,.62,0,1);this.item('eastHeart','heart',at(110,27.8,23.7),1)
      // Steam, and the middle wheel.
      this.put('valveA','valve',at(81.3,10.8,floorY),'',{angle:north,solid:[.24,2.2],area:1})
      this.put('valveB','valve',at(79.9,4.6,lowDeck.y),'',{angle:north,solid:[.24,2.2],area:1})
      this.put('boilerLight','lantern',at(77,4,lowDeck.y),'A lamp between the boilers. Nice and warm.',{stop:1,...post})
      this.put('wheelM','wheel',at(70.7,-7.6,highDeck.y),'Take the middle wheel',{angle:east-.5,solid:[.4,.9],area:1})
      for(let i=0;i<4;i++)this.gem(at(78.6,8.9,floorY+3.4+i*2.4),1)
      for(let i=0;i<5;i++)this.gem(at(78.5,-3.3,lowDeck.y+2.6+i*2.4),1)
      // Under the roof, and the way to the foreman's balcony.
      this.row(at(78.4,-15,perch.y),at(78.4,-19,perch.y),3,.62,0,1);this.row(at(76.2,-23.2,perch.y),at(73.4,-24.5,perch.y),3,.62,0,1);this.row(at(69.1,-23,perch.y),at(67,-20.4,perch.y),3,.62,0,1);this.row(at(64.4,-15.2,perch.y),at(61.2,-12.4,perch.y),3,.62,0,1)
      this.put('walkLight','lantern',at(76,-8.4,perch.y),'A lamp right under the roof. Do not look down!',{stop:1,...post})
      this.item('walkHeart','heart',at(81,-12.6,perch.y+.7),1)
      this.put('balconyLine','line',at(52.6,-11.4,perch.y),'Ride over to the balcony',{to:at(30.7,28,27),area:1})
      this.put('balconyChest','chest',at(27.4,28.9,27),'',{angle:south,area:1})
      this.guard('walkGuard1',at(76.3,-23.1,perch.y),at(73.7,-24.4,perch.y),1);this.guard('walkGuard2',at(64.2,-15,perch.y),at(61.4,-12.6,perch.y),1);this.guard('eastGuard',at(110,-18.9,23),at(110,-24.4,23),1)
      // Down in the cellar, before the briars.
      this.put('light2','lantern',at(47.4,-13.2,cellarY),'',{needs:['lift'],...post})
      this.row(at(50,-18.6,cellarY),at(50,-16.4,cellarY),2,.62,0,1)
      this.underworks()
   }
   // The lake of syrup, and the roots that have grown into it.
   private underworks(){
      const post:Partial<Place>={solid:[.17,1.4],area:2},a:Partial<Place>={area:2},Y=cellarY,G=gantryY,low=tide.causeway
      this.put('cellarStall','stall',at(45,-17.6,Y),'',{angle:east-.4,solid:[.95,1.66],area:2})
      // The chamber of the roots.
      bulbs.forEach((p,i)=>this.put('bulb'+i,'bulb',p.clone(),'',a))
      this.put('sword','thorn',thorn.clone(),'',{angle:west-.5,solid:[.5,.8],area:2})
      this.put('cageChest','chest',at(65.4,-12.8,Y),'',{angle:south,area:2})
      this.row(at(58.4,-15.2,Y),at(61.6,-15.2,Y),3,.62,0,2);this.row(at(66,-25.4,Y),at(74.6,-25.4,Y),5,.62,0,2);this.item('chamberHeart','heart',at(75.2,-27.2,Y+.7),2)
      // The south bank and the sluice.
      this.put('bankLight','lantern',at(54.4,-6.4,Y),'A lamp by the lake. It smells of pancakes here.',{stop:1,...post})
      this.put('lakeSign','sign',at(47.2,-2.4,Y),'Syrup lake. High tide: please go by raft. Low tide: please wipe your boots.',{angle:.4,mark:1,...post})
      this.put('winch','winch',at(24.9,-6.2,Y),'',{angle:south+.35,solid:[.72,1.74],area:2})
      this.row(at(38.6,-6.2,Y),at(29,-6.2,Y),6,.62,0,2);this.item('bankHeart','heart',at(23.3,-6.4,Y+.7),2)
      this.guard('bankGuard',at(39.4,-4,Y),at(44,-4,Y),2)
      // Along the bed.
      this.row(at(60.4,-4.6,Y-1.4),at(68,-4.6,low+1.2),4,.62,0,2)
      this.row(at(72.2,0,low),at(72.2,15,low),6,.62,0,2);this.row(at(66,5.2,low),at(52,5.2,low),6,.62,0,2);this.row(at(60,17.5,low),at(69,17.5,low),4,.62,0,2);this.row(at(53.7,22.9,low),at(38.4,22.9,low),6,.62,0,2)
      this.guard('bedTin1',at(66.4,5.2,low),at(51,5.2,low),2,true);this.guard('bedTin2',at(72.2,1,low),at(72.2,14,low),2,true)
      this.put('tideChest','chest',at(24.2,21.7,low),'',{angle:east,area:2});this.item('bedHeart','heart',at(74,-6.4,low+.7),2)
      // Over it.
      for(const o of rafts)this.gem(at(o.x,o.n,1.5),2)
      this.row(at(43,18.6,isle.y),at(48,18.6,isle.y),3,.62,0,2);this.item('isleHeart','heart',at(42.4,14.8,isle.y+.7),2);this.guard('isleGuard',at(43,16,isle.y),at(48.4,16,isle.y),2)
      this.put('ledgeChest','chest',at(24,23.6,ledge.y),'',{angle:south,area:2});this.row(at(24,19.6,ledge.y),at(24,21.6,ledge.y),2,.62,0,2)
      this.guard('northGuard',at(68.6,24.4,northBank.y),at(68.6,28,northBank.y),2);this.item('northHeart','heart',at(82,28,northBank.y+.7),2);this.row(at(78.6,24.6,northBank.y),at(82.6,24.6,northBank.y),3,.62,0,2)
      // Up on the gantry.
      this.put('gantryLight','lantern',at(81.8,27.4,G),'A lamp under the ceiling. The lake looks small from here.',{stop:1,...post})
      this.row(at(63.8,24.5,G),at(48.6,24.5,G),7,.62,0,2);this.guard('westTin',at(38,26.8,G),at(43.6,23,G),2,true);this.item('westHeart','heart',at(36.2,27.4,G+.7),2)
      this.guard('eastTin1',at(93,20,G),at(103,20,G),2,true);this.guard('eastTin2',at(93,27,G),at(102,27,G),2,true);this.guard('eastGuard2',at(97,23.4,G),at(97,25.6,G),2);this.item('eastHeart2','heart',at(104.6,28,G+.7),2);this.row(at(85.4,24.5,G),at(89,24.5,G),3,.62,0,2)
      for(const o of anchors)this.put(o.id,'spot',at(o.x,o.n,G),'',a)
      this.row(at(62.6,-1.6,G),at(60.4,-3,G),2,.62,0,2);this.item('southHeart','heart',at(63.8,-6.4,G+.7),2)
      // Where the wheel comes down, and the way home.
      this.put('wheelF','wheel',at(knot.x,knot.n,far.y),'',{angle:west-.3,area:2})
      this.guard('shoreGuard',at(95,-2,Y),at(105,-2,Y),2);this.row(at(78,5.3,far.y),at(81.6,5.3,far.y),3,.62,0,2);this.row(at(87,5.3,far.y),at(94,5.3,far.y),4,.62,0,2);this.item('shoreHeart','heart',at(106.4,12.4,Y+.7),2)
      this.put('light3','lantern',at(96.4,2.6,Y),'',{needs:['wheelF'],...post})
      this.row(at(99,-10,Y),at(99,-15,Y),3,.62,0,2);this.row(at(95,-16,Y),at(88,-16,Y),4,.62,0,2)
      this.sorting()
   }
   // The tower where everything gets a label.
   private sorting(){
      const post:Partial<Place>={solid:[.17,1.4],area:3},L=westLoft.y,E=eastLoft.y,S=street.y
      const walker=(id:string,mark:Label,from:V,to:V,room:[number,number,number,number])=>this.guards.push({id,area:3,from,to,stamp:mark,room})
      // The reception, where one becomes a parcel.
      this.put('mailLight','lantern',at(54.4,-51.6,upY),'A lamp in the sorting tower. So many letters!',{stop:1,...post})
      this.put('mailSign','sign',at(46.6,-47.6,upY),'Label first, tube second. Bananas go west, stars go east, leaves go south. No label, no ride!',{angle:south+.2,mark:3,...post})
      this.put('mailStall','stall',at(56.6,-47.6,upY),'',{angle:south,solid:[.95,1.66],area:3})
      this.row(at(50,-34,upY),at(50,-43,upY),6,.62,0,3);this.row(at(40,-51.8,upY),at(36,-51.8,upY),3,.62,0,3);this.item('mailHeart','heart',at(64.6,-52.4,upY+.7),3)
      // The loft in the west, and the presents.
      this.put('westLight','lantern',at(35.2,-65.4,L),'A lamp in the west loft. Mind the edge.',{stop:1,...post})
      for(const o of parcels)if(o.id!=='gift2')this.gem(at(o.x,o.n,o.y+3.5),3)
      this.guards.push({id:'giftGuard',area:3,from:at(51.6,-71.6,46.6),to:at(53.6,-71.6,46.6),when:'gift2'})
      this.item('westLoftHeart','heart',at(35,-68.2,L+.7),3)
      this.put('airA','air',at(65.1,-62.4,ledgeA.y),'',{angle:west,solid:[.5,2.6],area:3})
      this.row(at(61.6,-65,ledgeA.y),at(63.8,-65,ledgeA.y),3,.62,0,3)
      // The loft in the east, the ring, and three doors.
      this.put('ringLight','lantern',at(65,-55.4,E),'A lamp by the sorting ring. Round and round it goes.',{stop:1,...post})
      walker('leafStamp1',3,at(61.2,-60.4,E),at(61.2,-64.8,E),[59.8,65.4,-68.9,-55.2]);walker('leafStamp2',3,at(64,-68,E),at(64,-61.4,E),[59.8,65.4,-68.9,-55.2])
      for(let i=0;i<8;i++){const g=(i+.5)*Math.PI/4;this.gem(at(50+Math.sin(g)*6.9,-62+Math.cos(g)*6.9,E+.62),3)}
      this.put('airB','air',at(52.2,-73.6,southDeck.y),'',{angle:west,solid:[.5,2.6],area:3})
      this.put('cardChest','chest',at(50,-47.3,northDeck.y),'',{angle:south,area:3})
      this.item('deckHeart','heart',at(38.4,-60,westDeck.y+.7),3);this.row(at(38.8,-63.8,westDeck.y),at(35.4,-63.8,westDeck.y),4,.62,0,3)
      // The street of stamps.
      this.put('streetLight','lantern',at(35.2,-72.2,S),'A lamp before the stamping street. Deep breath!',{stop:1,...post})
      for(const x of [40.4,44.4,46.9,50,53.9,57.9])this.gem(at(x,street.mid,S+.62),3)
      this.put('airC','air',at(65.1,-70.4,S),'',{angle:west,solid:[.5,2.6],area:3})
      this.item('endHeart','heart',at(64.8,-76.8,S+.7),3);this.row(at(eastEnd.x0+2,-68,S),at(eastEnd.x0+2,-64,S),3,.62,0,3)
      // All the way up.
      this.put('crownLight','lantern',at(56,-56,crown.y),'A lamp above the trays. Only the clock is higher.',{stop:1,...post})
      this.item('shelfHeart','heart',at(58.8,-77,shelf.y+.7),3);this.row(at(60.4,-75.6,shelf.y),at(63.6,-72,shelf.y),4,.62,0,3)
      this.put('light4','lantern',at(50,-59.6,tower.floor),'',{needs:['spineOn'],...post})
      this.row(at(60.4,-59.6,tower.floor),at(53.4,-59.6,tower.floor),5,.62,0,3)
      // And at the very bottom, letters that never arrived.
      const F=tower.foot
      this.put('bottomSign','sign',at(54.8,-54.8,F),'Dead Letter Office. Only for mail that nobody can read any more. One letter is from a king, and it pricks.',{angle:north,mark:3,...post})
      this.put('letterChest','chest',at(60.4,-47.4,office.y),'',{angle:west,area:3})
      this.row(at(54,-49.8,F),at(58.6,-49.8,F),4,.62,0,3);this.row(at(38,-60,F),at(38,-70,F),5,.62,0,3);this.item('bottomHeart','heart',at(63.8,-75.8,F+.7),3)
      walker('starStamp',2,at(45,-66,F),at(45,-73,F),[36,63,-76,-55.5]);walker('bananaStamp',1,at(56,-59,F),at(61,-68,F),[36,64,-76,-55.5])
      this.rooftops()
   }
   // Out of the clock, and over the roofs.
   private rooftops(){
      const post:Partial<Place>={solid:[.17,1.4],area:4},B=balcony,C=camp,W=whistleDeck
      const clock=(id:string,x:number,n:number,y:number,angle:number)=>this.put(id,'punch',at(x,n,y),'',{angle,area:4})
      const guard=(id:string,from:V,to:V,shift:'day'|'night')=>this.guards.push({id,area:4,from,to,tin:shift==='night',shift})
      // The balcony under the dial.
      clock('balconyPunch',53.4,-43.6,B.y,north);this.put('dropSign','sign',at(46.7,-43.4,B.y),'Mind the gap in the railing. It is for painters. Painters have ropes.',{angle:north-.3,mark:2,...post})
      this.row(at(50,-37,B.y+.4),at(50,-26,B.y-2.6),5,.62,0,4)
      // The camp in the middle of the ridge.
      this.put('campLight','lantern',at(47,-3.1,C.y),'A lamp on top of the hall. You can see everything from here!',{stop:1,...post})
      this.put('campSign','sign',at(47,3.2,C.y),'By day: warm air and wide-awake guards. By night: cable cars, flowers, and everybody snores.',{angle:north,mark:2,...post})
      this.put('roofStall','stall',at(54.6,3.3,C.y),'',{angle:south,solid:[.95,1.66],area:4});clock('campPunch',56.2,-3.4,C.y,west)
      this.row(at(42,0,boards.y),at(16,0,boards.y),9,.62,0,4);this.row(at(61,0,boards.y),at(84,0,boards.y),8,.62,0,4)
      this.item('ridgeHeart','heart',at(5,0,boards.y+.7),4)
      // By the first rope, and round the glass house.
      guard('ropeGuard',at(9.6,9.2,roofY(9.2)),at(15.6,9.2,roofY(9.2)),'day');guard('palmTin',at(8,-8,roofY(8)),at(15,-8,roofY(8)),'night');guard('doveGuard',at(56,10.6,roofY(10.6)),at(58.8,10.6,roofY(10.6)),'day');guard('ridgeGuard',at(27,-11,roofY(11)),at(37,-11,roofY(11)),'day');guard('wagonTin',at(66,-13.6,roofY(13.6)),at(79,-13.6,roofY(13.6)),'night');guard('eastGuard3',at(86,12,roofY(12)),at(94,12,roofY(12)),'day')
      for(let i=0;i<8;i++){const g=(i+.5)*Math.PI/4;this.gem(at(palms.x+Math.sin(g)*4.4,palms.n+Math.cos(g)*4.4,palms.y+.62),4)}
      this.item('palmHeart','heart',at(palms.x,palms.n-4.2,palms.y+.7),4)
      // Where the pigeons live.
      this.put('doveChest','chest',at(dovecote.x+2.25,dovecote.n,dovecote.y),'',{angle:west,area:4});for(let i=0;i<5;i++)this.gem(at(dovecote.x,dovecote.n,roofY(dovecote.n)+2.4+i*1.5),4)
      // The wagon of the night watchman.
      this.put('wagonChest','chest',at(74,wagon.n1-.9,wagon.y),'',{angle:south,area:4});this.item('wagonHeart','heart',at(72.6,wagon.n1-1.2,wagon.y+.7),4)
      // The mast of the banana.
      this.put('hubLight','lantern',at(hub.x-1.25,hub.n+.75,hub.y),'A lamp on top of a banana. This is a first.',{stop:1,...post,solid:[.15,1.4]});clock('hubPunch',hub.x+1.2,hub.n+.75,hub.y,south+.6)
      for(let i=0;i<4;i++)this.gem(at(flues[1].x,flues[1].n,flues[1].y+3+i*3),4)
      // Along the two lines.
      const q={x:0,n:0,y:0}
      for(const [l,from,step,k] of [[lineW,10,5.5,14],[lineE,18,5.2,9]] as const)for(let i=0;i<k;i++){l.at(from+i*step,q);this.gem(at(q.x,q.n,q.y+.75+(i%3===1?.9:0)),4)}
      // On the tank.
      this.put('tankLight','lantern',at(tank.x+1.4,tank.n+2.1,tank.y),'A lamp on the water tank. The ropes hum in the wind.',{stop:1,...post});clock('tankPunch',tank.x-1.9,tank.n+1.7,tank.y,south+.5)
      this.put('flap','flap',at(tank.x+1.1,tank.n-2.3,tank.y),'',{angle:north,solid:[.46,1.62],area:4});this.item('tankHeart','heart',at(tank.x+2.6,tank.n-.2,tank.y+.7),4)
      for(const [i,k] of [[3,5],[4,7],[5,6]] as const)for(let j=0;j<k;j++)this.gem(at(flues[i].x,flues[i].n,flues[i].y+4+j*3.6),4)
      // The gallery with the whistle.
      const on=(g:number,r=4.1)=>at(W.x+Math.sin(g)*r,W.n+Math.cos(g)*r,W.y)
      this.put('whistleLight','lantern',on(1.35),'A lamp by the whistle. The whole island can hear it from here.',{stop:1,...post})
      this.put('tablet','tablet',on(-.75,4),'An Echo Tablet',{angle:north-.75,area:4})
      this.put('whistle','songGate',on(.05,3.35),'',{angle:north,area:4});this.item('whistleHeart','heart',on(2.6).setY(W.y+.7),4)
      // Somebody has lost a star on the other chimney.
      this.item('star3','star',at(starDeck.x-3.7,starDeck.n-.9,starDeck.y+1.15),4);this.item('starHeart','heart',at(starDeck.x+1.2,starDeck.n-3.6,starDeck.y+.7),4)
      // Down through the roof and the whole hall.
      for(let i=0;i<14;i++){const g=i*.62;this.gem(at(96+Math.sin(g)*3.4,Math.cos(g)*3.4,53-i*2.75),4)}
      this.put('light5','lantern',at(107.6,9.8,floorY),'',{needs:['whistle'],...post})
      // The Shipping Hall. The last lantern is lit by itself, when everybody goes
      // home. Until then there is a lamp in the gateway.
      const last:Partial<Place>={solid:[.17,1.4],area:5}
      this.put('depotLight','lantern',at(116.6,8.35,floorY),'A lamp in the gateway. In there somebody is still at work.',{stop:1,...last})
      const ringAt=(g:number,r:number,y=floorY)=>at(depot.x+Math.sin(g)*r,depot.n+Math.cos(g)*r,y)
      this.put('logeChest','chest',ringAt(Math.PI/2,18.7,loge.y),'',{angle:west,area:5})
      this.item('gateHeart','heart',at(116.6,.7,floorY+.7),5);this.item('logeHeart','heart',ringAt(-.52,18.6,loge.y+.7),5)
      for(let i=0;i<24;i++){const g=(i+.5)*Math.PI/12;if(Math.abs(g-Math.PI/2)>.2)this.gem(ringAt(g,18.5,loge.y+.62),5)}
      this.row(at(110.4,gateway.n,floorY),at(118.4,gateway.n,floorY),5,.62,0,5)
   }
}
void lane
