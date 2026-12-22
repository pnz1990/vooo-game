import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth,wrap} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {globals,type Fields} from '../../src/render/field'
import type {Bee} from '../game/canopy'

// Three bumblebees, as broad as a cushion and just as good to land on. They
// come when the dinner bell rings, and do not mind a guest on their back.
const plum=0x4b2f3f,honey=0xf2b047,straw=0xffe2a4,cream=0xfff1d8,ink=0x2b1a28,blush=0xec8f86
const long=1.02,wide=.80,high=.60,mid=-.10
// Broad bands of fur, honey between plum, and a tail like a powder puff.
const fur=(z:number,out:T.Color)=>{
   const f=z/long
   return out.set(f>.62?cream:f>.18?honey:f>-.14?plum:f>-.46?honey:f>-.72?plum:cream)
}
function trunk(){
   const b=new Draft(),r=rng(311),c=new T.Color(),lie=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)
   loft(b,Array.from({length:23},(_,i)=>{const a=(i/22-.5)*Math.PI,k=Math.cos(a)**.86,z=Math.sin(a);return [z*long,wide*k*(1+.06*z),high*k*(1+.05*z)] as [number,number,number]}),0xffffff,{segments:34,steps:1,origin:new V(0,mid,0),rotation:lie,
      pigment:(k,_a,y)=>fur(y+.02*Math.sin(_a*9),k),mask:()=>[1,.2,.2]})
   // Blunt tufts of fur that catch the light along every edge.
   for(let i=0;i<860;i++){
      const z=r(-.985,.93),a=r(0,TAU),k=Math.sqrt(1-z*z)**.86,n=new V(Math.sin(a)*k/wide,Math.cos(a)*k/high,z*.7/long).normalize(),p=new V(Math.sin(a)*k*wide*(1+.06*z),mid+Math.cos(a)*k*high*(1+.05*z),z*long)
      const lean=n.clone().multiplyScalar(.6).add(new V(r(-.2,.2),-.18,-.85)).normalize(),side=new V().crossVectors(lean,n).normalize(),l=r(.09,.15)*(z<-.72?1.3:1),w=r(.034,.062),q=b.count
      fur(p.z+.02*Math.sin(a*9),c).lerp(new T.Color(0xfff6e4),r(0,.10))
      // Short on the back, where people land.
      const tip=p.clone().addScaledVector(lean,l*(n.y>.8?.55:1)).addScaledVector(n,.02)
      b.point(p.clone().addScaledVector(side,-w).addScaledVector(n,-.02),c,0,0,.86,.1,.2,n);b.point(p.clone().addScaledVector(side,w).addScaledVector(n,-.02),c,1,0,.86,.1,.2,n);b.point(tip,c.clone().lerp(new T.Color(0xfff3dc),.10),.5,1,1,.3,.2,n)
      b.triangle(q,q+1,q+2)
   }
   // A ruff between body and head.
   for(let i=0;i<150;i++){
      const a=r(0,TAU),d=new V(Math.sin(a),Math.cos(a),0),p=d.clone().multiplyScalar(.40).add(new V(0,mid+.02,.86)),way=d.clone().multiplyScalar(.75).add(new V(0,0,r(.1,.7))).normalize(),side=new V(-d.y,d.x,0).multiplyScalar(r(.03,.05)),q=b.count
      c.set(i%5?cream:straw)
      b.point(p.clone().sub(side),c,0,0,.8,0,0,d);b.point(p.clone().add(side),c,1,0,.8,0,0,d);b.point(p.clone().addScaledVector(way,r(.17,.27)),c,.5,1,1,0,0,d);b.triangle(q,q+1,q+2)
   }
   // The head: small, round and rather pleased.
   const h=new V(0,mid+.03,1.17)
   oval(b,h,.41,.375,.33,plum,{segments:30,steps:16,pigment:(k,a,y)=>k.set(plum).lerp(new T.Color(0x7b4b57),.35*smooth(-.1,.4,y)+.12*Math.cos(a)),mask:()=>[1,.2,.1]})
   oval(b,h.clone().add(new V(0,-.045,.11)),.285,.255,.25,cream,{segments:26,steps:12})
   for(const s of [-1,1]){
      oval(b,h.clone().add(new V(.185*s,.05,.245)),.088,.118,.07,ink,{segments:18,steps:10})
      oval(b,h.clone().add(new V(.160*s,.095,.312)),.026,.032,.014,0xffffff,{segments:9,steps:5});oval(b,h.clone().add(new V(.205*s,.020,.316)),.012,.014,.008,0xffffff,{segments:7,steps:4})
      oval(b,h.clone().add(new V(.235*s,-.085,.272)),.060,.036,.022,blush,{segments:12,steps:5})
      piping(b,[h.clone().add(new V(.09*s,.21,.262)),h.clone().add(new V(.165*s,.225,.26)),h.clone().add(new V(.23*s,.19,.232))],.013,ink,5,3)
      // Feelers, and three pairs of feet that dangle.
      sweep(b,[ring(h.clone().add(new V(.12*s,.32,.08)),.026),ring(h.clone().add(new V(.19*s,.50,.16)),.020),ring(h.clone().add(new V(.27*s,.55,.32)),.017)],new T.Color(ink),{sides:7,divisions:10})
      oval(b,h.clone().add(new V(.28*s,.55,.345)),.045,.045,.045,honey,{segments:10,steps:6})
      for(const [z,o] of [[.52,.1],[.06,.05],[-.38,0]] as const){
         sweep(b,[ring(new V(.42*s,mid-.38,z),.062),ring(new V(.56*s,mid-.56,z+.05),.052),ring(new V(.50*s,mid-.74,z+.02+o),.046)],new T.Color(ink),{sides:7,divisions:8})
         oval(b,new V(.50*s,mid-.77,z+.05+o),.060,.045,.080,0x3d2734,{segments:9,steps:5})
      }
      // Breeches full of pollen.
      oval(b,new V(.60*s,mid-.55,-.36),.15,.165,.18,0xf7c23f,{segments:14,steps:8,deform:(p,a,y)=>{const e=1+.07*Math.sin(a*5+y*30);p.x*=e;p.z*=e}})
   }
   piping(b,Array.from({length:9},(_,i)=>{const f=(i/8-.5)*2;return h.clone().add(new V(.085*f,-.155-.035*(1-f*f),.345-.02*f*f))}),.0125,ink,5,1)
   return b
}
function wings(){
   const b=new Draft(),c=new T.Color(1,1,1)
   for(const s of [-1,1])for(const [x,z,l,w,turn,late] of [[.20,.36,1.36,.40,-.10,0],[.22,.04,.98,.32,-.58,.5]] as const){
      const k=b.count,out=new V(s*Math.cos(turn),0,Math.sin(turn)),on=new V(-s*Math.sin(turn)*s,0,Math.cos(turn))
      for(let j=0;j<=10;j++)for(let i=0;i<=4;i++){
         const v=j/10,q=i/4*2-1,half=w*Math.sin(Math.PI*Math.min(1,(v*.90+.075)))**.62*(.62+.42*v)
         b.point(new V(s*x,mid+high*.90,z).addScaledVector(out,v*l).addScaledVector(on,q*half),c,q,v,s,late,0)
      }
      b.join(k,4,10)
   }
   return b
}
export class Bees{
   readonly root=new T.Group()
   private trunks:T.InstancedMesh
   private wings:T.InstancedMesh
   private pose=new T.Object3D()
   private yaw=[0,0,0]
   constructor(u:Fields,readonly actors:readonly Bee[]){
      const n=actors.length
      this.root.name='Bumblebees'
      this.trunks=new T.InstancedMesh(trunk().geometry(),celPaint(u,'rim=.30;wrap=.30;spice=.4;add=base*.10*day;'),n);this.trunks.name='Bumblebees'
      const g=wings().geometry()
      this.wings=new T.InstancedMesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:globals+/*glsl*/`
         attribute vec3 mask;varying vec2 q;varying vec3 P;
         void main(){
            // Too fast to see. What the eye keeps is a fan with a beat in it.
            float s=mask.x,a=.20+.52*sin(t*58.+mask.y*2.+float(gl_InstanceID)*1.7);
            vec3 p=position,h=vec3(s*.2,${(mid+high*.9).toFixed(3)},p.z);
            vec2 d=vec2((p.x-h.x)*s,p.y-h.y);
            p.x=h.x+s*(d.x*cos(a)-d.y*sin(a));p.y=h.y+d.x*sin(a)+d.y*cos(a);
            q=uv;P=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
         }`,fragmentShader:globals+/*glsl*/`
         varying vec2 q;varying vec3 P;
         void main(){
            float rib=max(smoothstep(.07,.02,abs(q.x-.35*(1.-q.y)+.1)),max(smoothstep(.05,.015,abs(q.x+.55*q.y)),smoothstep(.05,.015,abs(fract(q.y*3.)-.5)*.6)*step(.25,q.y)));
            float hem=smoothstep(.72,.98,max(abs(q.x),q.y));
            vec3 c=mix(vec3(.97,.90,.92),vec3(1.,.80,.74),q.y*.6);
            c=mix(c,vec3(.62,.42,.50),rib*.55);
            c=dye(c)*mix(vec3(.30,.34,.62),vec3(1.12,1.04,.96),day);
            gl_FragColor=vec4(air(c,P),mix(.40,.66,max(hem,rib*.8)));
         }`}),n)
      this.wings.name='Wings'
      this.wings.renderOrder=31
      for(const m of [this.trunks,this.wings]){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.noClip=true;this.root.add(m)}
      this.wings.userData.noShade=true
   }
   render(t:number,dt:number,guest:V,eye:V){
      const {pose,trunks,wings}=this
      let k=0
      this.actors.forEach((o,i)=>{
         if(o.come<.004||eye.distanceToSquared(o.p)>110*110)return
         // On its way it looks ahead. Then it keeps an eye on whoever is near.
         const far=o.come<.97,goal=far?Math.atan2(o.home.x-o.p.x,o.home.z-o.p.z):Math.atan2(guest.x-o.p.x,guest.z-o.p.z)+.35*Math.sin(t*.4+i*2),near=far||Math.hypot(guest.x-o.p.x,guest.z-o.p.z)>1.7
         if(near)this.yaw[i]+=clamp(wrap(goal-this.yaw[i]),-dt*2.4,dt*2.4)
         const give=clamp(o.dip*1.2,-.25,.55)
         pose.position.copy(o.p);pose.position.y+=.05*Math.sin(t*9+i)*(1-Math.abs(give))
         pose.rotation.set(mix(.05,.20,Number(far))+.05*Math.sin(t*1.3+i),this.yaw[i],.06*Math.sin(t*1.7+i*2),'YXZ')
         pose.scale.set(1+.20*give,1-.36*give,1+.16*give)
         pose.updateMatrix();trunks.setMatrixAt(k,pose.matrix);wings.setMatrixAt(k++,pose.matrix)
      })
      trunks.count=wings.count=k;trunks.instanceMatrix.needsUpdate=wings.instanceMatrix.needsUpdate=true
      this.root.visible=k>0
   }
}
