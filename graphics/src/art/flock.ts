import * as T from 'three'
import {V} from '../math'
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
export class Perched{
   readonly mesh:T.InstancedMesh
   private state:{off:number;way:V}[]
   private pose=new T.Object3D()
   constructor(u:Fields,readonly spots:readonly {at:V;yaw:number}[],inks:readonly number[]=[0x8f9aa8,0xe9e4d8,0x767f91,0xb9a48c]){
      const d=new Draft(),o=(x:number,y:number,z:number)=>new V(x,y,z),white=new T.Color(0xffffff),pink=new T.Color(0xc96a4e),dark=new T.Color(0x3b4256),neck=new T.Color(0x5f8a86)
      // mask.y: 1 for head and neck, that move by themselves; mask.z: a wing.
      const part=(y:number,z:number,draw:()=>void)=>{const from=d.count;draw();for(let i=from;i<d.count;i++){d.mask[i*3+1]=y;d.mask[i*3+2]=z}}
      part(0,0,()=>{sweep(d,[ring(o(0,.11,-.235),.012,.05),ring(o(0,.125,-.15),.035,.055),ring(o(0,.13,-.06),.074,.072),ring(o(0,.135,.03),.088,.082),ring(o(0,.155,.095),.066,.066),ring(o(0,.18,.12),.03,.03)],white,{sides:12,divisions:16});for(const s of [-1,1])sweep(d,[ring(o(s*.035,.09,.02),.011),ring(o(s*.036,.012,.02),.009),ring(o(s*.036,.006,.065),.007)],pink,{sides:5,divisions:6})})
      part(1,0,()=>{sweep(d,[ring(o(0,.15,.075),.056),ring(o(0,.205,.10),.043),ring(o(0,.245,.115),.041)],neck,{sides:10,divisions:8});sweep(d,[ring(o(0,.235,.085),.02),ring(o(0,.255,.10),.042),ring(o(0,.262,.13),.040),ring(o(0,.255,.158),.016)],white,{sides:10,divisions:10});sweep(d,[ring(o(0,.254,.155),.012),ring(o(0,.246,.192),.003)],dark,{sides:6,divisions:4});for(const s of [-1,1])sweep(d,[ring(o(s*.030,.266,.128),.004),ring(o(s*.037,.266,.128),.010),ring(o(s*.041,.266,.128),.004)],dark,{sides:7,divisions:4})})
      for(const s of [-1,1])part(0,s,()=>{const k=d.count,c=new T.Color();for(let j=0;j<=6;j++)for(let i=0;i<=3;i++){const f=j/6,v=i/3;c.copy(white).lerp(dark,j>4||i===3&&j%2?.55:0);d.point(o(s*(.072+.018*Math.sin(f*Math.PI)),.185-.085*v+.0*f,.075-.29*f),c,f,v,.9)}d.join(k,3,6)})
      const m=material(u,'rough=.9;rim=.22;thin=.15;base*=.82+.32*texture(randomField,patchUV*.7+P.xz*.05).g;')
      m.vertexShader=m.vertexShader.replace('C=color;A=mask;','C=color;A=vec3(mask.x,0.,0.);\n#ifdef USE_INSTANCING_COLOR\nC*=instanceColor;\n#endif\n').replace('vec3 objectNormal=normal;',`vec3 objectNormal=normal;
   #ifdef USE_INSTANCING
   {float id_=float(gl_InstanceID),up_=instanceMatrix[3][3]*0.+step(1.02,length(instanceMatrix[1].xyz)),k_=t*.7+id_*2.7,peck_=(1.-up_)*smoothstep(.72,.9,sin(k_))*(.6+.4*sin(t*11.+id_)),look_=(1.-up_)*(1.-smoothstep(.5,.7,sin(k_)))*.9*sin(floor(t*1.1+id_*.37)*2.4);
   if(mask.y>.5){vec3 q_=transformed-vec3(0.,.15,.07);float c_=cos(look_),s_=sin(look_);q_.xz=mat2(c_,-s_,s_,c_)*q_.xz;c_=cos(peck_*1.7);s_=sin(peck_*1.7);q_.yz=mat2(c_,s_,-s_,c_)*q_.yz;transformed=q_+vec3(0.,.15,.07);}
   if(abs(mask.z)>.5&&up_>.5){float a_=sin(t*26.+id_*1.7)*1.05+.15,l_=(.185-transformed.y)*3.4+.02;transformed.x=mask.z*(.05+cos(a_)*l_);transformed.y=.18+sin(a_)*l_;}}
   #endif`)
      this.mesh=new T.InstancedMesh(d.geometry(),m,spots.length);this.mesh.name='Pigeons';this.mesh.frustumCulled=false;this.mesh.userData.noShade=true;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const ink=new T.Color();spots.forEach((_,i)=>this.mesh.setColorAt(i,ink.set(inks[(i*7)%inks.length])))
      this.state=spots.map(()=>({off:-1,way:new V()}))
   }
   move(t:number,dt:number,near:V){
      const {mesh,pose}=this
      this.spots.forEach((s,i)=>{
         const o=this.state[i],d=s.at.distanceTo(near)
         if(o.off<0&&d<2.4){o.off=0;o.way.set(s.at.x-near.x,0,s.at.z-near.z).normalize()}
         let size=1.0
         pose.position.copy(s.at);pose.rotation.set(0,s.yaw,0)
         if(o.off>=0){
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
