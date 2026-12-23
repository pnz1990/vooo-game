import * as T from 'three'
import {V,mix} from '../../src/math'
import type {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'

// The banana on the roof. Whoever sails by has known for eighty years what is
// made in here. It is the same one on the world map, a hundred times smaller.
export const emblem={x:30,n:21,y:52.4,long:23}
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export function banana(d:Draft,place:(x:number,n:number,y:number)=>V=at,scale=1){
   const {x,n,y,long}=emblem,line=(f:number)=>{const a=mix(-1.18,1.12,f);return place(x+Math.sin(a)*long*.52,n,y+2.6+long*.42*(1-Math.cos(a)))}
   const part=(all:[number,number][],c:number,sides:number)=>sweep(d,all.map(([f,r])=>ring(line(f),r*scale)),new T.Color(c),{sides,divisions:(all.length-1)*3,cavity:.84})
   part([[.02,.5],[.06,1.05],[.14,1.7],[.30,2.35],[.5,2.55],[.72,2.2],[.86,1.45],[.93,.8]],0xe9bd3c,10)
   part([[-.012,.30],[.0,.52],[.03,.62]],0x5f4327,8);part([[.91,.86],[.97,.52],[1.05,.46],[1.07,.66]],0x8b8a35,8)
}
