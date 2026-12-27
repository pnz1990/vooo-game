import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {stick} from '../../src/environment/floss'
import {V,TAU,clamp,damp,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {tumble} from '../../src/motion/arms'
import {airtime,type Hopper} from '../game/hopper'

// A lollipop on its stick: a round flat head wound up out of two colours, eyes with rings under them, because it has been
// awake for so long, and a bow.
const R=.40,neck=.60
function kit(u:Fields,[a,b]:readonly [number,number]){
   const head=new Draft(),face=new Draft(),leg=new Draft(),one=new T.Color(a),two=new T.Color(b)
   oval(head,new V(0,neck+R*.86,0),R,R,.185,0xffffff,{segments:44,steps:30,pigment:(c,x,y)=>{void x;void y;c.set(0xffffff)}})
   for(let i=0;i<head.count;i++){const x=head.p[3*i],y=head.p[3*i+1]-neck-R*.86,r=Math.hypot(x,y)/R,g=Math.atan2(y,x)/TAU*3+r*1.35,k=((g%1)+1)%1,s=smooth(.0,.06,k)*smooth(.56,.50,k);head.c[3*i]=one.r+(two.r-one.r)*s;head.c[3*i+1]=one.g+(two.g-one.g)*s;head.c[3*i+2]=one.b+(two.b-one.b)*s}
   for(const e of [-1,1]){
      oval(face,new V(e*.128,neck+R*.98,.170),.098,.108,.042,0xfff8ee,{segments:28,steps:16})
      oval(face,new V(e*.112,neck+R*.93,.208),.038,.050,.018,0x3a1c3e,{segments:24,steps:12})
      oval(face,new V(e*.101,neck+R*.98,.224),.012,.014,.007,0xffffff,{segments:12,steps:8})
      // It would so like to close them.
      sweep(face,[ring(new V(e*.030,neck+R*1.16,.196),.020),ring(new V(e*.128,neck+R*1.21,.198),.026),ring(new V(e*.224,neck+R*1.13,.160),.018)],one.clone().multiplyScalar(.62),{sides:8,divisions:9})
      sweep(face,[ring(new V(e*.060,neck+R*.70,.186),.009),ring(new V(e*.130,neck+R*.665,.186),.012),ring(new V(e*.198,neck+R*.73,.166),.008)],one.clone().multiplyScalar(.70),{sides:7,divisions:8})
   }
   sweep(face,Array.from({length:7},(_,i)=>{const f=i/6*2-1;return ring(new V(f*.07,neck+R*.52+.018*Math.sin(f*7),.176),.011)}),new T.Color(0x3a1c3e),{sides:7,divisions:14})
   stick(leg,[new V(0,-.02,0),new V(0,.2,0),new V(0,neck,0)],[.040,.042,.040],0xfff4e4,14)
   const bow=new Draft();for(const s of [-1,1])oval(bow,new V(s*.105,neck+.03,.05),.095,.062,.032,a,{segments:18,steps:10,rotation:new T.Quaternion().setFromAxisAngle(new V(0,0,1),s*.36)});oval(bow,new V(0,neck+.03,.07),.036,.036,.030,b,{segments:16,steps:10})
   const sweet=celPaint(u,'vec4 g_=texture(randomField,P.xy*1.9+P.z);base*=.86+.26*g_.r;rim=.34;wrap=.24;'),plain=celPaint(u)
   return [head.mesh(sweet,'Hopper'),face.mesh(plain,'Tired face'),leg.mesh(plain,'Stick'),bow.mesh(plain,'Bow')]
}
export class Hoppers{
   readonly root=new T.Group()
   private readonly bodies:{root:T.Group;tip:T.Group;squash:number}[]
   private last=0
   constructor(u:Fields,readonly actors:readonly Hopper[]){
      this.root.name='Hoppers'
      const kits=([[0xe2527c,0xffe9ea],[0x4fa99c,0xf4fae4],[0x8a63c8,0xf3e4ff]] as const).map(c=>kit(u,c))
      this.bodies=actors.map((o,i)=>{const root=new T.Group(),tip=new T.Group();tip.add(...kits[i%3].map(m=>m.clone()));root.add(tip);root.name='Hopper · '+o.def.id;this.root.add(root);return {root,tip,squash:0}})
   }
   render(t:number,eye:V){
      const dt=clamp(t-this.last,0,.1);this.last=t
      this.bodies.forEach((b,i)=>{
         const a=this.actors[i],{p}=a
         if(!(b.root.visible=a.hit<1.1&&p.distanceToSquared(eye)<74*74))return
         b.root.position.set(p.x,p.y+a.lift,p.z);b.root.rotation.set(0,a.yaw,0);b.root.scale.setScalar(1.16)
         const f=clamp(a.clock/airtime),air=a.clock>=0&&a.clock<airtime,crouch=a.clock<0?smooth(-.24,-.03,a.clock)+smooth(-.30,-.46,a.clock)*.6:0
         b.squash=damp(b.squash,crouch,20,dt)
         b.tip.scale.set(1+.18*b.squash,1-.26*b.squash,1+.18*b.squash);b.tip.rotation.set(air?.34*Math.cos(f*Math.PI)*(a.chasing?1.2:.8):0,0,.05*Math.sin(t*2.3+i));b.tip.position.y=0
         if(a.hit>=0){
            if(a.batted)tumble(b.root,a as never)
            // Into the ground with it, up to its bow, and there it quivers until it is gone.
            else{const g=clamp(a.hit*7);b.root.position.y=p.y-neck*1.02*g-1.1*smooth(.62,1.1,a.hit);b.tip.rotation.z=.20*Math.sin(a.hit*46)*Math.exp(-a.hit*5);b.tip.scale.setScalar(1)}
         }
      })
   }
}
