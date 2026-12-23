import * as T from 'three'
import {V,rng} from '../../src/math'
import {globals,type Fields} from '../../src/render/field'
import {thin} from '../../src/render/shy'

// Steam and smoke. Every puff knows when it was let go and works out for
// itself where it has got to, so nobody has to push it along.
export interface Vent{at:V;rise:number;size:number;drift?:V;puffs?:number;pace?:number;ink?:number;power?:number;beat?:number}
export function steam(u:Fields,vents:readonly Vent[],name='Steam',alive:T.IUniform<Float32Array>|undefined=undefined){
   const r=rng(4711),quad=new T.InstancedBufferGeometry(),from:number[]=[],go:number[]=[],who:number[]=[],hue:number[]=[],c=new T.Color()
   quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3])
   vents.forEach((v,i)=>{
      const n=v.puffs??9,d=v.drift??new V()
      c.set(v.ink??0xf4e6cf)
      for(let k=0;k<n;k++){from.push(v.at.x,v.at.y,v.at.z,v.size);go.push(d.x,v.rise,d.z,v.pace??.16);who.push((k+r(0,.6))/n,r(),i,v.power??.5);hue.push(c.r,c.g,c.b)}
   })
   quad.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(from),4));quad.setAttribute('go',new T.InstancedBufferAttribute(new Float32Array(go),4));quad.setAttribute('who',new T.InstancedBufferAttribute(new Float32Array(who),4));quad.setAttribute('hue',new T.InstancedBufferAttribute(new Float32Array(hue),3))
   quad.instanceCount=who.length/4
   const m=new T.Mesh(quad,new T.ShaderMaterial({uniforms:{...u,...(alive?{alive}:{})},transparent:true,depthWrite:false,vertexShader:globals+/*glsl*/`
      attribute vec4 origin,go,who;attribute vec3 hue;
      ${alive?`uniform float alive[${vents.length}];`:''}
      varying vec2 q;varying vec3 P,tone;varying vec3 life;
      void main(){
         float f=fract(who.x+t*go.w),e=1.-pow(1.-f,1.7),on=${alive?'alive[int(who.z+.5)]':'1.'};
         ${alive?'e=f*(1.55-.55*f);':''}
         vec3 p=origin.xyz+vec3(go.x*f*f,go.y*e*${alive?'on':'1.'},go.z*f*f)+vec3(sin(t*.31+who.y*17.),0.,cos(t*.27+who.y*11.))*origin.w*.55*f;
         float size=origin.w*mix(.28,1.35,pow(f,.65))*(.75+.5*who.y),turn=who.y*6.28+(who.y-.5)*t*.32;
         vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
         vec2 k=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;
         p+=(x*k.x+y*k.y)*size;
         q=position.xy;P=p;tone=hue;life=vec3(f,who.y,who.w*${alive?'smoothstep(.02,.3,on)':'on'}*smoothstep(0.,.12,f)*pow(1.-f,1.2));
         gl_Position=life.z<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:globals+/*glsl*/`
      varying vec2 q;varying vec3 P,tone;varying vec3 life;
      ${thin}
      void main(){
         float r=length(q);
         if(r>1.)discard;
         vec2 at=q*.21+life.y*vec2(3.7,9.1);
         float a=texture(randomField,at+t*.006).g,b=texture(randomField,at*2.3-t*.011).r,body=smoothstep(1.,.12,r+.95*(a-.5)+.55*(b-.5));
         if(body<.01)discard;
         #ifdef BRICK
         enter(P,vec3(0.));
         vec3 lit=ambientSky()*1.15+lightColour()*mix(.36,.22,housedAt)*(.75+.5*smoothstep(-.6,.8,dot(q,vec2(-.4,.7))+.6*(b-.5)))+hall.rgb*hall.rgb*8.*mix(.3,1.,lamped)*.5;
         #else
         vec3 lit=vec3(1.);
         #endif
         float near=smoothstep(.6,3.2,distance(cameraPosition,P));
         gl_FragColor=vec4(air(tone*lit,P),body*life.z*near*parting());
      }`}))
   m.name=name;m.frustumCulled=false;m.renderOrder=20;m.userData.noShade=true
   return m
}
// What rises from a fire and goes out on the way.
export function embers(u:Fields,spots:readonly {at:V;wide:number;high:number;many:number}[]){
   const r=rng(99),quad=new T.InstancedBufferGeometry(),from:number[]=[],who:number[]=[]
   quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3])
   for(const s of spots)for(let i=0;i<s.many;i++){from.push(s.at.x+r(-1,1)*s.wide,s.at.y,s.at.z+r(-1,1)*s.wide*.4,s.high);who.push(r(),r(),r(),r())}
   quad.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(from),4));quad.setAttribute('who',new T.InstancedBufferAttribute(new Float32Array(who),4));quad.instanceCount=who.length/4
   const m=new T.Mesh(quad,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:globals+/*glsl*/`
      attribute vec4 origin,who;varying vec2 q;varying float heat;
      void main(){
         float f=fract(who.x+t*mix(.09,.21,who.y));
         vec3 p=origin.xyz+vec3(sin(t*1.3+who.z*20.)*.5*f+(who.w-.5)*2.4*f,origin.w*f,cos(t*1.1+who.w*20.)*.5*f+1.6*f);
         float gap=distance(p,cameraPosition),size=max(.016+.02*who.z,gap*.0011);
         heat=smoothstep(0.,.08,f)*(1.-f)*(.55+.45*sin(t*9.+who.z*40.));
         vec4 at=viewMatrix*vec4(p,1.);at.xy+=position.xy*size;q=position.xy;gl_Position=projectionMatrix*at;
      }`,fragmentShader:`varying vec2 q;varying float heat;void main(){float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(2.4,.86,.16)*heat*(1.-r),1.);}`}))
   m.name='Embers';m.frustumCulled=false;m.renderOrder=21;m.userData.noShade=true
   return m
}
