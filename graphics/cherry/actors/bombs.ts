import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {blast,type Bomb} from '../game/bombs'
import {lit} from '../../src/render/glow'

const R=.4
// A cherry that has had enough. Its face is on the +z side.
export function cherry(u:Fields,fuse:{value:number}){
   const fruit=new T.Group(),b=new Draft(),face=new Draft(),green=new Draft(),spark=new Draft()
   const skin=new T.Color(0xc42a44),deep=new T.Color(0x7d1430),pale=new T.Color(0xf0707a)
   loft(b,[[-.98,0,0],[-.93,.3,.3],[-.7,.7,.7],[-.3,.96,.96],[.12,1,1],[.52,.86,.86],[.78,.58,.58],[.86,.34,.34],[.8,.12,.12],[.76,0,0]],0xffffff,{segments:36,steps:3,
      deform:p=>{p.multiplyScalar(R)},
      pigment:(c,a,y)=>{c.copy(deep).lerp(skin,smooth(-.8,.1,y)).lerp(pale,.55*smooth(.35,.75,y)*(.6+.4*Math.cos(a-.7)))}})
   const on=(x:number,y:number,out=1.0)=>{const z=Math.sqrt(Math.max(.02,1-x*x-y*y*.94));return new V(x,y,z*out).multiplyScalar(R)}
   for(const s of [-1,1]){
      oval(face,on(.33*s,.16,.95),.088,.108,.05,0xfff6e6,{segments:16,steps:8})
      oval(face,on(.29*s,.13,1.05),.046,.06,.03,0x2c1220,{segments:12,steps:6})
      oval(face,on(.27*s,.19,1.12),.016,.018,.01,0xffffff,{segments:8,steps:4})
      piping(face,[on(.12*s,.27,1.12),on(.3*s,.4,1.1),on(.5*s,.45,1.09)],.026,0x4a1226,6,4)
      oval(face,on(.55*s,-.1,1.03),.06,.035,.02,0xf5909a,{segments:10,steps:4})
   }
   piping(face,[on(-.17,-.24,1.06),on(-.07,-.17,1.09),on(.07,-.17,1.09),on(.17,-.24,1.06)],.02,0x4a1226,6,4)
   piping(green,[new V(0,.3,0),new V(.02,.48,-.01),new V(.08,.63,-.05),new V(.17,.72,-.1)],.024,0x7d8a3f,7,5)
   petal(green,new V(.05,.56,-.03),new V(-.24,.66,-.02),new V(0,.03,.09),0x9db252,new V(0,.05,0))
   petal(green,new V(.06,.58,-.04),new V(.2,.56,.16),new V(.07,.02,-.04),0x86a04a,new V(0,.05,0))
   for(let i=0;i<8;i++){const a=i*TAU/8,l=i%2?.06:.12;petal(spark,new V(.17,.73,-.1),new V(.17+Math.sin(a)*l,.73+Math.cos(a)*l,-.1),new V(Math.cos(a)*.02,-Math.sin(a)*.02,.012),0xffd98a)}
   oval(spark,new V(.17,.73,-.1),.036,.036,.036,0xfff1c0,{segments:10,steps:5})
   const body=b.mesh(celPaint(u,'rim=.3;wrap=.1;spice=.35;'),'Cherry')
   const flame=spark.mesh(lit(u,fuse,'add=C*heat*1.5;diffuseOnly=.5;'),'Fuse')
   fruit.add(body,face.mesh(celPaint(u,'spice=.2;wrap=.2;'),'Cherry face'),green.mesh(celPaint(u,'rim=.17;'),'Cherry stalk'),flame)
   return {fruit,flame}
}
function boot(u:Fields){
   const b=new Draft()
   loft(b,[[0,.02,.03,0,.02],[.01,.07,.095,0,.02],[.045,.078,.1,0,.02],[.09,.055,.06],[.13,.03,.03]],0x5c2a2c,{segments:14})
   return b.mesh(celPaint(u),'Cherry boot')
}
interface Body{root:T.Group;fruit:T.Group;boots:T.Mesh[];fuse:{value:number};flame:T.Mesh}
export class Bombs{
   readonly root=new T.Group()
   private bodies:Body[]
   private rings:T.InstancedMesh
   private bits:T.InstancedMesh
   private smoke:T.InstancedMesh
   private pose=new T.Object3D()
   private seeds:V[]=[]
   private size=new V()
   constructor(u:Fields,readonly actors:readonly Bomb[]){
      this.root.name='Cherry Bombs'
      const foot=boot(u)
      this.bodies=actors.map(a=>{
         const root=new T.Group(),fuse={value:0},{fruit,flame}=cherry(u,fuse),boots=[foot.clone(),foot.clone()]
         root.add(fruit,...boots);root.name='Cherry Bomb · '+a.def.id
         this.root.add(root)
         return {root,fruit,boots,fuse,flame}
      })
      // What a burst leaves: a ring on the grass, juice and petals, and a
      // heap of round rosy smoke.
      const r=rng(990),flat=new Draft(),c=new T.Color(0xfff0dd),k=flat.count
      for(let j=0;j<=1;j++)for(let i=0;i<=48;i++){const a=i*TAU/48;flat.point(new V(Math.sin(a)*(j?1:.8),0,Math.cos(a)*(j?1:.8)),c,j,i/48)}
      flat.join(k,48,1)
      const drop=new Draft(),ball=new Draft()
      petal(drop,new V(0,-1,0),new V(0,1,0),new V(.55,0,0),0xffffff,new V(0,0,.3))
      oval(ball,new V(),1,.86,1,0xffffff,{segments:14,steps:8,from:12})
      this.rings=new T.InstancedMesh(flat.geometry(),celPaint(u,'base*=vec3(1.,.80,.74);add=C*vec3(.34,.24,.20);diffuseOnly=1.;'),6)
      this.bits=new T.InstancedMesh(drop.geometry(),celPaint(u,'add=base*.35;rim=.1;',{},'C*=instanceColor;'),150)
      this.smoke=new T.InstancedMesh(ball.geometry(),celPaint(u,'float over=smoothstep(-.8,.7,n.y);base*=mix(dye(vec3(.66,.42,.50)),dye(vec3(.925,.765,.735)),over)*(.9+.2*brush(P.xz*.4+P.y*.3).r);wrap=.5;rim=.16;add=base*.05*day;'),54)
      for(let i=0;i<25;i++){const a=i*2.39996,e=r(.15,1.2);this.seeds.push(new V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)).multiplyScalar(r(.7,1.25)))}
      const tints=[0xc42a44,0xffb7bd,0xffe3dc,0xf0707a,0x9db252]
      for(let i=0;i<150;i++)this.bits.setColorAt(i,new T.Color(tints[i%5]))
      for(const [m,name] of [[this.rings,'Burst ring'],[this.bits,'Burst petals'],[this.smoke,'Burst smoke']] as const){m.name=name;m.count=0;m.frustumCulled=false;m.userData.noShade=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(m)}
   }
   private stamp(m:T.InstancedMesh,size:number|V){
      if(m.count>=m.instanceMatrix.count)return
      if(typeof size==='number')this.pose.scale.setScalar(size);else this.pose.scale.copy(size)
      this.pose.updateMatrix();m.setMatrixAt(m.count++,this.pose.matrix)
   }
   update(t:number,eye:V,seen:(at:V)=>boolean){
      const {pose}=this
      for(const m of [this.rings,this.bits,this.smoke])m.count=0
      this.actors.forEach((e,i)=>{
         const b=this.bodies[i],age=e.hit,gone=age>=0,near=eye.distanceToSquared(e.p)<64*64&&seen(e.p)
         b.root.visible=near&&(!gone||!e.boom&&age<.42)
         if(near&&gone&&e.boom&&age<1.1)this.burst(e.p,age)
         if(!b.root.visible)return
         const angry=e.mood==='spot'||e.mood==='hop'||e.mood==='rest',flat=gone?smooth(0,.09,age):0,doze=e.mood==='doze'
         b.root.position.copy(e.p)
         b.root.rotation.set(0,e.yaw,0)
         const q=e.squash+(doze?.025*Math.sin(t*2.4+i):0),spin=e.mood==='tossed'?e.clock*15:0
         b.fruit.position.y=e.lift+R*.98*(1-q)*(1-.72*flat)+.05
         b.fruit.scale.set(1+.6*q+.35*flat,(1-q)*(1-.7*flat),1+.6*q+.35*flat)
         b.fruit.rotation.set(-spin+(doze?.14+.05*Math.sin(t*1.2+i):e.mood==='hop'?-.16*Math.cos(Math.PI*clamp(e.clock/.46)):0),0,doze?.09*Math.sin(t*.9+i*2):angry?.05*Math.sin(t*19):0)
         b.fuse.value=angry||spin?1+.6*Math.sin(t*31+i):0
         b.flame.visible=angry||!!spin
         b.flame.scale.setScalar(1)
         b.boots.forEach((f,k)=>{const s=k?1:-1;f.position.set(.15*s,e.lift*.82+(e.lift>.02?.03:0),.03);f.rotation.set(e.lift>.02?.5:0,s*.2,0);f.visible=!spin})
         b.root.scale.setScalar(gone?1-smooth(.2,.42,age):1)
      })
      for(const m of [this.rings,this.bits,this.smoke])m.instanceMatrix.needsUpdate=true
      pose.scale.setScalar(1)
   }
   // One frame of a burst that is `age` seconds old. Call it after `update`.
   // A `heavy` one only sends dust along the floor, and hides nobody.
   burst(at:V,age:number,wide=blast,heavy=false,size=this.size){
      const {pose}=this,{x,y,z}=at
      if(age<.42){pose.position.set(x,y+.06,z);pose.rotation.set(0,0,0);const w=wide*smooth(-.1,.34,age);this.stamp(this.rings,size.set(w,1,w))}
      this.seeds.forEach((s,i)=>{
         const v=6.2*s.y+1.5,far=1.9*(1-Math.exp(-age*4.2))
         pose.position.set(x+s.x*far,Math.max(y+.04,y+.45+v*age-9.5*age*age),z+s.z*far)
         pose.rotation.set(age*9+i,age*7+i*2,i)
         this.stamp(this.bits,(.055+.05*(i%3))*smooth(1.1,.6,age))
      })
      if(heavy){
         for(let i=0;i<14;i++){
            const a=i*TAU/14+.3*Math.sin(i*5),f=clamp(age/.8),out=mix(.9,wide*1.35,1-(1-f)**2.4)+.12*(i%3),r=mix(.10,.27+.06*(i%2),smooth(0,.3,f))*(1-smooth(.4,1,f))
            pose.position.set(x+Math.sin(a)*out,y+.10+.12*f,z+Math.cos(a)*out);pose.rotation.set(0,i,0)
            if(r>.01)this.stamp(this.smoke,size.set(r*1.25,r*.72,r*1.25))
         }
         return
      }
      for(let i=0;i<9;i++){
         const s=this.seeds[i*2],f=clamp(age/.75),r=mix(.16,.56,smooth(0,.35,f))*(1-smooth(.45,1,f))
         pose.position.set(x+s.x*(.35+.7*f),y+.45+Math.abs(s.y)*.55+f*.7,z+s.z*(.35+.7*f));pose.rotation.set(0,i,0)
         if(r>.01)this.stamp(this.smoke,r)
      }
   }
}
