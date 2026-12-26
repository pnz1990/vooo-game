import * as T from 'three'
import {Draft} from '../art/mesh'
import {celPaint} from '../cast/paint'
import {V,TAU,mix,noise,rng,smooth} from '../math'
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
      if(on_*(f_+thick+A.y-.34*part_)<.62)discard;
      base=mix(dye(vec3(.30,.43,.66)),dye(vec3(.80,.90,.99)),smoothstep(.44,.78,f_));
      add=base*mix(.02,.09,day);wrap=.3;rim=.10;`,{span,thick:{value:thick}})
   m.fragmentShader='uniform vec2 span;uniform float thick;\n'+m.fragmentShader
   return {m,span:span.value,thick:m.uniforms.thick as {value:number}}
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
/** A sheet, `wide` along x, from the origin down. `frayed` it falls apart towards its edges. */
export function veil(u:Fields,high:number,wide:number,thick=.02,frayed=0){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=Math.max(4,Math.round(high*2)),n=Math.max(4,Math.round(wide*3))
   for(const k of [0,1]){const first=b.count;for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){const f=j/rows,x=(i/n-.5)*wide;b.point(p.set(x,-f*high,.10*Math.sin(x*3+k*2)+k*.13),white,x*1.6,f*high,.95,frayed?frayed*(noise(x*2.1+k*5,f*.8)-.62-.9*smooth(.55,1,Math.abs(i/n*2-1))):0,.2+k*.41)}b.join(first,n,rows)}
   const {m,span,thick:much}=paint(u,thick),mesh=b.mesh(m,'Veil of water');mesh.userData.noShade=true
   return {mesh,span,thick:much}
}
/** All round something that comes up out of the water: from its rim, a closed `line` where it is widest, straight down. `thick` says how much of it there still is. */
export function skirt(u:Fields,line:readonly V[],high:number,out=.3){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=Math.max(8,Math.round(high*1.3)),n=line.length,mid=line.reduce((m,q)=>m.addScaledVector(q,1/n),new V())
   for(const k of [0,1]){
      const first=b.count;let along=0
      for(let i=0;i<=n;i++){
         const q=line[i%n],d=p.copy(q).sub(mid).setY(0).normalize().clone(),turn=i%n/n*TAU;if(i)along+=q.distanceTo(line[i-1])
         // Here it gushes, there it is a thread, and between them there is none at all. It comes round to where it began.
         const much=.62*(noise(Math.cos(turn)*5.1+9,Math.sin(turn)*5.1+k*3)-.5)+.30*(noise(Math.cos(turn)*17+3,Math.sin(turn)*17+k*7)-.5)
         // It comes out from under the edge, for its own upper end would be a cut in the air. Then it shoots out a little, and falls.
         for(let j=0;j<=rows;j++){
            const f=Math.pow(j/rows,1.6),down=f*(high+.3),free=smooth(.15,1.3,down)
            const away=mix(-.30,.05+k*.10,smooth(0,.55,down))+out*free*(k*.4+(1.5+2.4*much)*Math.sqrt(f)+.25*Math.sin(turn*31+k*2))
            b.point(p.copy(q).addScaledVector(d,away).setY(q.y+.3-down),white,along*.55,down,.95,much,.2+k*.41)
         }
      }
      b.join(first,rows,n)
   }
   const {m,span,thick}=paint(u,.02),mesh=b.mesh(m,'Water running off');mesh.userData.noShade=true
   return {mesh,span,thick}
}
/** The wave that runs away from there on all sides: the same `line`, and it is scaled as it goes. */
export function surge(u:Fields,line:readonly V[],high=.8,wide=.20){
   const b=new Draft(),white=new T.Color(1,1,1),p=new V(),rows=12,n=line.length,mid=line.reduce((m,q)=>m.addScaledVector(q,1/n),new V());let along=0
   for(let i=0;i<=n;i++){
      const q=line[i%n];if(i)along+=q.distanceTo(line[i-1])
      for(let j=0;j<=rows;j++){const f=j/rows,x=f*2-1,up_=Math.pow(Math.max(0,1-x*x),1.5)*(.72+.28*Math.sin(along*.7)*Math.sin(along*.23+1));b.point(p.copy(q).sub(mid).multiplyScalar(1+wide*(f-.4)).setY(up_*high-.10),white,along*.3,f,.9,0,f)}
   }
   b.join(0,rows,n)
   const ebb={value:1},m=celPaint(u,/*glsl*/`
      float a_=texture(randomField,vec2(patchUV.x*.35,patchUV.y*.42-t*.10)).r,b_=texture(randomField,vec2(patchUV.x*1.1+t*.03,patchUV.y*1.3)).g;
      float foam_=smoothstep(.44,.62,.55*a_+.45*b_+.30*smoothstep(.95,.45,abs(patchUV.y*2.-1.))-.16-.5*(1.-ebb));
      // Only the lace of it. Between the threads one sees the lake.
      if(foam_<.12)discard;
      base=mix(dye(vec3(.46,.62,.74)),dye(vec3(.92,.97,1.)),foam_);
      add=base*mix(.02,.10,day)*foam_;wrap=.3;rim=.2;`,{ebb});m.fragmentShader='uniform float ebb;\n'+m.fragmentShader
   const mesh=b.mesh(m,'A wave that runs out');mesh.position.copy(mid).setY(0);mesh.userData.noShade=true
   return {mesh,ebb}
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
