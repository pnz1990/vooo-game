import type {V} from '../math'
import type {Obstacle} from '../world/basin'

// Bearings use metres east and north of the camera at Grandmother's bluff.
// Three's forward axis faces north (-Z). Keep that conversion in one place.
export type Point = readonly [east:number, north:number]
export type Road = readonly Point[]
export interface Section {
 name:string
 mark:Point
 label:Point
 route:Road
 branches:readonly Road[]
 blurb:string
}
export const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function closest(road:Road,x:number,n:number){
 let best=Infinity
 for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i],dx=b[0]-a[0],dn=b[1]-a[1]
    const u=x-a[0],v=n-a[1]
    const t=Math.max(0,Math.min(1,(u*dx+v*dn)/Math.max(.00001,dx*dx+dn*dn)))
    const d=(u-t*dx)**2+(v-t*dn)**2
    if(d<best)best=d
 }
 return Math.sqrt(best)
}
// What one can pick up.
export type Good='gem'|'heart'|'star'
export interface Item {
  id:string
  kind:Good
  at:V
  area:number
  /** Not there before this has happened. */
  when?:string
}
// Something in the way, perhaps only for a while. What is `air` only the lens minds.
export interface Stop extends Obstacle {when?:()=>boolean;smallProp?:boolean;air?:boolean}
