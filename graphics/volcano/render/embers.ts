import * as T from 'three'
import {V,rng} from '../../src/math'
import type {Fields} from '../../src/render/field'

// Sparks and flakes of ash in a box that travels with the lens. Each mote
// wraps around it, so there are always some and never any at the edge.
export function drifting(u:Fields,count=420){
   const geo=new T.InstancedBufferGeometry(),r=rng(8191)
   geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,0,-1,0,1,0,0,0,1,0],3))
   geo.setIndex([0,1,2,0,2,3])
   const seed=new Float32Array(count*4)
   for(let i=0;i<seed.length;i++)seed[i]=r()
   geo.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
   geo.instanceCount=count
   const box=new V(26,15,26),eye={value:new V()}
   const mat=new T.ShaderMaterial({uniforms:{...u,box:{value:box},lens:eye},transparent:true,depthWrite:false,
      vertexShader:`attribute vec4 seed;uniform float t;uniform vec3 box,lens;varying vec2 q;varying vec3 ink;varying float fade;
      void main(){
         vec3 p=seed.xyz*box;
         float hot=step(.36,seed.w);
         p+=vec3(t*(.5+seed.x*.5)+sin(t*.9+seed.y*30.)*.6,t*mix(-.32,.55+seed.w,hot),t*.24+cos(t*.7+seed.z*40.)*.5);
         p=mod(p-lens+box*.5,box)-box*.5;
         float d=length(p/box*2.);
         fade=(1.-smoothstep(.6,1.,d))*smoothstep(.5,1.6,length(p));
         q=position.xy;
         ink=mix(vec3(.3,.25,.24),mix(vec3(2.6,.62,.06),vec3(2.9,1.5,.35),fract(seed.w*7.)),hot);
         fade*=mix(.55,.65+.35*sin(t*7.+seed.x*60.),hot);
         vec4 v=viewMatrix*vec4(p+lens,1.);
         float s=mix(.018,.026,hot)*(.6+seed.y);
         float spin=t*2.+seed.z*9.;
         v.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy*s;
         gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:'varying vec2 q;varying vec3 ink;varying float fade;void main(){float r=length(q);gl_FragColor=vec4(ink,fade*(1.-smoothstep(.40,.70,r)));}'})
   const mesh=new T.Mesh(geo,mat)
   mesh.name='Embers';mesh.frustumCulled=false;mesh.renderOrder=40
   mesh.userData.noShade=mesh.userData.noClip=true
   return {mesh,drift(at:V,_t:number){eye.value.copy(at)}}
}
