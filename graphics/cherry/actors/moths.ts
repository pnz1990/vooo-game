import * as T from 'three'
import {V,TAU,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Moth} from '../game/moths'
import {lit} from '../../src/render/glow'

// Dusk Moth: a stole of grey fur, two wings like evening clouds, and on
// each of them an eye that is not one.
const slate=new T.Color(0x5b4d78),mauve=new T.Color(0xb58bb0),bone=new T.Color(0xf4dcc8),night=new T.Color(0x332a4c)
function wing(b:Draft,lower:boolean){
   const rows=12,cols=10,k=b.count,c=new T.Color(),p=new V()
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      // Along the wing, and from its leading edge to the scalloped hem.
      const v=j/rows,u=i/cols,reach=lower?.72:1,front=lower?-.05-.25*v:.16+.42*Math.sin(v*1.75),back=lower?-.62*Math.sin(.35+v*2.3):-.34*Math.sin(.3+v*2.6)-.05
      const hem=.045*Math.cos(v*TAU*(lower?2.5:3.5))*u*smooth(0,.3,v)
      const x=v*reach*(1-.12*u*u),z=mix(front,back,u)-hem,y=.05*Math.sin(u*Math.PI)*(1-v)-.05*v*v
      const eye=Math.hypot((v-(lower?.55:.62))*1.05,(u-.48)*(front-back)*1.1),band=smooth(.03,.0,Math.abs(u-.82+.05*Math.sin(v*22)))
      c.copy(slate).lerp(mauve,smooth(.05,.75,v+.2*Math.sin(u*9))).lerp(bone,.75*smooth(.86,1,u)+.45*band).lerp(night,.7*smooth(.12,0,u))
      if(eye<.17)c.copy(eye<.055?night:eye<.1?new T.Color(0xffc46a):night)
      b.point(p.set(x,y,z),c,u,v,1,eye<.1&&eye>.05?1.4:.05+.14*band,0)
   }
   b.join(k,cols,rows)
}
interface Body{root:T.Group;wings:T.Group[];heat:{value:number};tilt:T.Group}
export class Moths{
   readonly root=new T.Group()
   private bodies:Body[]
   private dust:T.InstancedMesh
   private seeds:V[]=[]
   private pose=new T.Object3D()
   constructor(u:Fields,readonly actors:readonly Moth[]){
      this.root.name='Dusk Moths'
      const fur=new Draft(),face=new Draft(),upper=new Draft(),lower=new Draft(),r=rng(616),lie=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)
      // Soft rings of fur, dusk and cream by turns, each lapping over the next.
      loft(fur,Array.from({length:30},(_,i)=>{const f=Math.max(0,i-1)/28,y=mix(-.56,.36,f),lap=(f*7)%1,w=.175*Math.sin(Math.PI*Math.min(1,.06+f*.86))**.8*(1+.16*(1-lap)*smooth(1,.8,f));return [y-(i?0:.03),i?Math.max(.002,w):0,i?Math.max(.002,w*.94):0] as [number,number,number]}),0xffffff,{segments:22,steps:1,rotation:lie,
         pigment:(c,a,y)=>{const band=Math.floor((y+.56)/.92*7);c.copy(band%2?slate:mauve).lerp(bone,smooth(.06,.3,y)).multiplyScalar(.93+.1*Math.sin(a*11+band*2))}})
      // A ruff round its neck, and a tail like a paintbrush.
      const lock=(root:V,way:V,long:number,wide:number,hue:number)=>{const side=new V().crossVectors(way,Math.abs(way.z)>.9?new V(0,1,0):new V(0,0,1)).normalize();petal(fur,root,root.clone().addScaledVector(way,long),side.multiplyScalar(wide),hue,new V().crossVectors(way,side).normalize().multiplyScalar(wide*.3))}
      for(const [n,z,back,long,hue] of [[15,.3,-.55,.17,0xf6e2d2],[13,.36,-.15,.13,0xfff3e6],[17,.22,-1.1,.19,0xdcc0cf]] as const)for(let i=0;i<n;i++){
         const a=i*TAU/n+r(-.1,.1),d=new V(Math.sin(a),Math.cos(a),back).normalize();lock(new V(Math.sin(a)*.115,Math.cos(a)*.115,z),d,long*r(.85,1.2),.042,hue)
      }
      for(let i=0;i<16;i++){const a=i*2.4,e=i<7?.12:.42,d=new V(Math.sin(a)*e,Math.cos(a)*e,-1).normalize();lock(new V(Math.sin(a)*.012*Math.sqrt(i),Math.cos(a)*.012*Math.sqrt(i),-.5+.02*Math.sqrt(i)),d,.2-.004*i,.034,i%2?0x8f78ad:0xe6cdd2)}
      oval(fur,new V(0,.03,.43),.135,.125,.115,0xf3dfd0,{segments:20,steps:10})
      for(const s of [-1,1]){
         oval(face,new V(.078*s,.045,.515),.056,.066,.036,0x2b2140,{segments:16,steps:8});oval(face,new V(.064*s,.07,.549),.017,.021,.011,0xffffff,{segments:8,steps:4});oval(face,new V(.095*s,.025,.548),.008,.01,.006,0xd9b8ff,{segments:6,steps:3})
         oval(face,new V(.118*s,-.015,.505),.025,.016,.014,0xf2a59a,{segments:8,steps:4})
         piping(face,[new V(.05*s,.13,.46),new V(.12*s,.3,.52),new V(.22*s,.4,.66)],.011,0x6a5686,5,4)
         for(let i=0;i<9;i++)for(const e of [-1,1]){const f=.3+i*.085,p=new V(mix(.05,.22,f)*s,mix(.13,.4,f),mix(.46,.66,f**1.6)),l=.085*Math.sin(Math.PI*(.25+.75*i/9));petal(face,p,p.clone().add(new V(l*e*.75,l*.5,-.02)),new V(0,.008,.012),0xb79bc8)}
      }
      wing(upper,false);wing(lower,true)
      const shapes=[fur.geometry(),face.geometry(),upper.geometry(),lower.geometry()],plain=celPaint(u,'rim=.32;wrap=.3;spice=.5;')
      this.bodies=actors.map(a=>{
         const root=new T.Group(),tilt=new T.Group(),heat={value:0},wings:T.Group[]=[],paint=lit(u,heat,'rim=.3;wrap=.35;spice=.4;add=C*A.y*heat;')
         for(const s of [-1,1]){
            const g=new T.Group(),a1=new T.Mesh(shapes[2],paint),b1=new T.Mesh(shapes[3],paint)
            g.position.set(.09*s,.05,.08);a1.scale.set(s,1,1);b1.scale.set(s,1,1);b1.position.z=-.06;b1.position.y=-.015
            g.add(b1,a1);wings.push(g);tilt.add(g)
         }
         tilt.add(new T.Mesh(shapes[0],plain),new T.Mesh(shapes[1],plain))
         root.add(tilt);root.name='Dusk Moth · '+a.def.id
         root.traverse(o=>{o.userData.noClip=true})
         this.root.add(root)
         return {root,wings,heat,tilt}
      })
      // Moth dust: all that is left is a puff of glitter.
      const b=new Draft();petal(b,new V(0,-1,0),new V(0,1,0),new V(.5,0,0),0xffffff,new V(0,0,.25))
      this.dust=new T.InstancedMesh(b.geometry(),celPaint(u,'add=base*.6;',{},'C*=instanceColor;'),120)
      this.dust.name='Moth dust';this.dust.frustumCulled=false;this.dust.count=0;this.dust.userData.noShade=true
      for(let i=0;i<120;i++)this.dust.setColorAt(i,new T.Color([0xffd98a,0xc9a4d8,0xfff0e0][i%3]))
      for(let i=0;i<30;i++){const a=i*2.39996,e=r(-.8,1.2);this.seeds.push(new V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)).multiplyScalar(r(.4,1.1)))}
      this.root.add(this.dust)
   }
   update(t:number,eye:V){
      const {pose,dust}=this
      dust.count=0
      this.actors.forEach((e,i)=>{
         const b=this.bodies[i],age=e.hit,near=eye.distanceToSquared(e.p)<48*48
         b.root.visible=near&&age<0
         if(near&&age>=0&&age<1.2)this.seeds.forEach((s,k)=>{
            const far=1.25*(1-Math.exp(-age*3.6))
            pose.position.set(e.p.x+s.x*far+.1*Math.sin(age*6+k),e.p.y+s.y*far-.55*age*age,e.p.z+s.z*far);pose.rotation.set(age*5+k,age*4+k*2,k);pose.scale.setScalar((.03+.03*(k%3))*smooth(1.2,.5,age))
            pose.updateMatrix();if(dust.count<120)dust.setMatrixAt(dust.count++,pose.matrix)
         })
         if(!b.root.visible)return
         b.root.position.copy(e.p);b.root.rotation.y=e.yaw
         const spin=e.mood==='tossed'?e.clock*17:0,dive=e.mood==='swoop'?.5:e.mood==='stare'?-.35:.12
         b.tilt.rotation.set(dive+.06*Math.sin(t*3+i)+spin,0,e.bank)
         b.tilt.position.y=.05*Math.sin(t*8*Math.max(.4,e.beat)+i)
         const flap=e.beat<.05?-.9:Math.sin(t*mix(7,15,smooth(.6,2.2,e.beat))+i*2)*mix(.35,.95,smooth(.2,1,e.beat))+(e.beat<.6?.35:.12)
         b.wings.forEach((g,k)=>{g.rotation.z=(k?1:-1)*flap})
         b.heat.value=e.glow*(.75+.2*Math.sin(t*2.2+i))
         b.root.scale.setScalar(1.05)
      })
      dust.instanceMatrix.needsUpdate=true
   }
}
