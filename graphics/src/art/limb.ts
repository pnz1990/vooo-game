import * as T from 'three'
import {V,TAU,clamp,up} from '../math'
import type {Draft} from './mesh'

// Necks, tails, trunks of flesh: a round thing along a bent line whose back
// stays up however it winds. The skin is measured in metres, so that a pattern
// on it is as big on a thin part as on a thick one.
export interface Joint{p:V;
   /** Half as wide, and half as high. */
   w:number;h?:number}
export interface LimbStyle{
   sides?:number;rows?:number
   /** `a` runs from 0 on the back to ±π on the belly, `f` from one end to the other. */
   ink(c:T.Color,a:number,f:number,p:V):void
   shape?(a:number,f:number):number
   /** Over what part of its length each end is rounded off. */
   round?:readonly [number,number]
   mask?(a:number,f:number,p:V):number
}
/** Goes from one width to the next without a corner, and never further than either: a limb whose width went straight from
 * joint to joint would have an edge round it at every one of them. */
function evenly(v:readonly number[],long:readonly number[]){
   const s=long.map((l,i)=>(v[i+1]-v[i])/Math.max(1e-6,l)),m=v.map((_,i)=>{const a=s[Math.max(0,i-1)],b=s[Math.min(s.length-1,i)];return a*b<=0?0:2*a*b/(a+b)})
   return (i:number,k:number)=>{const q=k*k,r=q*k;return v[i]*(2*r-3*q+1)+v[i+1]*(3*q-2*r)+long[i]*(m[i]*(r-2*q+k)+m[i+1]*(r-q))}
}
export function limb(b:Draft,joints:readonly Joint[],{sides=40,rows=60,ink,shape,round=[0,0],mask}:LimbStyle){
   const curve=new T.CatmullRomCurve3(joints.map(j=>j.p),false,'centripetal'),first=b.count,along=new V(),rise=new V(),at=new V(),p=new V(),c=new T.Color(),was=new V(),across=new V(),side=new V(0,0,1)
   const apart=joints.slice(1).map((j,i)=>j.p.distanceTo(joints[i].p)),wide=evenly(joints.map(j=>j.w),apart),high=evenly(joints.map(j=>j.h??j.w),apart)
   let long=0
   for(let j=0;j<=rows;j++){
      const f=j/rows,t=f*(joints.length-1),i=Math.min(joints.length-2,Math.floor(t)),k=t-i
      curve.getPoint(f,at);curve.getTangent(f,along);across.crossVectors(along,up);
      // Where it goes straight up or curls over, the back goes on as it was before.
      if(across.lengthSq()>1e-3){across.normalize();if(j&&across.dot(side)<0)across.negate();side.copy(across)}
      rise.crossVectors(side,along).normalize()
      if(j)long+=at.distanceTo(was);was.copy(at)
      const end=(r:number,q:number)=>r&&q<r?Math.sqrt(Math.max(0,1-(1-q/r)**2)):1,e=end(round[0],f)*end(round[1],1-f)
      const w=wide(i,k)*e,h=high(i,k)*e
      for(let q=0;q<=sides;q++){
         const a=(q/sides-.5)*TAU,s=shape?.(a,f)??1
         p.copy(at).addScaledVector(rise,Math.cos(a)*h*s).addScaledVector(side,Math.sin(a)*w*s)
         c.setRGB(1,1,1);ink(c,a,f,p)
         b.point(p,c,a*(w+h)*.5,long,mask?.(a,f,p)??clamp(.72+.28*Math.cos(a)),0,.5)
      }
   }
   b.join(first,sides,rows,true)
}
