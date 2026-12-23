import * as T from 'three'
import {V,clamp,mix} from '../../src/math'
import type {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'

// The banana on the roof. Whoever sails by has known for eighty years what is
// made in here. It is the same one on the world map, a hundred times smaller.
// It was put on a mast so that it can turn with the wind, and its back is wide
// enough to walk on.
export const emblem={x:30,n:21,y:57.6,long:27,bend:.30}
const at=(x:number,n:number,y:number)=>new V(x,y,-n),thick=emblem.long/23
const body:[number,number][]=[[.02,.5],[.06,1.05],[.14,1.7],[.30,2.35],[.5,2.55],[.72,2.2],[.86,1.45],[.93,.8]]
const turn=(f:number)=>mix(-1.18,1.12,f)
const along=(f:number)=>Math.sin(turn(f))*emblem.long*.52,rise=(f:number)=>2.6+emblem.long*emblem.bend*(1-Math.cos(turn(f)))
export function banana(d:Draft,place:(x:number,n:number,y:number)=>V=at,scale=1){
   const {x,n,y}=emblem,line=(f:number)=>place(x+along(f),n,y+rise(f))
   const part=(all:[number,number][],c:number,sides:number)=>sweep(d,all.map(([f,r])=>ring(line(f),r*thick*scale)),new T.Color(c),{sides,divisions:(all.length-1)*4,cavity:.84})
   part(body,0xe9bd3c,16)
   part([[-.012,.30],[.0,.52],[.03,.62]],0x5f4327,10);part([[.91,.86],[.97,.52],[1.05,.46],[1.07,.66]],0x8b8a35,10)
}
const girthAt=(f:number)=>{
   for(let i=1;i<body.length;i++)if(f<=body[i][0]){const [a,p]=body[i-1],[b,q]=body[i],k=clamp((f-a)/(b-a));return mix(p,q,k*k*(3-2*k))*thick}
   return body[body.length-1][1]*thick
}
// How high its back is, `u` metres east of the mast when it points east, and
// how wide it is up there. Once for every quarter of a metre.
const reach_=11.4,cut=.25,backs:number[]=[],sides:number[]=[]
for(let i=0;i<=2*reach_/cut;i++){
   const u=-reach_+i*cut
   let top=-Infinity,wide=0
   for(let f=.02;f<=.95;f+=.004){const r=girthAt(f),d=u-along(f);if(Math.abs(d)<r){const h=Math.sqrt(r*r-d*d);if(rise(f)+h>top)top=rise(f)+h;if(h>wide)wide=h}}
   backs.push(emblem.y+top);sides.push(wide)
}
const read=(l:number[],u:number)=>{const q=clamp((u+reach_)/cut,0,l.length-1.001),i=Math.floor(q);return mix(l[i],l[i+1],q-i)}
export const arm=reach_
export const backAt=(u:number)=>read(backs,u)
// It is round, and only its back is flat enough to stand on.
export const backWide=(u:number)=>read(sides,u)*.62
