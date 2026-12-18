import { V, mix, TAU } from '../../src/math'
import { ground, pathAt } from '../../src/world/land'
import { home } from '../../src/world/layout'
import { type Point, type Road } from './route'
import { gradeIsland } from '../stage/valley'

export const available = 1
export const start=home.clone()
export type Good='gem'|'heart'|'star'
export type Threat='bite'|'pod'
export type PlaceKind='spring'|'lantern'|'sign'|'banner'
export interface Item {
  id:string
  kind:Good
  at:V
  area:number
}
export interface Place {
  id:string
  kind:PlaceKind
  at:V
  area:number
  text:string
}
export interface Shelf {
  id:string
  x:number;n:number;y:number;w:number;d:number
  kind:'sky'
}
export interface Foe {
  id:string
  kind:Threat
  area:number
  from:V
  to:V
  pace:number
  shelf?:Shelf
}
export const place=(x:number,n:number,y=ground(x,-n))=>new V(x,y,-n)
export const onRoad=(n:number,offset=0)=>place(pathAt(n).x+offset,n)
export function heightAt(s:Shelf,x:number,n:number){
 return s.y+.051*Math.sin(1.7*(x-s.x))*Math.sin(n-s.n)
}
export const holds=(s:Shelf,x:number,n:number,margin=.038)=>((x-s.x)/(s.w+margin))**2+((n-s.n)/(s.d+margin))**2<1
export class Directory {
  readonly items:Item[]=[]
  readonly places:Place[]=[]
  readonly foes:Foe[]=[]
  readonly shelves:Shelf[]=[]
  readonly named=new Map<string,Place>()
  area=0
  constructor(){
    gradeIsland()
    this.meadow()
  }
  put(id:string,kind:PlaceKind,at:V,text=''){
    const mark={id,kind,at,area:this.area,text}
    this.places.push(mark);this.named.set(id,mark)
    return mark
  }
  get(id:string){return this.named.get(id)!}
  item(id:string,kind:Good,at:V,offset=.43){
    this.items.push({id,kind,at:at.clone().setY(at.y+offset),area:this.area})
  }
  gems(id:string,points:Road,count:number,arc=0,top?:(x:number,n:number)=>number){
    for(let i=0;i<count;i++){
       const f=i/Math.max(1,count-1),seg=f*(points.length-1),k=Math.min(points.length-2,Math.floor(seg))
       const q=points[k],r=points[k+1],x=mix(q[0],r[0],seg-k),n=mix(q[1],r[1],seg-k)
       this.item(id+i,'gem',place(x,n,top?.(x,n)),.43+arc*Math.sin(f*TAU/2))
    }
  }
  foe(id:string,from:V,to:V,pace=1,kind:Threat='bite',shelf?:Shelf){
    this.foes.push({id,kind,from,to,pace,area:this.area,shelf})
  }
  shelf(id:string,p:Point,w:number,d:number,y:number,kind:Shelf['kind']='sky'){
    const s={id,x:p[0],n:p[1],w,d,y,kind}
    this.shelves.push(s)
    return s
  }
  meadow(){
    this.area=0
    this.put('trailhead','sign',onRoad(6.48,.96),'Follow the green gems to the lantern.')
    this.put('bop','sign',onRoad(11.02,-1.22),'Jump onto a Strawbite to bounce off its crown.')
    this.put('lip','sign',onRoad(22.5,-1.42),'Jump again in the air to reach the grass above.')
    this.put('cap','spring',place(15.72,27.44),'Land on the mushroom to reach the sky ledge.')
    const shelf=this.shelf('lookout',[18.32,31.31],2.18,2.96,10.88)
    this.put('light1','lantern',onRoad(40.9,.68),'Hollow Hill')
    this.gems('st',[[1.36,4.67],[2.84,6.27],[4.55,9.52]],7)
    this.gems('bp',[[5.53,11.61],[6.09,14.19]],4,.75)
    this.gems('sh',[[4.36,16.15],[3.56,18.23],[4.67,20.96]],6)
    this.gems('up',[[7.02,20.44],[9.65,24.1]],5,.3)
    this.gems('lip',[[10.28,24.65],[10.49,25.32],[11.25,26.07]],3,.433)
    this.gems('wind',[[12.64,28.42],[14.9,32.1],[18.6,35.79]],6)
    const clouds=(x:number,n:number)=>heightAt(shelf,x,n)
    this.gems('sky',[[17.52,29.62],[18.11,31.66],[19.23,33.11]],5,.087,clouds)
    this.item('meadowHeart','heart',place(17.14,32.62,clouds(17.14,32.62)),.67)
    this.gems('last',[[19.26,36.5],[22.19,40.23]],5)
    this.foe('bramble',onRoad(12.04),onRoad(14.15),.872)
    this.foe('hedge',onRoad(15.16,-.32),onRoad(17.76,.31),1.08)
    this.foe('dancer',onRoad(19.42,.176),onRoad(21.45,-.196),.94)
    this.foe('crook',onRoad(27.03,.13),onRoad(29.83,-.12),1.11)
    this.foe('foothill',onRoad(32.91,-.22),onRoad(35.42,.22),.93)
    this.foe('skipper',place(19.05,29.92,shelf.y),place(18.64,33.56,shelf.y),.84,'bite',shelf)
    this.foe('watch',onRoad(36.4),onRoad(38.61),1.03)
  }
}
