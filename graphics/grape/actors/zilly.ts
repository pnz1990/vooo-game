import * as T from 'three'
import {loft,oval,type Lathe} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {blade} from '../../src/art/petals'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {V,TAU,clamp,damp,mix,noise,smooth,wrap} from '../../src/math'
import type {Fields} from '../../src/render/field'

// Zilly, as high as Vooo's belt: a violet head that is mostly mouth, a crest of
// leaves, a belly the colour of limes, and a bunch of grapes growing down the
// back. In front of a fire he is the most terrible thing in the jungle.
const ink={skin:0x7c55ae,light:0xa884d6,dark:0x46306e,belly:0xd3e07e,leg:0x5f9f52,claw:0xf6eccb,mouth:0x8f2f4c,tongue:0xe67f8d,grape:0x6b3fa8}
export interface Mien{
   t:number
   look?:V
   /** The mouth: 0 shut, 1 as wide as it goes. */
   roar?:number
   talk?:number
   /** Up on his toes with both arms in the air, to be big. */
   big?:number
   /** Ducks, and pulls his head in. */
   shy?:number
   glad?:number
   walk?:number
}
export class Zilly{
   readonly root=new T.Group()
   private readonly body=new T.Group()
   private readonly head=new T.Group()
   private readonly jaw=new T.Group()
   private readonly tail=new T.Group()
   private readonly arms:T.Group[]=[]
   private readonly legs:T.Group[]=[]
   private readonly lids:T.Group[]=[]
   private readonly crest=new T.Group()
   private turn=0;private nod=0;private was=0;private wide=0;private rise=0;private duck=0
   constructor(u:Fields){
      const skin=celPaint(u,'vec4 g_=texture(randomField,P.xz*1.7+P.y*1.1);float up_=sat(n.y*.5+.5);base*=(.78+.34*up_)*(.90+.20*g_.g);wrap=.18;rim=.36;spice=.25;'),leaf=celPaint(u,'float rib_=smoothstep(.12,.0,abs(patchUV.x));base*=1.+.35*rib_;wrap=.24;rim=.4;')
      const light=new T.Color(ink.light),dark=new T.Color(ink.dark),lime=new T.Color(ink.belly)
      const {body,head,jaw,tail}=this,b=new Draft()
      // The trunk is an egg with a pale front.
      loft(b,[[.13,0,0],[.135,.075,.07,0,.0],[.17,.135,.125,0,.0],[.24,.168,.158,0,.004],[.32,.166,.158,0,.0],[.40,.138,.130,0,-.004],[.47,.108,.102,0,.0],[.53,.092,.088,0,.012]] as Lathe[],ink.skin,{segments:36,steps:3,
         pigment:(c,a,y)=>{const f=Math.abs(a);c.lerp(light,.30*smooth(.2,.5,y)*(1-smooth(.9,1.6,f))).lerp(dark,.35*smooth(1.7,3,f));c.lerp(lime,smooth(.98,.80,f+.10*Math.sin(y*24))*smooth(.13,.17,y)*smooth(.54,.47,y));if(f<.85)c.multiplyScalar(1-.10*smooth(.25,.0,Math.abs(((y*17)%1)-.5)))}})
      body.add(b.mesh(skin,'Trunk'))
      // Grapes down the back, from big ones to small ones.
      const g=new Draft()
      for(const [x,y,z,r] of [[0,.49,-.125,.050],[-.055,.44,-.155,.047],[.055,.43,-.155,.049],[0,.385,-.180,.053],[-.062,.335,-.172,.045],[.060,.325,-.172,.046],[0,.275,-.188,.045],[0,.205,-.170,.034]] as const)
         oval(g,new V(x,y,z),r,r*1.06,r,ink.grape,{segments:14,steps:10,pigment:(c,_a,h)=>c.lerp(light,.55*smooth(-r,r,h)).lerp(dark,.3*smooth(0,-r,h))})
      body.add(g.mesh(celPaint(u,'wrap=.3;rim=.6;spice=.4;'),'Grapes'))
      // The tail, with a curl at its end.
      const tl=new Draft();sweep(tl,[ring(new V(0,.0,.05),.098),ring(new V(0,-.035,-.08),.088),ring(new V(0,-.075,-.20),.062),ring(new V(0,-.075,-.31),.042),ring(new V(0,-.02,-.385),.028),ring(new V(0,.055,-.375),.017),ring(new V(0,.075,-.32),.008)],new T.Color(ink.skin),{sides:16,divisions:34})
      tail.add(tl.mesh(skin,'Tail'));tail.position.set(0,.225,-.10);body.add(tail)
      for(const s of [-1,1]){
         const leg=new T.Group(),l=new Draft()
         loft(l,[[-.205,0,0,0,.028],[-.205,.070,.092,0,.028],[-.185,.080,.104,0,.028],[-.150,.066,.084,0,.012],[-.10,.058,.062],[-.02,.076,.078],[.05,.080,.080],[.10,.045,.05],[.11,0,0]] as Lathe[],ink.leg,{segments:22,steps:2,pigment:(c,_a,y)=>c.multiplyScalar(mix(.74,1.08,smooth(-.2,.04,y)))})
         for(const k of [-1,0,1])oval(l,new V(k*.042,-.188,.122-.012*Math.abs(k)),.019,.017,.030,ink.claw,{segments:9,steps:6})
         leg.add(l.mesh(skin,'Leg'));leg.position.set(s*.105,.205,0);body.add(leg);this.legs.push(leg)
         const arm=new T.Group(),a=new Draft()
         sweep(a,[ring(new V(0,0,0),.040),ring(new V(s*.028,-.055,.045),.034),ring(new V(s*.018,-.075,.115),.030),ring(new V(s*.006,-.060,.150),.026)],new T.Color(ink.skin),{sides:12,divisions:12})
         for(const k of [-1,1])loft(a,[[0,.013,.013],[.026,.009,.009],[.046,0,0]],ink.claw,{segments:8,steps:1,origin:new V(s*.006+k*.014,-.056,.170),rotation:new T.Quaternion().setFromUnitVectors(new V(0,1,0),new V(k*.2,-.25,1).normalize())})
         arm.add(a.mesh(skin,'Arm'));arm.position.set(s*.112,.425,.045);body.add(arm);this.arms.push(arm)
      }
      // ------------------------------------------------------------ the head
      const h=new Draft(),face=(c:T.Color,p:V)=>{c.lerp(light,.45*smooth(.02,.17,p.y)).lerp(dark,.30*smooth(-.02,-.17,p.z))}
      // Seen from the side: a high skull, a dent, and a long snout.
      const skull=(low:boolean)=>{
         const rows=30,cols=40,first=h.count,p=new V(),c=new T.Color()
         for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            const f=j/rows,a=mix(-Math.PI/2,Math.PI*1.5,i/cols),z=mix(-.165,.300,f),end=Math.pow(Math.max(0,1-Math.pow(Math.abs(f*2-1),3.4)),.5)
            const w=(.150-.026*smooth(.45,.75,f)+.010*smooth(.72,.95,f))*end,top=(.178-.075*smooth(.42,.70,f)+.014*Math.exp(-(((f-.86)/.09)**2)))*end,ca=Math.cos(a),sa=Math.sin(a)
            p.set(Math.sign(ca)*Math.pow(Math.abs(ca),.82)*w,sa>0?Math.pow(sa,.86)*top:sa*.030*end,z)
            c.set(ink.skin);face(c,p);if(sa<0)c.lerp(new T.Color(ink.mouth),.7*smooth(0,-.5,sa))
            const n=noise(p.x*30+4,p.z*30);if(p.y>.04&&n>.72)c.lerp(dark,.35)
            h.point(p,c,i/cols,f)
         }
         h.join(first,cols,rows);void low
      }
      skull(false)
      // Nostrils, and teeth along the edge of the upper jaw.
      for(const s of [-1,1])oval(h,new V(s*.044,.098,.268),.014,.011,.012,ink.dark,{segments:10,steps:6})
      const tooth=(d:Draft,x:number,y:number,z:number,l:number,up:number)=>loft(d,[[-.008,.0145,.0145],[l*.5,.0105,.0105],[l,.0,.0]],ink.claw,{segments:9,steps:2,origin:new V(x,y,z),rotation:new T.Quaternion().setFromEuler(new T.Euler(up>0?0:Math.PI,0,0))})
      const rim=(f:number,s:number)=>new V(s*mix(.122,.074,smooth(.3,1,f))*(1-.55*smooth(.86,1,f)),0,mix(.035,.283,f))
      for(const s of [-1,1])for(let i=0;i<6;i++){const p=rim(i/5.3,s);tooth(h,p.x,-.004,p.z,i%2?.040:.054,-1)}
      head.add(h.mesh(skin,'Head'))
      const J=new Draft();{
         const rows=20,cols=32,first=J.count,p=new V(),c=new T.Color()
         for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            const f=j/rows,a=mix(-Math.PI/2,Math.PI*1.5,i/cols),z=mix(-.06,.268,f),end=Math.pow(Math.max(0,1-Math.pow(Math.abs(f*2-1),3)),.5),w=(.128-.040*smooth(.4,.95,f))*end,ca=Math.cos(a),sa=Math.sin(a)
            p.set(Math.sign(ca)*Math.pow(Math.abs(ca),.85)*w,sa<0?-Math.pow(-sa,.8)*.074*end:sa*.006,z)
            c.set(ink.skin).lerp(lime,.75*smooth(-.1,-.8,sa));if(sa>0)c.set(ink.mouth)
            J.point(p,c,i/cols,f)
         }
         J.join(first,cols,rows)
         oval(J,new V(0,.010,.10),.062,.022,.115,ink.tongue,{segments:16,steps:8})
         for(const s of [-1,1])for(let i=0;i<5;i++){const q=rim(i/4.6,s);tooth(J,q.x*.93,.004,q.z-.018,i%2?.030:.038,1)}
      }
      jaw.add(J.mesh(skin,'Jaw'));jaw.position.set(0,-.012,-.005);head.add(jaw)
      // Big eyes under heavy lids.
      const plain=celPaint(u,'rim=.1;')
      for(const s of [-1,1]){
         const e=new Draft(),eye=new T.Group();oval(e,new V(),.050,.056,.040,0xfffaf0,{segments:18,steps:12});oval(e,new V(s*.004,-.002,.026),.028,.034,.018,0x2a1730,{segments:14,steps:9});oval(e,new V(s*.004+.010,.014,.042),.010,.011,.005,0xffffff,{segments:8,steps:6})
         eye.add(e.mesh(plain,'Eye'));const lid=new T.Group(),l=new Draft();oval(l,new V(),.055,.061,.045,ink.light,{segments:18,steps:10,deform:v=>{if(v.y<0)v.y*=.04},pigment:c=>c.lerp(dark,.15)});lid.add(l.mesh(skin,'Lid'));eye.add(lid);this.lids.push(lid)
         eye.position.set(s*.098,.098,.088);eye.rotation.set(-.10,s*.62,0);head.add(eye)
      }
      // The crest: leaves that stand up when he roars; and two tendrils.
      const cr=new Draft(),a0=new T.Color(0x3f7f3a),a1=new T.Color(0xb2d35c)
      for(let i=0;i<9;i++){const f=i/8,s=i%2?1:-1,z=mix(.075,-.165,f),root=new V(s*.020*(1-f*.5),mix(.150,.075,smooth(.35,1,f)),z),l=mix(.115,.225,Math.sin(Math.PI*(f*.8+.12))),way=new V(s*(.34+.10*(i%3)),1.0-.55*f,-.40-1.0*f).normalize()
         blade(cr,root,root.clone().addScaledVector(way,l),new V(0,l*.16,-l*.10),new V(way.z*-.30*l,0,.30*l).multiplyScalar(1).add(new V(.10*l,0,0)),a0,a1,{rows:7,cols:4,taper:.7,crease:.22,curl:-.10})}
      const cm=cr.mesh(leaf,'Crest');this.crest.add(cm);head.add(this.crest)
      const tn=new Draft();for(const s of [-1,1]){const pts=Array.from({length:14},(_,i)=>{const f=i/13,r=.052*(1-f*.82),q=f*TAU*1.35;return ring(new V(s*(.07+.10*f+Math.sin(q)*r*.5),.140+.115*f+.02*Math.sin(q),-.03-.02*f+Math.cos(q)*r),mix(.010,.003,f))});sweep(tn,pts,new T.Color(0x8fbf4a),{sides:7,divisions:46})}
      head.add(tn.mesh(leaf,'Tendrils'))
      head.position.set(0,.545,.035);body.add(head);this.root.add(body);this.root.name='Zilly'
   }
   pose({t,look,roar=0,talk=0,big=0,shy=0,glad=0,walk=0}:Mien){
      const dt=clamp(t-this.was,0,.1),{root,body,head,jaw,tail,arms,legs,lids,crest}=this;this.was=t
      let yaw=0,nod=0
      if(look){const p=root.worldToLocal(at.copy(look));yaw=clamp(wrap(Math.atan2(p.x,p.z)),-.85,.85);nod=clamp(-Math.atan2(p.y-.58,Math.hypot(p.x,p.z)),-.7,.35)}
      this.turn=damp(this.turn,yaw,6,dt);this.nod=damp(this.nod,nod,6,dt);this.wide=damp(this.wide,Math.max(roar,talk*(.20+.18*Math.abs(Math.sin(t*13.1))+.10*Math.sin(t*7.7))),roar>this.wide?16:12,dt);this.rise=damp(this.rise,big,5,dt);this.duck=damp(this.duck,shy,8,dt)
      const {wide:w,rise:r,duck:d}=this,hop=glad*Math.abs(Math.sin(t*5.2))*.055,shake=roar*.02*Math.sin(t*47),pant=.010*Math.sin(t*3.1)
      body.position.y=hop+.028*r;body.scale.set(1+.05*d,1-.16*d+pant,1+.05*d);body.rotation.set(-.10*r+.10*d,0,.035*Math.sin(t*1.4)*(1-r))
      head.rotation.set(this.nod*(1-r)-.36*w*r+.16*d+shake,this.turn,.05*Math.sin(t*1.1)+shake);head.position.y=.545-.055*d+.012*r
      jaw.rotation.x=.06+.92*w
      crest.rotation.x=.18*r-.22*d+.05*w*Math.sin(t*39)
      tail.rotation.set(.22*r-.05,.34*Math.sin(t*(2+3*glad))*(.4+glad),0)
      arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(-1.15*r-.9*d+glad*.6*Math.sin(t*10.4)-.05*Math.sin(t*3),s*.25*r-s*.35*d,s*(.45*r+.05*Math.sin(t*2.2+i)))})
      legs.forEach((l,i)=>{l.rotation.x=walk*.7*Math.sin(t*11+(i?Math.PI:0));l.position.y=.205-(l===legs[0]||l===legs[1]?hop*.4:0)})
      const blink=(t*.31)%1<.035?1:0,close=clamp(Math.max(blink,.16+.42*d-.16*r))
      lids.forEach(l=>{l.rotation.x=mix(-1.35,.10,close)})
   }
}
const at=new V()
