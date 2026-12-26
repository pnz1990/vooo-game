import * as T from 'three'
import {V,rng} from '../math'
import {globals,type Fields} from './field'
import {thin} from './shy'

// Steam and smoke. Every puff knows when it was let go and works out for
// itself where it has got to, so nobody has to push it along. The mesh may be
// moved: what has already risen goes with it.
export interface Vent{at:V;rise:number;size:number;drift?:V;puffs?:number;pace?:number;ink?:number;power?:number;beat?:number}
const puff=globals+/*glsl*/`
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
         vec3 lit=mix(vec3(.30,.33,.46),vec3(1.),day);
         #ifdef MOOD
         lit+=lampsNear(vec3(.55),vec3(0.),P);
         #endif
         #endif
         float near=smoothstep(.6,3.2,distance(cameraPosition,P));
         gl_FragColor=vec4(air(tone*lit,P),body*life.z*near*parting());
      }`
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
         vec3 p=origin.xyz+vec3(go.x*f*f,go.y*e*${alive?'on':'1.'},go.z*f*f)+vec3(sin(t*.31+who.y*17.),0.,cos(t*.27+who.y*11.))*origin.w*.55*f+modelMatrix[3].xyz;
         float size=origin.w*mix(.28,1.35,pow(f,.65))*(.75+.5*who.y),turn=who.y*6.28+(who.y-.5)*t*.32;
         vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
         vec2 k=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;
         p+=(x*k.x+y*k.y)*size;
         q=position.xy;P=p;tone=hue;life=vec3(f,who.y,who.w*${alive?'smoothstep(.02,.3,on)':'on'}*smoothstep(0.,.12,f)*pow(1.-f,1.2));
         gl_Position=life.z<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
      }`,fragmentShader:puff}))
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
// Clouds that go up once: flour, dust, the smoke of somebody who works hard.
// Each puff is told where it starts and how fast, and does the rest itself.
export class Clouds{
   readonly mesh:T.Mesh
   private next=0
   private from:T.InstancedBufferAttribute;private go:T.InstancedBufferAttribute;private who:T.InstancedBufferAttribute;private hue:T.InstancedBufferAttribute
   private c=new T.Color()
   constructor(u:Fields,readonly most:number,name='Clouds'){
      const quad=new T.InstancedBufferGeometry(),make=(n:number)=>{const a=new T.InstancedBufferAttribute(new Float32Array(most*n),n);a.setUsage(T.DynamicDrawUsage);return a}
      quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3])
      this.from=make(4);this.go=make(4);this.who=make(4);this.hue=make(3)
      for(let i=0;i<most;i++)this.who.setXYZW(i,-99,1,0,0)
      quad.setAttribute('origin',this.from);quad.setAttribute('go',this.go);quad.setAttribute('who',this.who);quad.setAttribute('hue',this.hue);quad.instanceCount=most
      // who: when it began, how long it lasts, a throw of the dice, how thick.
      this.mesh=new T.Mesh(quad,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:globals+/*glsl*/`
         attribute vec4 origin,go,who;attribute vec3 hue;
         varying vec2 q;varying vec3 P,tone;varying vec3 life;
         void main(){
            float age=t-who.x,f=age/who.y;q=position.xy;tone=hue;P=origin.xyz;life=vec3(0.);
            if(f<0.||f>=1.||who.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
            float slow=(1.-exp(-2.6*age))/2.6;
            vec3 p=origin.xyz+go.xyz*slow+vec3(sin(t*.4+who.z*17.),0.,cos(t*.33+who.z*11.))*.25*f;p.y+=go.w*age;
            float size=origin.w*mix(.42,1.75,pow(f,.45))*(.7+.6*who.z),turn=who.z*6.28+(who.z-.5)*age*.8;
            vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
            vec2 k=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;p+=(x*k.x+y*k.y)*size;P=p;
            life=vec3(f,who.z,who.w*smoothstep(0.,.05,f)*pow(1.-f,1.1));
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
         }`,fragmentShader:puff}))
      this.mesh.name=name;this.mesh.frustumCulled=false;this.mesh.renderOrder=20;this.mesh.userData.noShade=true
   }
   puff(t:number,x:number,y:number,z:number,size:number,vx:number,vy:number,vz:number,rise:number,life:number,power:number,ink:number){
      const i=this.next++%this.most,{c}=this
      this.from.setXYZW(i,x,y,z,size);this.go.setXYZW(i,vx,vy,vz,rise);this.who.setXYZW(i,t,life,Math.random(),power);c.setHex(ink);this.hue.setXYZ(i,c.r,c.g,c.b)
      this.from.needsUpdate=this.go.needsUpdate=this.who.needsUpdate=this.hue.needsUpdate=true
   }
   // A ring of them along the floor, and a heap in the middle.
   burst(t:number,at:V,many:number,size:number,speed:number,lift:number,life:number,power:number,ink:number){
      for(let i=0;i<many;i++){const g=(i+Math.random())/many*6.283,k=speed*(.45+.55*Math.random());this.puff(t,at.x+Math.sin(g)*size*.5,at.y+size*.4*Math.random(),at.z+Math.cos(g)*size*.5,size*(.6+.7*Math.random()),Math.sin(g)*k,lift*Math.random(),Math.cos(g)*k,.12,life*(.6+.6*Math.random()),power,ink)}
   }
}
