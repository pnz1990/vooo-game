import * as T from 'three'
import {V,rng,up,TAU} from '../math'
import {Draft} from './mesh'
import {sweep,ring} from './sweep'
import {axes,loft} from './loft'
import type {Fields} from '../render/field'
import {material} from '../render/surface'

export const grainPaint=/*glsl*/`
   vec2 q=patchUV*vec2(.786,.238);
   vec3 roughs=brush(q.yx);
   vec3 gouge=texture(randomField,vec2(q.x*3.,q.y*.38)+roughs.xy*.078).rgb;
   vec2 fine=vec2(patchUV.x*4.42,patchUV.y*.429);
   float stripe=texture(randomField,fine+gouge.bg*.143).g;
   float crease=(1.-smoothstep(.29,.37,stripe))*smoothstep(.55,.63,gouge.r);
   float stress=1.-smoothstep(.006,.076,abs(.5-fract(patchUV.x*4.)));
   float fade=smoothstep(.51,.68,gouge.g+.21*roughs.z);
   base=C*(.57+.51*stripe+.38*gouge.g+roughs.r*.37-.36*crease);
   base+=vec3(.073,.049,.027)*fade;
   base*=1.+.117*stress;
   n=normalize(n+(gouge-.5)*.14);
   float pit=grit(vec2(patchUV.y*.16,patchUV.x*1.6),near(P,3.,12.)*detail);
   base*=1.+.55*pit;
   n=emboss(n,P,(.007*(stripe-crease)*near(P,5.,16.)+.0045*pit)*detail);
   ao=A.x;
   rim=.16;rough=.97;
`
export function joinery(u:Fields,first=''){
 return material(u,first+grainPaint)
}

export class Carpenter extends Draft{
 dice
 // How crooked the beams are. What one walks on has to lie flat.
 warp=1
 // Twelve sides for a beam one walks on. Small sticks do with fewer.
 constructor(seed:number,readonly sides=12){super();this.dice=rng(seed)}
 beam(a:V,b:V,w:number,d:number,paint:number,roll=0,taper=.912){
   const direction=b.clone().sub(a),height=direction.length()
   direction.normalize()
   const q=axes(direction)
   if(Math.abs(direction.y)<.82){
     const z=new V().crossVectors(up,direction).normalize()
     const x=new V().crossVectors(direction,z)
     q.setFromRotationMatrix(new T.Matrix4().makeBasis(x,direction,z))
   }
   q.multiply(new T.Quaternion().setFromAxisAngle(up,roll))
   const r=this.dice,shift=r(-.028,.028)*Math.min(3,height)*this.warp
   const clip=Math.min(w*.261,height*.085)
   const tint=new T.Color(paint).multiplyScalar(r(.81,1.14))
   const start=this.count
   loft(this,[
     [0,w*.84,d*.87],[clip,w,d],[height*.4,w*.976,d,shift],
     [height*.76,w*taper,d*taper*.971,shift*.43],[height-clip,w*taper,d*taper],
     [height,w*taper*.917,d*taper*.885],[height+.003,0,0],
   ],tint,{origin:a,rotation:q,segments:this.sides,steps:1,flatten:.22,
     deform:(p,theta,_,t)=>{p.x*=1+.024*Math.cos(theta*3+shift+3*t);if(t>.796)p.y+=Math.sin(theta*4+height)*clip*.173},
     pigment:(c,_,y)=>{if(y>=height-.003)c.multiplyScalar(1.34)},
     mask:(_,y)=>[.71+.28*Math.min(1,y*3.6),0,0]})
   for(let i=start;i<this.count;i++)this.uv[i*2+1]*=height
 }
 cord(a:V,b:V,radius:number,colour:number,drop:number){
   const m=a.clone().lerp(b,.5)
   m.y-=drop
   sweep(this,[ring(a,radius),ring(m,radius),ring(b,radius)],new T.Color(colour),{sides:6,divisions:6})
 }
 lash(point:V,radius:number,rope=.012,turns=2.7){
   const line=[]
   const p=radius*1.213
   for(let j=0;j<turns*11;j++){
     const a=TAU*j/11
     const warp=(x:number)=>Math.sign(x)*Math.abs(x)**.49
     line.push(ring(new V(warp(Math.cos(a))*p,j*rope*.16+.006*Math.sin(a),warp(Math.sin(a))*p).add(point),rope))
   }
   sweep(this,line,new T.Color(0xb59058),{sides:5})
 }
}
