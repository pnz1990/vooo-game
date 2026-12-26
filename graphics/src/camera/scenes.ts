import {V,clamp,mix,smooth} from '../math'

// Something is shown: the lens leaves his shoulder, goes from key to key, and
// comes back. With `glide` it does so in one move, without a cut, as long as
// nothing stands in between: the camera looks for itself. With `cut` as well it
// never glides back.
export interface Key{t:number;eye:V;look:V;fov:number;cut?:boolean;
   /** Where to stand and to look on a screen that is higher than wide, if what counts is off to one side. */
   tall?:readonly [eye:V,look:V]}
export interface Scene{id:string;age:number;span:number;keys:Key[];glide:boolean;cut?:boolean;
   /** The ground trembles under the lens: in metres, at this age of the scene. */
   shake?(age:number):number
   /** What Pip says while one looks, and when. Whoever skips the scene still hears the last of it. */
   says?:readonly Line[]}
export interface Line{t:number;text:string;time?:number}
export const key=(t:number,eye:V,look:V,fov:number,cut=false,tall?:Key['tall']):Key=>({t,eye,look,fov,cut,tall})
/** `tall` from 0 to 1: how much higher than wide the screen is. */
export function pose(o:Scene,eye:V,look:V,tall=0){
   if(tall>0&&o.keys.some(k=>k.tall))o={...o,keys:o.keys.map(k=>k.tall?{...k,eye:k.eye.clone().lerp(k.tall[0],tall),look:k.look.clone().lerp(k.tall[1],tall)}:k)}
   let i=0
   while(i<o.keys.length-2&&o.keys[i+1].t<=o.age)i++
   const a=o.keys[i],b=o.keys[i+1],k=clamp((o.age-a.t)/(b.t-a.t)),hold=b.cut?0:1
   // One long move, without a stop at every key.
   const pre=o.keys[i-1]&&!a.cut?o.keys[i-1]:a,post=o.keys[i+2]&&!o.keys[i+2].cut?o.keys[i+2]:b,f=i===0||a.cut?k*k*(2-k):i===o.keys.length-2?k+k*k-k*k*k:k
   const weave=(p:V,q:V,r:V,s:V,out:V)=>out.set(...(['x','y','z'] as const).map(c=>.5*(2*q[c]+(r[c]-p[c])*f+(2*p[c]-5*q[c]+4*r[c]-s[c])*f*f+(3*q[c]-p[c]-3*r[c]+s[c])*f*f*f)) as [number,number,number])
   if(!hold){eye.copy(a.eye);look.copy(a.look);return a.fov}
   weave(pre.eye,a.eye,b.eye,post.eye,eye);weave(pre.look,a.look,b.look,post.look,look)
   return mix(a.fov,b.fov,smooth(0,1,k))
}
