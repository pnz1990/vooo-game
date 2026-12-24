import * as T from 'three'
import {V,mix,smooth,wrap} from '../math'
import {Draft} from './mesh'
import {ring,sweep} from './sweep'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

// Birds a long way off, each on a round of its own. The wings beat in the
// shader. By night they are at home.
export interface Round{x:number;y:number;z:number;rx:number;rz:number;pace:number;phase:number;size:number}
export function glide(u:Fields,rounds:readonly Round[],inks:readonly number[]=[0xe9e6dc,0x9aa3ae,0xcfd2d0]){
   const d=new Draft(),c=new T.Color(0xffffff),o=(x:number,y:number,z:number)=>new V(x,y,z)
   sweep(d,[ring(o(0,0,-.52),.02),ring(o(0,.02,-.38),.10),ring(o(0,.0,-.1),.17),ring(o(0,-.01,.25),.12),ring(o(0,.0,.5),.05,.10),ring(o(0,.01,.72),.02,.17)],c,{sides:8,divisions:12})
   for(const s of [-1,1]){const k=d.count;for(let j=0;j<=6;j++)for(let i=0;i<=2;i++){const f=j/6,w=.24*(1-.75*f*f);d.point(o(s*(.10+f*1.0),.05,-.16+(i/2-.5)*w*2+.24*f*f),c,i,j,1,f,0)}d.join(k,2,6)}
   const m=material(u,'thin=.5;rim=.3;base*=.8+.3*texture(randomField,P.xz*.6).g;')
   m.vertexShader=m.vertexShader.replace('C=color;A=mask;','C=color;A=mask;\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n').replace('vec3 objectNormal=normal;',`vec3 objectNormal=normal;
   #ifdef USE_INSTANCING
   {float seed_=instanceMatrix[3][0]*.13+instanceMatrix[3][2]*.11,rest_=smoothstep(.2,.7,sin(t*.7+float(gl_InstanceID)*1.9)),beat_=sin(t*13.+float(gl_InstanceID)*2.1)*mix(1.,.10,rest_)+.18*rest_;transformed.y+=beat_*mask.y*mask.y*.62;transformed.x*=1.-.16*abs(beat_)*mask.y;seed_*=1.;}
   #endif`)
   const mesh=new T.InstancedMesh(d.geometry(),m,rounds.length),pose=new T.Object3D(),ink=new T.Color();mesh.name='Birds';mesh.frustumCulled=false;mesh.userData.noShade=true
   rounds.forEach((_,i)=>mesh.setColorAt(i,ink.set(inks[i%inks.length])))
   return {mesh,move(t:number,day:number){
      mesh.visible=day>.3;if(!mesh.visible)return
      rounds.forEach((q,i)=>{const a=t*q.pace+q.phase,s=Math.sign(q.pace);pose.position.set(q.x+Math.cos(a)*q.rx,q.y+1.6*Math.sin(a*2.3+i),q.z+Math.sin(a)*q.rz);pose.rotation.set(0,Math.atan2(Math.sin(a)*q.rx*s,-Math.cos(a)*q.rz*s),-.34*s,'YXZ');pose.scale.setScalar(q.size);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)});mesh.instanceMatrix.needsUpdate=true
   }}
}

