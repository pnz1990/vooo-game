import {V,clamp,mix,smooth} from '../math'

// Something is shown: the lens leaves his shoulder, goes from key to key, and
// comes back. With `glide` it does so in one move, without a cut; with `cut` as
// well only the way back is one, for when there is a wall in between.
export interface Key{t:number;eye:V;look:V;fov:number;cut?:boolean}
export interface Scene{id:string;age:number;span:number;keys:Key[];glide:boolean;cut?:boolean;
   /** The ground trembles under the lens: in metres, at this age of the scene. */
   shake?(age:number):number}
export const key=(t:number,eye:V,look:V,fov:number,cut=false):Key=>({t,eye,look,fov,cut})
export function pose(o:Scene,eye:V,look:V){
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
