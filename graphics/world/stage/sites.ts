import type {Island} from '../../src/gameplay/journal'
import {V} from '../../src/math'
import {reliefs,type Lamp} from './relief'
import {Ground} from './relief-map'

// Where the little islands lie in the little sea. One metre here is ten
// there, and heights are stretched a bit, as on any good relief globe. The
// next island always lies to the right.
export interface Site{
   name:Island
   // The middle of the island, and the scale of its ground and its heights.
   x:number;z:number;s:number;h:number;from:number;lift:number
   mid:[number,number]
   ground?:Ground
   lamps:readonly Lamp[]
   // Where the leaf waits, and which way it looks.
   dock:V
   // What the view should keep in its middle, and how far around it to look.
   heart:V;wide:number;high:number
   // By how much the picture is moved up to keep the leaf in it.
   low:number
}
const berry=new Ground(reliefs.berry),volcano=new Ground(reliefs.volcano),grape=new Ground(reliefs.grape)
export const sites:Site[]=[
   {name:'berry',x:0,z:-9.4,s:.1,h:.14,from:0,lift:0,mid:[43,68],ground:berry,lamps:reliefs.berry.lamps,dock:new V(-.6,.08,3.4),heart:new V(0,1.1,-7.5),wide:10,high:5,low:.09},
   {name:'volcano',x:26,z:-13.4,s:.1,h:.13,from:0,lift:0,mid:[-2,42],ground:volcano,lamps:reliefs.volcano.lamps,dock:new V(25.6,.08,3.6),heart:new V(25.6,2.3,-12),wide:10,high:8.4,low:.24},
   {name:'cherry',x:53,z:-9,s:.1,h:.1,from:36,lift:3,mid:[0,-20],lamps:reliefs.cherry.lamps,dock:new V(50.4,2.5,2.9),heart:new V(53,6.2,-9.4),wide:11,high:15,low:.02},
   {name:'banana',x:80,z:-13.4,s:.1,h:.1,from:0,lift:0,mid:[52,10],lamps:reliefs.banana.lamps,dock:new V(79.4,.08,3.2),heart:new V(80,2.7,-11),wide:11,high:13,low:.20},
   {name:'grape',x:107,z:-8.6,s:.088,h:.12,from:0,lift:0,mid:[0,0],ground:grape,lamps:reliefs.grape.lamps,dock:new V(106.4,.08,3.6),heart:new V(107,1.6,-8),wide:11,high:7,low:.14},
   // From outside it is a block of pastel rock with four corners. Its lamps show on the roof of it.
   {name:'cotton',x:134,z:-9.4,s:.072,h:.12,from:0,lift:0,mid:[0,0],lamps:reliefs.cotton.lamps.map(([id,area,x,,n])=>[id,area,x*.86,25,n*.86] as const),dock:new V(133.4,.08,1.4),heart:new V(134,1.7,-8.4),wide:11,high:7,low:.14}
]
export const siteOf=(name:Island)=>sites.find(o=>o.name===name)!
export const spot=(o:Site,x:number,y:number,n:number)=>new V(o.x+(x-o.mid[0])*o.s,(y-o.from)*o.h+o.lift,o.z-(n-o.mid[1])*o.s)
// The way the leaf takes from one dock to the next, f from 0 to 1. Low over
// the water, and up on the wind where the next one floats.
export function passage(a:Site,b:Site,f:number,out=new V()){
   const s=f*f*(3-2*f),up=Math.sin(Math.PI*f)
   out.lerpVectors(a.dock,b.dock,s)
   out.y=a.dock.y+(b.dock.y-a.dock.y)*(b.dock.y>a.dock.y?s*s:1-(1-s)*(1-s))+.12*up
   out.z+=1.9*up
   return out
}
