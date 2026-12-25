import * as T from 'three'
import {V,TAU,clamp,mix,up} from '../math'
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
export function limb(b:Draft,joints:readonly Joint[],{sides=40,rows=60,ink,shape,round=[0,0],mask}:LimbStyle){
   const curve=new T.CatmullRomCurve3(joints.map(j=>j.p),false,'centripetal'),first=b.count,along=new V(),rise=new V(),at=new V(),p=new V(),c=new T.Color(),was=new V(),across=new V(),side=new V(0,0,1)
   let long=0
   for(let j=0;j<=rows;j++){
      const f=j/rows,t=f*(joints.length-1),i=Math.min(joints.length-2,Math.floor(t)),k=t-i,A=joints[i],B=joints[i+1]
      curve.getPoint(f,at);curve.getTangent(f,along);across.crossVectors(along,up);
      // Where it goes straight up or curls over, the back goes on as it was before.
      if(across.lengthSq()>1e-3){across.normalize();if(j&&across.dot(side)<0)across.negate();side.copy(across)}
      rise.crossVectors(side,along).normalize()
      if(j)long+=at.distanceTo(was);was.copy(at)
      const end=(r:number,q:number)=>r&&q<r?Math.sqrt(Math.max(0,1-(1-q/r)**2)):1,e=end(round[0],f)*end(round[1],1-f)
      const w=mix(A.w,B.w,k)*e,h=mix(A.h??A.w,B.h??B.w,k)*e
      for(let q=0;q<=sides;q++){
         const a=(q/sides-.5)*TAU,s=shape?.(a,f)??1
         p.copy(at).addScaledVector(rise,Math.cos(a)*h*s).addScaledVector(side,Math.sin(a)*w*s)
         c.setRGB(1,1,1);ink(c,a,f,p)
         b.point(p,c,a*(w+h)*.5,long,mask?.(a,f,p)??clamp(.72+.28*Math.cos(a)),0,.5)
      }
   }
   b.join(first,sides,rows,true)
}
