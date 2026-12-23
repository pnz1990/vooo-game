import type {V} from '../../src/math'
import type {Good,Item} from '../../berry/game/places'
import {at,cellAt,feedY,floorY,landingY,lane,lowY,mast,roofTop,slopeOf,towers,upper} from '../stage/plan'

export type {Good,Item}
export type PlaceKind='lantern'|'sign'|'chest'|'stall'|'switch'|'paddle'|'console'|'line'|'spot'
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
export interface Guard{id:string;area:number;from:V;to:V}
export const south=0,west=-Math.PI/2,east=Math.PI/2,north=Math.PI
export const start=()=>at(16.6,10.6,upper)
// Where the eye goes when somebody opens the belts.
export class Directory{
   readonly items:Item[]=[]
   readonly places:Place[]=[]
   readonly guards:Guard[]=[]
   readonly named=new Map<string,Place>()
   private put(id:string,kind:PlaceKind,p:V,text:string,more:Partial<Place>={}){
      const o:Place={id,kind,at:p,area:0,text,...more}
      this.places.push(o);this.named.set(id,o)
      return o
   }
   private item(id:string,kind:Good,p:V,area=0){this.items.push({id,kind,at:p,area})}
   private count=0
   // Gems on a line, so many of them, at the height of a hand.
   private row(a:V,b:V,n:number,lift=.62,arch=0){
      for(let i=0;i<n;i++){const f=n>1?i/(n-1):0,p=a.clone().lerp(b,f);p.y+=lift+arch*4*f*(1-f);this.item('gem'+this.count++,'gem',p)}
   }
   private guard(id:string,from:V,to:V,area=0){this.guards.push({id,area,from,to})}
   get(id:string){const o=this.named.get(id);if(!o)throw Error('Nothing here is called '+id);return o}
   constructor(){
      const post:Partial<Place>={solid:[.17,1.4]}
      // ------------------------------------------------------- the high docks
      this.put('quaySign','sign',at(22.7,34.6,upper),'Crane yard: straight ahead. Belt towers: to the right. Two switches start the great belt!',{angle:-.5,mark:4,...post})
      this.put('stall','stall',at(26,34,upper),'',{angle:north-.35,solid:[.95,1.6]})
      this.put('craneLight','lantern',at(25.6,49.6,upper),'A lamp by the crane. It keeps our place.',{stop:1,...post})
      this.put('console','console',at(13.4,49.4,upper),'',{angle:south,solid:[.62,1.15]})
      this.put('westSwitch','switch',at(19,76.4,roofTop),'',{angle:south,solid:[.55,1.6]})
      this.put('beltLight','lantern',at(68.5,37.6,landingY),'A lamp on the tower. The wind up here!',{stop:1,...post})
      this.put('paddle','paddle',at(50,31.6,27),'')
      this.put('eastSwitch','switch',at(94.6,66.3,towers.east.y),'',{angle:south,solid:[.55,1.6]})
      this.put('eastLine','line',at(93.7,59.3,towers.east.y),'Slide down',{to:at(38.3,43.4,feedY)})
      this.put('mastLine','line',at(mast.x,mast.n,mast.y),'Slide down',{to:at(40.6,35,upper)})
      const {x,n}=cellAt(5,3)
      this.put('yardChest','chest',at(x,n,upper),'',{angle:west})
      this.put('dockChest','chest',at(26.4,34.9,lowY),'',{angle:west})
      this.item('star1','star',at(mast.x,mast.n,mast.y+1.15))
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
      this.guard('quayGuard',at(41.6,33.4,upper),at(33.4,38.6,upper));this.guard('yardGuard',at(12.4,52.6,upper),at(25.6,52.6,upper));this.guard('dockGuard',at(13.6,34.7,lowY),at(20.6,34.7,lowY))
      // ------------------------------------------------------- the great hall
      this.put('light1','lantern',at(30,-25.2,landingY),'',{needs:['westSwitch','eastSwitch'],...post})
      this.put('hallSign','sign',at(39.4,-23.4,landingY),'Freight lift. Up: parcels. Down: do not go down. Out of order until somebody finds its wheels.',{angle:-1.1,mark:2,...post})
      this.put('hallChest','chest',at(104.6,-26.4,floorY),'',{angle:west})
      this.item('hallHeart','heart',at(83.6,-27.4,floorY+.7));this.item('lipHeart','heart',at(13.4,-24.6,upper+.7))
      this.row(at(15.8,-8.8,upper),at(15.8,-23,upper),5)
      this.row(at(39,-14,floorY),at(39,-6,floorY),4);this.row(at(55.6,10,floorY),at(72,10,floorY),6);this.row(at(84,-10,floorY),at(101,-22,floorY),7);this.row(at(82,14,floorY),at(100,14,floorY),6);this.row(at(25,-12,floorY),at(25,10,floorY),6);this.row(at(48.4,24,floorY+1),at(33.6,25.4,upper-1),5)
      this.guard('hallGuard1',at(52,-12,floorY),at(66,-14,floorY));this.guard('hallGuard2',at(80,8,floorY),at(96,6,floorY));this.guard('hallGuard3',at(92,-18,floorY),at(104,-20,floorY));this.guard('hallGuard4',at(26,-14,floorY),at(26,6,floorY))
   }
}
void lane
