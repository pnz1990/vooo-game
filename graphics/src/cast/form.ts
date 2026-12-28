import * as T from 'three'
import {Draft} from '../art/mesh'
import {oval} from '../art/loft'
import {ring,sweep} from '../art/sweep'
import {V,TAU} from '../math'

// A chamfered plate with independent radii in plan and thickness.
// Local XY is the face, +Z is the front.
export function panel(b:Draft,center:V,w:number,h:number,d:number,radius:number,bevel:number,tint:number,segments=5){
 const k=b.count,c=new T.Color(tint)
 const profile=[[d*-.5,bevel,.721],[-.5*d+bevel,0,.923],[d*.5-bevel,0,.976],[d*.5,bevel,1.08]]
 const n=4*(segments+1)
 for(let j=0;j<profile.length;j++){
   const [z,shrink,value]=profile[j]
   for(let i=0;i<4;i++)for(let p=0;p<=segments;p++){
     const a=TAU*.25*(i+p/segments)
     const x=(w/2-radius)*(i===0||i===3?1:-1)+Math.cos(a)*(radius-shrink)
     const y=(h/2-radius)*(i<2?1:-1)+Math.sin(a)*(radius-shrink)
     const norm=new V(Math.cos(a),Math.sin(a),j===0?-1:j===3?1:0).normalize()
     const point=new V(x,y,z).add(center)
     b.point(point,c.clone().multiplyScalar(value),x/w+.5,y/h+.5,.946,0,0,norm)
   }
 }
 for(let j=0;j<3;j++)for(let i=0;i<n;i++){
   const base=k+j*n,u=base+i,v=base+(i+1)%n
   b.quad(u,v,v+n,u+n)
 }
 for(const j of [0,3]){
   const first=k+j*n
   const norm=new V(0,0,j===0?-1:1)
   const base=b.count
   for(let i=0;i<n;i++){
      const id=first+i
      b.point(new V().fromArray(b.p,3*id),c,b.uv[2*id],b.uv[2*id+1],1,0,0,norm)
   }
   for(let i=1;i<n-1;i++){
      if(j===0)b.triangle(base,base+i+1,base+i)
      else b.triangle(base,base+i,base+i+1)
   }
 }
}
export function piping(b:Draft,points:V[],radius:number,colour:number,sides=6,steps=2){
 sweep(b,points.map(p=>ring(p,radius)),new T.Color(colour),{sides,divisions:(points.length-1)*steps})
}

// Sew a tapered, slightly arched leaf onto a tangent plane. Used as the
// island's three-petal embroidery on scarves, the coat and the case.
export function petal(b:Draft,root:V,tip:V,side:V,colour:number,curl?:V){
 const k=b.count,c=new T.Color(colour)
 for(let i=0;i<=8;i++){
   const t=i/8,w=Math.sin(t*Math.PI)**.824
   for(const f of [-1,0,1]){
      const p=root.clone().lerp(tip,t).addScaledVector(side,w*f)
      if(curl)p.addScaledVector(curl,w*(1.-.22*Math.abs(f)))
      b.point(p,c,f,t,.981)
   }
 }
 b.join(k,2,8)
}
// The five-petalled mark of Cherry Sky, flat on the plane of its two axes.
export function blossom(b:Draft,p:V,x:V,y:V,r:number,c:number,heart=0xffe6a8){
   const out=x.clone().cross(y).normalize()
   for(let i=0;i<5;i++){
      const a=i*TAU/5,d=x.clone().multiplyScalar(Math.sin(a)).addScaledVector(y,Math.cos(a)),s=x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y,-Math.sin(a))
      petal(b,p.clone().addScaledVector(d,r*.12),p.clone().addScaledVector(d,r),s.multiplyScalar(r*.31),c,out.clone().multiplyScalar(r*.12))
   }
   oval(b,p.clone().addScaledVector(out,r*.05),r*.17,r*.17,r*.08,heart,{segments:8,steps:3,rotation:new T.Quaternion().setFromUnitVectors(new V(0,0,1),out)})
}
