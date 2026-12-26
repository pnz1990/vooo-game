import * as T from 'three'
import {loft,type Lathe} from '../art/loft'
import type {Draft} from '../art/mesh'
import {V,smooth} from '../math'

// What people with thin legs wear: a round toe, a sole one sees from the side,
// and a rolled cuff the leg comes out of. `at` is the spot on the ground right
// under the ankle, and the toe points north of it, towards +z.
export interface Shoe{
   /** Half as wide as the ball of the foot, half as long as the sole, and as high as the ankle. */
   wide:number;long:number;high:number
   /** How thick the leg is that goes in. */
   leg:number
   ink:number|T.Color
   sole?:number;cuff?:number
}
export function shoe(d:Draft,at:V,{wide:w,long:l,high:h,leg,ink,sole=0x4a3226,cuff}:Shoe){
   const c=new T.Color(ink),z=l*.36,rolled=cuff===undefined?c.clone().lerp(new T.Color(0xfff3d8),.34):new T.Color(cuff),
      made=(rings:Lathe[],colour:T.Color|number,pigment?:(c:T.Color,a:number,y:number)=>void)=>loft(d,rings,colour,{origin:at,segments:22,flatten:.88,pigment})
   made([[0,.001,.001,0,z],[0,w*.90,l*.93,0,z],[h*.05,w*1.05,l*1.04,0,z],[h*.20,w*1.07,l*1.06,0,z],[h*.26,w*.98,l*.98,0,z]],sole)
   made([[h*.22,w*.98,l*.98,0,z],[h*.46,w*1.03,l*.99,0,z*.99],[h*.72,w*.93,l*.82,0,z*.82],[h*.93,leg*1.75,leg*2.2,0,z*.34],[h*1.16,leg*1.42,leg*1.5,0,0]],c,
      // Lighter over the toes, where the light falls on them, and dark down at the sole.
      (q,a,y)=>q.multiplyScalar(.70+.34*smooth(h*.24,h*.60,y)+.10*Math.max(0,Math.cos(a))*smooth(h*.4,h*.7,y)))
   made([[h*1.02,leg*1.35,leg*1.40],[h*1.05,leg*1.72,leg*1.78],[h*1.18,leg*1.84,leg*1.90],[h*1.31,leg*1.70,leg*1.76],[h*1.34,leg*.98,leg*1.0]],rolled)
}