// Birds that sit about. They look round and peck, and when somebody comes too
// close they are off, and come back when it is quiet again.
// Under a roof they fly round and round below it, until they dare to come down.
export interface Perch{at:V;yaw:number;under?:{x:number;y:number;z:number;r:number}}
export class Perched{
   readonly mesh:T.InstancedMesh
   private state:{off:number;way:V}[]
   private pose=new T.Object3D()
   constructor(u:Fields,readonly spots:readonly Perch[],inks:readonly number[]=[0x8f9aa8,0xe9e4d8,0x767f91,0xb9a48c]){
      const d=new Draft(),o=(x:number,y:number,z:number)=>new V(x,y,z),white=new T.Color(0xffffff),pink=new T.Color(0xc96a4e),dark=new T.Color(0x3b4256),neck=new T.Color(0x5f8a86)
      // mask.y: 1 for head and neck, that move by themselves; mask.z: a wing.
      const part=(y:number,z:number,draw:()=>void)=>{const from=d.count;draw();for(let i=from;i<d.count;i++){d.mask[i*3+1]=y;d.mask[i*3+2]=z}}
      part(0,0,()=>{sweep(d,[ring(o(0,.11,-.235),.012,.05),ring(o(0,.125,-.15),.035,.055),ring(o(0,.13,-.06),.074,.072),ring(o(0,.135,.03),.088,.082),ring(o(0,.155,.095),.066,.066),ring(o(0,.18,.12),.03,.03)],white,{sides:12,divisions:16});for(const s of [-1,1])sweep(d,[ring(o(s*.035,.09,.02),.011),ring(o(s*.036,.012,.02),.009),ring(o(s*.036,.006,.065),.007)],pink,{sides:5,divisions:6})})
      part(1,0,()=>{sweep(d,[ring(o(0,.15,.075),.056),ring(o(0,.205,.10),.043),ring(o(0,.245,.115),.041)],neck,{sides:10,divisions:8});sweep(d,[ring(o(0,.235,.085),.02),ring(o(0,.255,.10),.042),ring(o(0,.262,.13),.040),ring(o(0,.255,.158),.016)],white,{sides:10,divisions:10});sweep(d,[ring(o(0,.254,.155),.012),ring(o(0,.246,.192),.003)],dark,{sides:6,divisions:4});for(const s of [-1,1])sweep(d,[ring(o(s*.030,.266,.128),.004),ring(o(s*.037,.266,.128),.010),ring(o(s*.041,.266,.128),.004)],dark,{sides:7,divisions:4})})
      // A wing. Folded it lies along the body like a drop, round at the shoulder
      // and pointed over the tail; its texture coordinates say where each point
      // of it is when it is spread: how far out, and how far to the front.
      const span=11,deep=5,ink_=new T.Color()
      for(const s of [-1,1])part(0,s,()=>{
         const k=d.count
         for(let j=0;j<=span;j++)for(let i=0;i<=deep;i++){
            const f=j/span,v=i/deep,tall=.062*(f<.26?Math.sqrt(Math.max(.02,1-(1-f/.26)**2)):Math.cos((f-.26)/.74*Math.PI*.5)**.72+.05)
            const bar=f>.90?.8:v>.5&&(Math.abs(f-.50)<.05||Math.abs(f-.68)<.05)?.72:v>.7&&f>.3?.25:0
            const lead=.085+.055*Math.sin(Math.min(1,f*1.5)*Math.PI*.5)-.20*f**2.4,chord=.205*Math.sqrt(Math.max(.012,1-f**2.6))*(1+.05*(j%2))
            d.point(o(s*(mix(.079,.030,f**1.5)+.019*Math.sin(v*Math.PI)*(1-.6*f)),.158-.030*f+tall*(1-2*v),.098-.375*f+.018*v),ink_.copy(white).lerp(dark,bar),f,lead-chord*v,.82+.18*(1-v))
         }
         d.join(k,deep,span)
      })
      // And a tail like a fan, half shut.
      part(0,0,()=>{const k=d.count;for(let j=0;j<=4;j++)for(let i=0;i<=8;i++){const f=j/4,g=(i/8-.5)*.95,l=.05+.155*f-.012*(i%2)*f;d.point(o(Math.sin(g)*l,.122-.016*f-.05*Math.abs(g)*f,-.135-Math.cos(g)*l),ink_.copy(white).lerp(dark,f>.8?.75:f>.5?.12:.3),i,j,.9)}d.join(k,8,4)})
      const m=material(u,'rough=.9;rim=.22;thin=.15;base*=.82+.32*texture(randomField,patchUV*.7+P.xz*.05).g;')
      m.vertexShader=m.vertexShader.replace('C=color;A=mask;','C=color;A=vec3(mask.x,0.,0.);\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n').replace('vec3 objectNormal=normal;',`vec3 objectNormal=normal;
   #ifdef USE_INSTANCING
   {float id_=float(gl_InstanceID),up_=instanceMatrix[3][3]*0.+step(1.02,length(instanceMatrix[1].xyz)),k_=t*.7+id_*2.7,peck_=(1.-up_)*smoothstep(.72,.9,sin(k_))*(.6+.4*sin(t*11.+id_)),look_=(1.-up_)*(1.-smoothstep(.5,.7,sin(k_)))*.9*sin(floor(t*1.1+id_*.37)*2.4);
   if(mask.y>.5){vec3 q_=transformed-vec3(0.,.15,.07);float c_=cos(look_),s_=sin(look_);q_.xz=mat2(c_,-s_,s_,c_)*q_.xz;c_=cos(peck_*1.7);s_=sin(peck_*1.7);q_.yz=mat2(c_,s_,-s_,c_)*q_.yz;transformed=q_+vec3(0.,.15,.07);}
   if(abs(mask.z)>.5&&up_>.5){
      // The hand of the wing comes after the arm.
      float w_=t*26.+id_*1.7,a_=sin(w_)*.92+.18,b_=a_+.62*sin(w_-1.1),arm_=min(uv.x,.42)*.40,hand_=max(uv.x-.42,0.)*.40;
      transformed=vec3(mask.z*(.045+cos(a_)*arm_+cos(b_)*hand_),.172+sin(a_)*arm_+sin(b_)*hand_,uv.y);
      float c_=mix(a_,b_,step(.42,uv.x));objectNormal=vec3(-mask.z*sin(c_),cos(c_),.12);}}
   #endif`)
      this.mesh=new T.InstancedMesh(d.geometry(),m,spots.length);this.mesh.name='Pigeons';this.mesh.frustumCulled=false;this.mesh.userData.noShade=true;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const ink=new T.Color();spots.forEach((_,i)=>this.mesh.setColorAt(i,ink.set(inks[(i*7)%inks.length])))
      this.state=spots.map(()=>({off:-1,way:new V()}))
   }
   move(t:number,dt:number,near:V){
      const {mesh,pose}=this
      this.spots.forEach((s,i)=>{
         const o=this.state[i],d=s.at.distanceTo(near)
         if(o.off<0&&d<2.4){o.off=0;s.under?o.way.set(Math.atan2(s.at.z-s.under.z,s.at.x-s.under.x)-2.1*t*(1+.06*(i%3)),0,0):o.way.set(s.at.x-near.x,0,s.at.z-near.z).normalize()}
         let size=1.0
         pose.position.copy(s.at);pose.rotation.set(0,s.yaw,0)
         if(o.off>=0&&s.under){
            const f=o.off,c=s.under;o.off+=dt;if(f>5&&d<3.2)o.off=5
            const w=f<5?smooth(0,1.3,f):1-smooth(5,6.6,o.off),a=o.way.x+2.1*t*(1+.06*(i%3)),r=c.r*(1-.08*(i%3)),bob=.16*Math.sin(t*2.3+i*2)
            pose.position.set(mix(s.at.x,c.x+Math.cos(a)*r,w),mix(s.at.y,c.y+.22*(i%4)+bob,smooth(0,.8,w)),mix(s.at.z,c.z+Math.sin(a)*r,w))
            pose.rotation.set(-.12*w,s.yaw+wrap(-a-s.yaw)*w,.42*w,'YXZ');size=1.06;if(o.off>6.6)o.off=-1
         }else if(o.off>=0){
            const f=o.off;o.off+=dt
            // Away in a bend, and after a while back the same way.
            if(f>9&&d<6)o.off=9
            const g=f<9?f:Math.max(0,11.2-f)*2.1,out=Math.min(g,5),a=Math.atan2(o.way.x,o.way.z)+.30*out+(i%2?.3:-.3)
            pose.position.x+=Math.sin(a)*out*out*.85;pose.position.z+=Math.cos(a)*out*out*.85;pose.position.y+=1.9*out+.12*Math.sin(t*9+i)
            pose.rotation.set(-.25,a+(f<9?0:Math.PI)+.5,0,'YXZ');size=1.06*Math.max(0,Math.min(1,(5-g)*1.2));if(f>11.2)o.off=-1
         }
         pose.scale.setScalar(Math.max(.0001,size*1.18*(o.off>=0?1:.84)));pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      });mesh.instanceMatrix.needsUpdate=true
   }
}
