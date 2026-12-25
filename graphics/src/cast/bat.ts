import * as T from 'three'
import {loft,oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,damp,mix,noise,smooth} from '../math'
import type {Fields} from '../render/field'
import {Eye} from './gaze'
import {celPaint} from './paint'

// A fruit bat: as round as what he eats, with ears that hear a grape fall, and
// wings that fold at the wrist. He hangs by his feet, or he flies.
export interface BatLook{fur:number;chest:number;skin:number;wing:number;scarf?:number;goggles?:number}
export interface BatPose{t:number;
   /** 0 on the wing, 1 hanging by the feet with folded wings. */
   hang:number
   /** How fast he beats his wings, and how far; 0 is a glide. */
   beat?:number;bank?:number;pitch?:number
   look?:V;talk?:number;glad?:number}
const span=.92,wrist=.40
export class Bat{
   readonly root=new T.Group()
   private readonly body=new T.Group()
   private readonly head=new T.Group()
   private readonly wings:{arm:T.Group;hand:T.Group}[]=[]
   private readonly eyes:Eye[]=[]
   private readonly mouth:T.Mesh
   private readonly tails:T.Group[]=[]
   private readonly ears:T.Object3D[]=[]
   private was=0;private phase=0;private turn=0;private nod=0;private lids=1
   constructor(u:Fields,o:BatLook){
      const fur=celPaint(u,`float a_=texture(randomField,vec2(patchUV.x*5.,patchUV.y*1.1)).g,b_=texture(randomField,vec2(patchUV.x*17.,patchUV.y*2.6)).r;
         base*=.70+.36*a_+.30*b_;wrap=.32;rim=.55;`),skin=celPaint(u,'base*=.9+.16*texture(randomField,P.xy*3.).g;wrap=.25;rim=.3;')
      const hide=celPaint(u,`float v_=smoothstep(.030,.0,abs(fract(patchUV.x*3.+.02)-.5)*.33);float g_=texture(randomField,patchUV*vec2(2.1,1.3)).g;
         base*=.80+.34*g_;base=mix(base,base*.72,v_*.5);float back_=sat(-dot(normalize(cameraPosition-P),keyLight));add=base*back_*.55*day;wrap=.4;rim=.22;`);hide.side=T.DoubleSide
      const b=new Draft(),h=new Draft(),d=new Draft(),chest=new T.Color(o.chest),coat=new T.Color(o.fur)
      const front=(a:number)=>Math.cos(a)
      loft(b,[[-.30,0,0],[-.275,.085,.08],[-.20,.165,.155],[-.08,.215,.20],[.06,.205,.19],[.17,.165,.155],[.25,.12,.115],[.28,.0,.0]],o.fur,{segments:40,steps:5,
         deform:(p,a,y)=>{const f=1+.035*(noise(a*4+9,y*14)-.5)+.02*Math.sin(a*9+y*40);p.x*=f;p.z*=f},
         pigment:(c,a,y)=>{c.copy(coat).multiplyScalar(.80+.30*smooth(-.3,.25,y)).lerp(chest,smooth(.45,.85,front(a)+.25*noise(a*5,y*12)-.12)*smooth(-.29,-.16,y)*smooth(.30,.12,y))}})
      // The head: broad, with a short muzzle.
      loft(h,[[-.17,0,0],[-.14,.10,.10],[-.06,.185,.175],[.03,.205,.185],[.11,.17,.155],[.165,.09,.085],[.185,0,0]],o.fur,{segments:40,steps:5,
         deform:(p,a,y)=>{const f=1+.03*(noise(a*4,y*16)-.5);p.x*=f;p.z*=f;const m=smooth(.72,1,Math.cos(a))*Math.exp(-((y+.045)**2)/.0042);p.z+=.085*m},
         pigment:(c,a,y)=>{c.copy(coat).multiplyScalar(.92+.16*smooth(-.1,.15,y)).lerp(chest,smooth(.70,.93,Math.cos(a))*Math.exp(-((y+.05)**2)/.006))}})
      oval(d,new V(0,-.018,.268),.036,.026,.024,0x3a2430,{segments:18,steps:12})
      for(const e of [-1,1]){oval(d,new V(e*.115,-.055,.185),.030,.020,.014,0xe08a86,{segments:14,steps:8});sweep(d,[ring(new V(e*.040,-.088,.244),.012),ring(new V(e*.042,-.118,.246),.002)],new T.Color(0xfffaf0),{sides:7,divisions:4})}
      this.head.add(h.mesh(fur,'Head'))
      // Ears like two shells.
      for(const e of [-1,1]){
         const g=new Draft(),n=12,m=8,first=g.count,p=new V(),c=new T.Color()
         for(const side of [0,1]){const at=g.count;for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){const v=j/n,s=i/m*2-1,w=.118*Math.pow(Math.sin(Math.PI*Math.min(.999,.13+.87*v)),.72)*(1-.18*v);p.set(s*w,v*.31,.045*(s*s)*(1-v*.4)-.030*v*v-(side?.012:0));c.set(o.fur);if(!side)c.lerp(new T.Color(o.skin),smooth(.92,.55,Math.abs(s))*smooth(0,.12,v)*.9);g.point(p,c,s,v,mix(.62,1,v),0,.5)}g.join(at,m,n,!!side)}
         void first
         const ear=g.mesh(skin,'Ear');ear.position.set(e*.105,.105,-.015);ear.rotation.set(-.12,e*.30,-e*.42);this.ears.push(ear);this.head.add(ear)
      }
      const lid=celPaint(u,'wrap=.3;rim=.4;')
      for(const e of [-1,1]){const eye=new Eye(u,{size:.066,iris:[0x8a4a1c,0xf6b04a],wide:.86,lid,lids:[-1.05,.62],ink:c=>c.set(o.fur).multiplyScalar(.86)});eye.root.position.set(e*.086,.035,.142);eye.root.rotation.y=e*.26;this.eyes.push(eye);this.head.add(eye.root)}
      if(o.goggles!==undefined){
         // Pushed up on the forehead, for whenever it gets fast.
         const strap=Array.from({length:33},(_,i)=>{const a=i/32*TAU;return ring(new V(Math.sin(a)*.190,.098+.012*Math.cos(a),Math.cos(a)*.176),.013)});sweep(d,strap,new T.Color(0x4a2f2a),{sides:6,divisions:48})
         for(const e of [-1,1]){const at=new V(e*.070,.118,.168),q=new T.Quaternion().setFromEuler(new T.Euler(-.45,e*.35,0));sweep(d,Array.from({length:25},(_,i)=>{const a=i/24*TAU;return ring(new V(Math.cos(a)*.054,Math.sin(a)*.050,0).applyQuaternion(q).add(at),.014)}),new T.Color(o.goggles),{sides:8,divisions:36});oval(d,at.clone().add(new V(0,0,.004).applyQuaternion(q)),.046,.042,.016,0x9fd8e0,{segments:18,steps:8,rotation:q})}
      }
      this.head.add(d.mesh(skin,'Nose, cheeks and goggles'))
      const mouth=new Draft();oval(mouth,new V(),.036,.024,.012,0x6e2434,{segments:16,steps:10});this.mouth=mouth.mesh(skin,'Mouth');this.mouth.position.set(0,-.094,.232);this.head.add(this.mouth)
      this.head.position.set(0,.36,.02);this.body.add(this.head)
      // Feet that hold on to anything.
      for(const e of [-1,1]){sweep(b,[ring(new V(e*.07,-.26,.01),.026),ring(new V(e*.075,-.33,.02),.020),ring(new V(e*.075,-.365,.045),.016)],new T.Color(o.skin).multiplyScalar(.7),{sides:8,divisions:6});for(const k of [-1,0,1])sweep(b,[ring(new V(e*.075+k*.018,-.36,.04),.011),ring(new V(e*.075+k*.024,-.39,.062),.009),ring(new V(e*.075+k*.024,-.378,.090),.003)],new T.Color(0x3a2a30),{sides:6,divisions:6})}
      this.body.add(b.mesh(fur,'Body'))
      if(o.scarf!==undefined){
         const s=new Draft(),ink=new T.Color(o.scarf),cloth=celPaint(u,'base*=.84+.28*texture(randomField,patchUV*3.).g;wrap=.3;rim=.3;');cloth.side=T.DoubleSide
         sweep(s,Array.from({length:29},(_,i)=>{const a=i/28*TAU;return ring(new V(Math.sin(a)*.150,.205+.018*Math.cos(a*2),Math.cos(a)*.145),.042)}),ink,{sides:9,divisions:44});this.body.add(s.mesh(cloth,'Scarf'))
         for(const e of [0,1]){const g=new T.Group(),t=new Draft(),first=t.count,n=9;for(let j=0;j<=n;j++)for(let i=0;i<=2;i++){const v=j/n;t.point(new V((i-1)*(.052+.016*v),-.012*Math.sin(v*7),-v*(.42-.08*e)),ink.clone().multiplyScalar(j>=n-1?1.5:1),i/2,v,1,0,0)}t.join(first,2,n,true);g.add(t.mesh(cloth,'End of the scarf'));g.position.set(e?.05:-.03,.21,-.13);g.rotation.y=e?-.3:.2;this.tails.push(g);this.body.add(g)}
      }
      // Each wing: an arm, and a hand that folds at the wrist.
      for(const e of [-1,1]){
         const arm=new T.Group(),hand=new T.Group(),ink=new T.Color(o.wing),bone=new T.Color(o.fur).multiplyScalar(.75)
         const lead=(s:number)=>.10*Math.sin(Math.min(1,s/wrist)*Math.PI*.5)-.16*smooth(wrist,span,s)*(s-wrist)/(span-wrist),chord=(s:number)=>{const f=s/span,q=(s/span*3)%1;return (.40*(1-.62*f*f)+.012)*(1-.24*Math.sin(Math.PI*q)*(.4+.6*f))*smooth(1.02,.80,f)}
         const sheet=(from:number,to:number,shift:number)=>{const g=new Draft(),nx=14,ny=6,c=new T.Color(),first=g.count;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const s=mix(from,to,i/nx),v=j/ny,y=lead(s)-chord(s)*v;c.copy(ink).multiplyScalar(mix(1.12,.80,v));g.point(new V(e*(s-shift),y,-.035*Math.sin(v*Math.PI)*(1+s)),c,s/span,v,mix(.8,1,v),0,.5)}g.join(first,nx,ny,e>0);
            sweep(g,Array.from({length:8},(_,i)=>{const s=mix(from,to,i/7);return ring(new V(e*(s-shift),lead(s),0),mix(.024,.012,s/span))}),bone,{sides:7,divisions:12});return g}
         const inner=sheet(.0,wrist,0),outer=sheet(wrist,span,wrist)
         for(const k of [1/3,2/3,.985]){const s=Math.max(wrist+.02,k*span),y=lead(s)-chord(s);sweep(outer,[ring(new V(0,lead(wrist),0),.014),ring(new V(e*(s-wrist)*.6,mix(lead(wrist),y,.52)+.03,-.018),.009),ring(new V(e*(s-wrist),y+.01,-.004),.005)],bone,{sides:6,divisions:9})}
         sweep(outer,[ring(new V(0,lead(wrist),0),.013),ring(new V(e*.012,lead(wrist)+.045,.014),.009),ring(new V(e*.004,lead(wrist)+.075,.03),.002)],bone,{sides:6,divisions:6})
         arm.add(inner.mesh(hide,'Wing'));hand.add(outer.mesh(hide,'Tip of the wing'));hand.position.x=e*wrist;arm.add(hand);arm.position.set(e*.13,.12,-.05);this.wings.push({arm,hand});this.body.add(arm)
      }
      this.root.name='Bat';this.root.add(this.body)
      this.root.traverse(m=>{m.userData.loose=m.userData.noClip=true;if(m instanceof T.Mesh)m.frustumCulled=false})
   }
   /** The root is where his middle is; it looks along +z. */
   pose({t,hang,beat=0,bank=0,pitch=0,look,talk=0,glad=0}:BatPose){
      const dt=clamp(t-this.was,0,.1),{body,head,wings,eyes,mouth,ears,tails}=this;this.was=t;this.phase+=dt*mix(5,19,clamp(beat))
      const w=this.phase,flap=Math.sin(w)*mix(.10,.92,clamp(beat)),late=Math.sin(w-1.0)*mix(.06,.70,clamp(beat)),sway=.05*Math.sin(t*1.3)
      // Hanging he is the wrong way up, and does not think so.
      body.rotation.set(mix(pitch+.95,.10*Math.sin(t*.9),hang),0,Math.PI*hang+sway*hang+bank*(1-hang),'YXZ')
      body.position.y=mix(.06*Math.sin(w+.6)*clamp(beat),0,hang)
      wings.forEach(({arm,hand},i)=>{
         const e=i?1:-1
         arm.rotation.set(0,mix(0,-e*1.02,hang),e*mix(flap+.12,-.06+.03*Math.sin(t*1.1),hang),'YXZ')
         hand.rotation.set(0,mix(0,-e*1.62,hang),e*mix(late,.05,hang),'YXZ')
      })
      let yaw=0,nod=0
      if(look){body.updateWorldMatrix(true,false);const q=body.worldToLocal(look.clone());q.y-=.36;yaw=clamp(Math.atan2(q.x,q.z),-1,1);nod=clamp(-Math.atan2(q.y,Math.hypot(q.x,q.z)),-.7,.7)}
      this.turn=damp(this.turn,yaw,6,dt);this.nod=damp(this.nod,nod-(1-hang)*.75,6,dt)
      head.rotation.set(this.nod,this.turn,.06*Math.sin(t*1.7)*(1-.5*hang),'YXZ')
      const say=talk?.5+.5*Math.sin(t*19)*Math.sin(t*7.3+1):0;mouth.scale.set(1+.25*glad,.22+1.1*Math.max(say,glad*.55),1)
      this.lids=(t*.31)%1<.035?0:1;eyes.forEach(q=>q.pose(dt,this.lids*(1-.25*glad),look))
      ears.forEach((q,i)=>{const e=i?1:-1;q.rotation.z=-e*(.42+.07*Math.sin(t*2.3+i)+.18*talk*Math.max(0,Math.sin(t*9+i)))})
      tails.forEach((g,i)=>{g.rotation.x=mix(-.95-pitch+.24*Math.sin(t*13+i*2),1.45+.08*Math.sin(t*1.4+i),hang);g.rotation.z=.14*Math.sin(t*9+i)*(1-hang)})
   }
}
