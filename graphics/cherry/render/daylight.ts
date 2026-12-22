import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {V} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'
import {mouth,vestibule} from '../stage/isles'

// What waits at either end of the passage. From afar, while nothing below is
// drawn, its far end is dark. From below, the day pours in at the gate.
export function dusk(){
   const m=new T.Mesh(new T.PlaneGeometry(6,5),new T.MeshBasicMaterial({color:0x1d1830}))
   m.position.set(vestibule.x,vestibule.y+2,-(vestibule.to-.2))
   m.name='Dusk'
   m.userData.noClip=m.userData.noShade=true
   return m
}
// From the far side of the hall the world outside is a bright hole with a
// hint of a railing. This stands in for all of it, and gives way to the real
// thing while Vooo comes closer.
export const afar={from:14,to:17}
export function distance(u:Fields){
   const w=3.3,h=5.2,m=new T.Mesh(new T.PlaneGeometry(2*w,h),new T.ShaderMaterial({uniforms:{...u},transparent:true,depthWrite:false,vertexShader:/*glsl*/`
      varying vec3 P;varying vec2 q;
      void main(){P=(modelMatrix*vec4(position,1.)).xyz;q=vec2(position.x,position.y+${(h/2-.4).toFixed(2)});gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:globals+/*glsl*/`
      varying vec3 P;varying vec2 q;
      float bar(float x,float at,float half_){return smoothstep(half_+.05,half_,abs(x-at));}
      void main(){
         vec3 c=horizonTint(normalize(P-cameraPosition))*1.12;
         float drape=2.86-.34*(1.-sq(fract(q.x*.31+.2)*2.-1.));
         float dark=max(bar(fract(q.x*.9+.35)/.9,.5/.9,.06)*step(q.y,1.02),max(bar(q.y,.92-.05*sin(q.x*5.6),.035),bar(q.y,.5,.03)*.7));
         dark=max(dark*.62,smoothstep(.16,.02,q.y)*.55);
         dark=max(dark,.4*smoothstep(drape-.3,drape-.24,q.y)*smoothstep(drape,drape-.03,q.y)*step(.42,fract(q.x*2.3)));
         vec3 shape=mix(vec3(.03,.035,.09),vec3(.33,.20,.19),day);
         gl_FragColor=vec4(mix(c,shape,dark),smoothstep(${afar.from.toFixed(1)},${afar.to.toFixed(1)},distance(cameraPosition.xz,vec2(${vestibule.x.toFixed(2)},${(-vestibule.to).toFixed(2)}))));
      }`}))
   m.position.set(mouth.x,mouth.y+h/2-.4,-(mouth.n-2.2))
   m.rotation.y=Math.PI
   m.name='From afar';m.renderOrder=32
   m.userData.noClip=m.userData.noShade=true
   return m
}
export function daylight(u:Fields){
   // A few thin sheets of lit air, one behind the other.
   const b=new Draft(),c=new T.Color(),sheets=[[0,1],[1.7,.62],[3.7,.42],[6,.28],[8.6,.18],[11.6,.12]]
   for(const [deep,power] of sheets){
      const k=b.count,z=-(mouth.n+.9+deep)
      for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])b.point(new V(mouth.x+x*3.4,mouth.y+1.8+y*3.1,z),c,x,y,power)
      b.quad(k,k+1,k+2,k+3)
   }
   const m=b.mesh(new T.ShaderMaterial({uniforms:{...u},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:/*glsl*/`
      attribute vec3 mask;varying vec3 P;varying vec2 q;varying float power;
      void main(){P=position;q=uv;power=mask.x;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:globals+/*glsl*/`
      varying vec3 P;varying vec2 q;varying float power;
      void main(){
         // Whoever stands outside sees nothing of it.
         float behind=smoothstep(.4,5.,P.z-cameraPosition.z);
         float r=length(q*vec2(1.,.94)),veil=texture(randomField,vec2(q.x*.21+P.z*.13,q.y*.3-t*.012)).g;
         // It dies away towards the floor, and eyes get used to it on the way out.
         float f=pow(max(0.,1.-r),1.35)*(.62+.75*veil)*smoothstep(-.6,-.12,q.y);
         float used=mix(.2,.56,smoothstep(2.,19.,P.z-cameraPosition.z));
         vec3 glow=mix(vec3(.16,.25,.44)*.42,vec3(1.,.83,.66),day);
         gl_FragColor=vec4(glow*f*power*behind*used,1.);
      }`}),'Daylight')
   m.renderOrder=33
   m.userData.noClip=m.userData.noShade=true
   return m
}
