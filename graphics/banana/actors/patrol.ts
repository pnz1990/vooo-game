import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Banana,Peels} from '../game/patrol'

// The Banana Patrol, as on the sheet: a tall crescent on thin legs, with half
// an eye on whoever comes by and a peel ready in one hand.
const yellow=new T.Color(0xf0bd2c),ripe=new T.Color(0xd99422),green=new T.Color(0x93a83a),brown=new T.Color(0x5a3a22),pale=0xfff0b4
export const skin='rim=.24;wrap=.16;spice=.28;'
const front=(x:number,y:number)=>{const w=mix(.205,.17,smooth(.8,1.2,y));return new V(x-.02,y,Math.sqrt(Math.max(.001,1-(x/w)**2))*w*.96)}
export function body(){
   const b=new Draft()
   loft(b,[[.27,0,0,.18],[.275,.035,.035,.18],[.31,.055,.055,.168],[.38,.115,.11,.135],[.52,.18,.172,.055],[.72,.214,.2,-.018],[.95,.21,.196,-.036],[1.16,.178,.168,0],[1.33,.11,.105,.07],[1.42,.062,.06,.118],[1.48,.046,.045,.146],[1.59,.052,.051,.192],[1.615,.046,.045,.2],[1.618,0,0,.2]],0xffffff,{segments:30,steps:3,
      deform:(p,a,y)=>{const k=1+.045*Math.cos(5*a)*smooth(.3,.5,y)*smooth(1.45,1.2,y),x=mix(.05,0,smooth(.4,.8,y));p.x=(p.x-x)*k+x;p.z*=k},
      pigment:(c,a,y)=>{c.copy(yellow).lerp(ripe,.55*smooth(.75,.36,y)+.10*Math.cos(5*a)*Math.cos(5*a)).lerp(green,smooth(1.22,1.44,y)*.9).lerp(brown,Math.max(smooth(.345,.315,y),smooth(1.575,1.6,y)))}})
   // The seams of the peel, a little darker.
   return b
}
export function face(cross:boolean){
   const b=new Draft()
   for(const s of [-1,1]){
      const e=front(.082*s-.01,1.0)
      oval(b,e.clone().add(new V(0,0,-.012)),.052,.062,.022,0xfff8e8,{segments:14,steps:8})
      oval(b,e.clone().add(new V(-.012*s*0+.008,-.006,.006)),.024,.034,.016,0x2c1a18,{segments:12,steps:6})
      oval(b,e.clone().add(new V(.0,.008,.021)),.008,.01,.005,0xffffff,{segments:6,steps:4})
      if(cross){
         piping(b,[front(.026*s-.01,1.05).add(new V(0,0,.016)),front(.082*s-.01,1.078).add(new V(0,0,.012)),front(.14*s-.01,1.105).add(new V(0,0,.004))],.0135,0x5a3a22,6,3)
      }else{
         // A heavy lid, and a brow that asks what you want here.
         oval(b,e.clone().add(new V(0,.026,.001)),.056,.040,.026,0xe5ad2a,{segments:14,steps:7})
         piping(b,[front(.04*s-.01,1.115+.01*s).add(new V(0,0,.004)),front(.085*s-.01,1.135+.012*s).add(new V(0,0,.002)),front(.125*s-.01,1.115+.012*s)],.0085,0x5a3a22,6,3)
      }
   }
   if(cross){
      oval(b,front(-.005,.868).add(new V(0,0,-.012)),.07,.04,.022,0x4a1f1c,{segments:14,steps:7})
      oval(b,front(-.005,.884).add(new V(0,0,-.002)),.057,.014,.016,0xfff8e8,{segments:12,steps:5})
   }else piping(b,[front(-.075,.9).add(new V(0,0,.004)),front(-.02,.872).add(new V(0,0,.004)),front(.04,.876).add(new V(0,0,.004)),front(.075,.91).add(new V(0,0,.004))],.0095,0x4a2a1c,6,4)
   for(const s of [-1,1])oval(b,front(.125*s-.01,.925).add(new V(0,0,-.008)),.026,.017,.012,0xef9a4a,{segments:10,steps:5})
   return b
}
export function arm(s:number){
   const b=new Draft()
   piping(b,[new V(0,0,0),new V(.075*s,-.085,.0),new V(.115*s,-.2,.015),new V(.105*s,-.33,.05)],.024,0xf0bd2c,8,5)
   oval(b,new V(.104*s,-.365,.058),.042,.05,.038,0xf6cc48,{segments:12,steps:7})
   for(let i=0;i<3;i++)piping(b,[new V(.104*s+(i-1)*.022,-.39,.064),new V(.104*s+(i-1)*.027,-.43,.075)],.0125,0xf6cc48,6,2)
   piping(b,[new V(.075*s,-.35,.078),new V(.055*s,-.385,.095)],.012,0xf6cc48,6,2)
   return b
}
export function leg(){
   const b=new Draft()
   piping(b,[new V(0,.02,0),new V(0,-.14,.012),new V(0,-.3,0)],.029,0xe2aa28,8,4)
   loft(b,[[-.36,.05,.075,0,.03],[-.352,.062,.095,0,.03],[-.325,.055,.085,0,.027],[-.295,.034,.036,0,.004],[-.28,.028,.028]],0xc9861f,{segments:16,steps:2})
   return b
}
// What is thrown, and what is left: a stalk with four flaps that hang down.
export function peelShape(){
   const b=new Draft(),q=new V()
   loft(b,[[.27,.045,.045],[.31,.034,.034,.01],[.37,.026,.026,.022],[.385,.024,.024,.024],[.387,0,0,.024]],0x8f9a34,{segments:10,steps:2,pigment:(c,_a,y)=>{if(y>.355)c.copy(brown)}})
   for(let i=0;i<4;i++){
      const a=i*TAU/4+.5,l=i%2?.46:.4,sx=Math.sin(a),sz=Math.cos(a),k=b.count
      for(let j=0;j<=8;j++)for(let s=-2;s<=2;s++){
         const f=j/8,w=.088*Math.sin(Math.PI*clamp(.18+f*.82))**.8*s/2,r=.03+l*f,y=.285*(1-f)**1.5+.012+.045*Math.sin(f*Math.PI)*Math.abs(s)*.4*-1+.05*smooth(.8,1,f)
         q.set(sx*r+sz*w,Math.max(.008,y),sz*r-sx*w)
         b.point(q,s===0?ripe:yellow,s,f,.96)
      }
      b.join(k,4,8)
   }
   return b.geometry()
}
// For the hours when nobody is on duty: a cap with a tassel, in stripes.
const nightcap={x:.05,y:1.32,z:0}
export function capShape(){
   const b=new Draft(),red=new T.Color(0xc8503a),white=new T.Color(0xf3e6c8)
   loft(b,[[-.02,.135,.135],[.02,.15,.15],[.05,.14,.14],[.12,.115,.115,.01,-.01],[.20,.085,.085,.05,-.02],[.26,.055,.055,.115,-.03],[.27,.032,.032,.175,-.03],[.24,.018,.018,.215,-.03],[.235,0,0,.22,-.03]],0xc8503a,{segments:18,steps:4,pigment:(c,_a,y)=>c.copy(y<.052||Math.floor(y*17)%2?white:red)})
   oval(b,new V(.235,.205,-.03),.045,.045,.045,0xf3e6c8,{segments:12,steps:8})
   return b.geometry()
}
// Eyes shut, and a small round mouth that goes in and out with the breath.
export function napFace(){
   const b=new Draft()
   for(const s of [-1,1])piping(b,[-1,-.5,0,.5,1].map(f=>front(.082*s-.01+f*.05,1.0-.030*(1-f*f)).add(new V(0,0,.010))),.0105,0x3a2412,6,2)
   for(const s of [-1,1])oval(b,front(.150*s-.01,.93),.032,.022,.010,0xe8893c,{segments:10,steps:5})
   oval(b,front(-.01,.885).add(new V(0,0,.004)),.026,.028,.016,0x4a2716,{segments:10,steps:6})
   return b
}
interface Body{root:T.Group;torso:T.Group;arms:T.Group[];legs:T.Group[];calm:T.Mesh;cross:T.Mesh;hand:T.Mesh;cap:T.Mesh;asleep:T.Mesh}
export class Patrol{
   readonly root=new T.Group()
   private bodies:Body[]
   private peels:T.InstancedMesh
   private pose=new T.Object3D()
   constructor(u:Fields,readonly actors:readonly Banana[],readonly loose:Peels){
      this.root.name='Banana Patrol'
      const paint=celPaint(u,skin),plain=celPaint(u,'rim=.14;wrap=.2;spice=.2;'),peel=celPaint(u,'rim=.2;wrap=.3;spice=.3;add=base*.06*day;')
      peel.side=T.DoubleSide
      const parts={body:body().geometry(),calm:face(false).geometry(),cross:face(true).geometry(),left:arm(-1).geometry(),right:arm(1).geometry(),leg:leg().geometry(),peel:peelShape(),cap:capShape(),nap:napFace().geometry()}
      const mesh=(g:T.BufferGeometry,m:T.Material,name:string)=>{const o=new T.Mesh(g,m);o.name=name;return o}
      this.bodies=actors.map(a=>{
         const root=new T.Group(),torso=new T.Group(),calm=mesh(parts.calm,plain,'Banana face'),cross=mesh(parts.cross,plain,'Banana scowl'),hand=mesh(parts.peel,peel,'Peel in hand')
         torso.add(mesh(parts.body,paint,'Banana'),calm,cross)
         const arms=[-1,1].map(s=>{const g=new T.Group();g.position.set(.185*s-.02,.84,.02);g.add(mesh(s<0?parts.left:parts.right,paint,'Banana arm'));torso.add(g);return g})
         const legs=[-1,1].map(s=>{const g=new T.Group();g.position.set(.075*s+.04,.36,0);g.add(mesh(parts.leg,paint,'Banana leg'));root.add(g);return g})
         hand.position.set(.105,-.4,.09);hand.rotation.set(Math.PI*.96,0,.15);hand.scale.setScalar(.8);arms[1].add(hand)
         const cap=mesh(parts.cap,plain,'Nightcap');cap.position.set(nightcap.x,nightcap.y,nightcap.z);cap.visible=false;const asleep=mesh(parts.nap,plain,'Banana asleep');torso.add(cap,asleep)
         root.add(torso);root.name='Banana Patrol · '+a.def.id
         this.root.add(root)
         return {root,torso,arms,legs,calm,cross,hand,cap,asleep}
      })
      this.peels=new T.InstancedMesh(parts.peel,peel,loose.list.length)
      this.peels.name='Peels';this.peels.frustumCulled=false;this.peels.count=0;this.peels.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.root.add(this.peels)
   }
   update(t:number,eye:V,seen:(at:V)=>boolean){
      this.actors.forEach((e,i)=>{
         const {root,torso,arms,legs,calm,cross,hand,cap,asleep}=this.bodies[i],age=e.hit,gone=age>=0
         root.visible=eye.distanceToSquared(e.p)<62*62&&seen(e.p)&&e.out&&(!gone||age<.34)
         if(!root.visible)return
         const angry=e.mood!=='walk'||gone,flat=gone?smooth(0,.1,age):0,spin=e.mood==='tossed'?e.clock*13:0,cock=e.cock
         root.position.copy(e.p);root.position.y+=e.lift
         root.rotation.set(0,e.yaw,0);root.scale.setScalar(gone?1-smooth(.18,.34,age):1)
         const step=e.walked*5.6,walk=e.mood==='walk'||e.mood==='rest'?1:0,bob=walk*Math.abs(Math.sin(step))*.03
         torso.position.set(0,bob-.012,0)
         torso.rotation.set(-spin+.05*Math.sin(t*2.1+i)-.26*cock,-.35*Math.max(0,cock)+.3*Math.max(0,-cock),.07*Math.sin(step)*walk+.03*Math.sin(t*1.3+i*2))
         torso.scale.set(1+.8*flat,1-.92*flat,1+.8*flat)
         calm.visible=!angry;cross.visible=angry
         // Off duty: it sits down where it is, and its head sinks.
         const nap=smooth(0,1,e.dozed),breath=Math.sin(t*1.5+i*1.7)
         cap.visible=nap>.4&&!gone;asleep.visible=nap>.5;calm.visible=!angry&&nap<=.5;cap.scale.setScalar(smooth(.4,.8,e.dozed));cap.rotation.z=-.10+.05*breath
         if(nap){torso.position.y-=.285*nap;torso.position.z-=.05*nap;torso.rotation.x+=(.20+.05*breath)*nap;torso.rotation.z+=.10*nap;torso.scale.y*=1+.02*breath*nap}
         legs.forEach((l,k)=>{const s=k?1:-1;l.rotation.x=(spin?s*.7:Math.sin(step)*s*.62*walk)*(1-nap)-1.46*nap;l.rotation.z=.16*s*nap;l.position.y=.36-.30*nap;l.visible=!flat})
         arms[0].rotation.set(-.55*Math.sin(step)*walk*-1*(1-nap)-.35*nap,0,angry?-.5+.12*Math.sin(t*9):-.05)
         // Back over the shoulder, and then forward with everything it has.
         const back=Math.max(0,cock),through=Math.max(0,-cock)
         arms[1].rotation.set(walk*.35*Math.sin(step)*(1-nap)-.35*nap-1.0*Number(angry)*(1-back)-2.9*back-1.5*through,0,.05+.55*back)
         hand.visible=e.armed>.05&&!gone&&nap<.5;hand.scale.setScalar(.8*e.armed)
      })
      const {pose,peels}=this
      peels.count=0
      for(const o of this.loose.list){
         if(!o.on||eye.distanceToSquared(o.p)>46*46||!seen(o.p))continue
         const lies=o.lying>=0
         pose.position.copy(o.p)
         if(lies){pose.position.y+=.004;pose.rotation.set(0,o.p.x*3,0);const s=1.15*smooth(8,7.4,o.lying)*(o.lying<.3?smooth(0,.12,o.lying)*.25+.75:1);pose.scale.set(s,s*(.72+.28*smooth(.25,0,o.lying)),s)}
         else{pose.rotation.set(o.spin,o.spin*.3,0);pose.scale.setScalar(.95)}
         pose.updateMatrix();peels.setMatrixAt(peels.count++,pose.matrix)
      }
      peels.instanceMatrix.needsUpdate=true
   }
}
void petal;void pale
