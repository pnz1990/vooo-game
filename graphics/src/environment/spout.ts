import * as T from 'three'
import {Draft} from '../art/mesh'
import {celPaint} from '../cast/paint'
import {V,TAU,mix,rng} from '../math'
import type {Fields} from '../render/field'

// Small falling water: a trickle, a gush out of something that tips over, a
// thin veil in front of a cave. Full of holes, so that one sees through it.
const paint=(u:Fields,thick:number)=>{
   const span={value:new T.Vector2(-9,99)},m=celPaint(u,/*glsl*/`
      float s_=patchUV.y,x_=patchUV.x+A.z*7.;
      float f_=.62*texture(randomField,vec2(x_*.42,s_*.085-t*1.05)).r+.50*texture(randomField,vec2(x_*1.3,s_*.21-t*1.62)).g;
      float edge_=(f_-.5)*1.1;
      float on_=smoothstep(span.x-.2,span.x+.2,s_+edge_)*(1.-smoothstep(span.y-.2,span.y+.2,s_-edge_));
      // Between the eye and him it parts.
      vec3 v_=P-cameraPosition,w_=followTarget.xyz-cameraPosition;float k_=dot(v_,w_)/dot(w_,w_);
      float part_=step(.02,k_)*(1.-smoothstep(.86,.98,k_))*(1.-smoothstep(.55,1.5,length(v_-w_*k_)));
      if(on_*(f_+thick-.34*part_)<.62)discard;
      base=mix(dye(vec3(.30,.43,.66)),dye(vec3(.80,.90,.99)),smoothstep(.44,.78,f_));
      add=base*mix(.02,.09,day);wrap=.3;rim=.10;`,{span,thick:{value:thick}})
   m.fragmentShader='uniform vec2 span;uniform float thick;\n'+m.fragmentShader
   return {m,span:span.value}
}
/** Round, from the origin down. `span` says from where to where there is water now. */
export function spout(u:Fields,high:number,wide=.4,thick=.12){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=Math.max(4,Math.round(high*3))
   for(const [k,w] of [[0,1],[1,.62]] as const){
      const first=b.count,n=k?10:16
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const f=j/rows,a=i%n/n*TAU,r=wide*w*mix(.62,1,Math.sqrt(f));b.point(p.set(Math.cos(a)*r,-f*high,Math.sin(a)*r),white,i/n*4,f*high,.95,0,k*.37)}
      b.join(first,n,rows,true)
   }
   const {m,span}=paint(u,thick),mesh=b.mesh(m,'Falling water');mesh.userData.noShade=true
   return {mesh,span}
}
/** A sheet, `wide` along x, from the origin down. */
export function veil(u:Fields,high:number,wide:number,thick=.02){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=Math.max(4,Math.round(high*2)),n=Math.max(4,Math.round(wide*3))
   for(const k of [0,1]){const first=b.count;for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const f=j/rows,x=(i/n-.5)*wide;b.point(p.set(x,-f*high,.10*Math.sin(x*3+k*2)+k*.13),white,x*1.6,f*high,.95,0,.2+k*.41)}b.join(first,n,rows)}
   const {m,span}=paint(u,thick),mesh=b.mesh(m,'Veil of water');mesh.userData.noShade=true
   return {mesh,span}
}
/** What it does where it lands. */
export function crown(u:Fields,wide=.8){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),n=28
   for(let j=0;j<=5;j++)for(let i=0;i<=n;i++){const f=j/5,a=i%n/n*TAU,r=wide*mix(.45,1.15,f);b.point(p.set(Math.cos(a)*r,.26*Math.sin(f*Math.PI)*(1+.25*Math.sin(a*7)),Math.sin(a)*r),white,i/n*wide*7,f*4.6,.95,0,.7)}
   b.join(0,n,5,true)
   const {m}=paint(u,.02),mesh=b.mesh(m,'Splash');mesh.userData.noShade=true
   return mesh
}
/** Single drops, one after the other, from every point down to the ground under it. */
export function drips(u:Fields,from:readonly {at:V;high:number}[],size=.0095){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),r=rng(from.length*7+3)
   for(const {at,high} of from){
      const rows=Math.max(5,Math.round(high*7)),n=7,first=b.count,ph=r(0,1),fast=r(.85,1.2)
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const a=i%n/n*TAU;b.point(p.set(at.x+Math.cos(a)*size,at.y-j/rows*high,at.z+Math.sin(a)*size),white,i/n,j/rows*high,.95,ph,fast)}
      b.join(first,n,rows,true)
      // A ring where it lands.
      const k=b.count;for(let j=0;j<=1;j++)for(let i=0;i<=12;i++){const a=i%12/12*TAU,w=j?.125:.02;b.point(p.set(at.x+Math.cos(a)*w,at.y-high+.025,at.z+Math.sin(a)*w),white,j,-1-high,.95,ph,fast)}
      b.join(k,12,1)
   }
   const m=celPaint(u,`
      float s_=patchUV.y,every=1.35,go=t*3.1*A.z+A.y*9.;
      if(s_>=0.){float f_=fract((s_-go)/every);float in_=(f_-.905)/.095;if(in_<0.)discard;
         // Pointed at the top and round below; and none of them hangs before the lens like an icicle.
         float eye_=abs(dot(N,normalize(cameraPosition-P))),wide_=sat(in_*1.5)*sqrt(sat((1.-in_)*7.))*smoothstep(.7,2.,distance(P,cameraPosition));
         if(eye_<1.-wide_)discard;
         // Clear inside, bright along its edge and where the light goes through at the bottom.
         base=dye(mix(vec3(.74,.86,.94),vec3(.42,.55,.66),smoothstep(1.-wide_,1.,eye_)*(1.-.75*in_)));}
      else{float f_=fract((-1.-s_-go)/every),life=1.-f_;float w_=abs(patchUV.x-life);if(w_>.012+.055*(1.-life)||life>.93)discard;base=dye(mix(vec3(.80,.90,.97),vec3(.45,.55,.62),life));}
      add=base*mix(.05,.24,day);rim=.2;`),mesh=b.mesh(m,'Drops')
   mesh.userData.noShade=true
   return mesh
}
