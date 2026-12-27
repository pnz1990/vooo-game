import {bake} from './bakery'
import {bounce,type Plan} from './bounce'
import {lightMap} from './lamps'
import type {Fields} from './field'
import {Vector3,Vector4} from 'three'

// A place under a roof with holes in it. The sun only gets where a hole lets it: one big one in the shape of a moon, and
// some small round ones. Everything else lives on what that throws back (`bounce.ts`), and on its lamps. The paints ask
// `opened()` in field.ts, so what lies in the light, the beams in the air and the light on the water all agree.
export interface Roof{
   /** How high it hangs over the middle of the big hole. */
   high:number
   /** The big hole: a circle, and what is covered of it by another one. */
   moon:{x:number;n:number;r:number;in:number;ox:number;on:number}
   /** The small ones. At most seven. */
   stars:readonly (readonly [x:number,n:number,r:number])[]
}
export function underRoof({high,moon,stars}:Roof,plan:Plan):Fields&{lidGap:{value:Vector4}}{
   const {x,y,z,w,h,d,cell}=plan.box
   return {
      bounceVolume:{value:bake(lightMap(new Uint8Array(4*w*h*d),{w,h,d}),'shared','bounce',[plan],()=>bounce(plan))},
      bounceMin:{value:new Vector3(x,y,z)},bounceSpan:{value:new Vector3(w*cell,h*cell,d*cell)},
      lidMoon:{value:new Vector4(moon.x,-moon.n,moon.r,high)},
      // The last number says how far the roof has been opened: with 1 there is none.
      lidGap:{value:new Vector4(moon.ox,-moon.on,moon.in,0)},
      lidStar:{value:Array.from({length:7},(_,i)=>{const s=stars[i];return s?new Vector3(s[0],-s[1],s[2]):new Vector3(0,9999,0)})}
   }
}
