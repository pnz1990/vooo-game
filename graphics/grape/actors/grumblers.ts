import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {shoe} from '../../src/cast/shoes'
import {V,TAU,clamp,damp,mix,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {tumble} from '../../src/motion/arms'
import type {Grumbler} from '../game/grumbler'

// A grape as high as Vooo's belt: a cross face, two leaves for ears, short
// legs. When it rolls it pulls everything in, and only the face goes round.
const R=.40
function kit(u:Fields){
   const skin=celPaint(u,'wrap=.22;rim=.42;float up_=sat(n.y*.5+.5);base*=.72+.42*up_;base=mix(base,dye(vec3(.80,.70,.95)),.30*smoothstep(.45,.75,texture(randomField,P.xz*1.7+P.y).r*.6+.5*up_));'),plain=celPaint(u),b=new Draft(),face=new Draft(),leg=new Draft()
   oval(b,new V(),R,R*.98,R,0x6f3aa8,{segments:30,steps:20,pigment:(c,_a,y)=>c.lerp(new T.Color(0x9b62cf),smooth(-.1,.36,y)*.6)})
   // Eyes with heavy brows, and a mouth that points down.
   for(const e of [-1,1]){
      oval(face,new V(e*.128,.075,.345),.092,.105,.055,0xfff6e2,{segments:28,steps:16})
      oval(face,new V(e*.112,.058,.392),.040,.054,.022,0x2b1436,{segments:26,steps:12})
      oval(face,new V(e*.100,.078,.411),.012,.015,.008,0xffffff,{segments:14,steps:8})
      sweep(face,[ring(new V(e*.235,.205,.315),.018),ring(new V(e*.14,.185,.385),.032),ring(new V(e*.045,.125,.408),.022)],new T.Color(0x3c1a5c),{sides:8,divisions:9})
      oval(face,new V(e*.225,-.055,.325),.050,.032,.022,0xe86a9a,{segments:20,steps:10})
   }
   sweep(face,Array.from({length:7},(_,i)=>{const f=i/6*2-1;return ring(new V(f*.098,-.135-.052*f*f,.383-.02*f*f),.0125)}),new T.Color(0x2b1436),{sides:7,divisions:14})
   const top=new Draft()
   sweep(top,[ring(new V(0,R*.90,0),.035),ring(new V(.02,R*1.16,-.01),.026),ring(new V(.07,R*1.34,-.02),.030)],new T.Color(0x7a5a34),{sides:9,divisions:10})
   for(const e of [-1,1]){
      const first=top.count,c=new T.Color()
      for(let j=0;j<=9;j++)for(let i=0;i<=6;i++){
         const f=j/9,s=i/6*2-1,w=.17*Math.sin(Math.PI*Math.pow(f,.72))*(1+.16*Math.sin(f*17)),x=e*(.03+.33*f),y=R*.96+.13*Math.sin(f*2.4)-.10*f*f-.030*s*s
         top.point(new V(x,y+.012*Math.abs(s),s*w-.02),c.set(0x4f8d3a).lerp(new T.Color(0xaecb52),.3+.5*f),s,f)
      }
      top.join(first,6,9)
   }
   sweep(leg,[ring(new V(0,.21,-.004),.046),ring(new V(0,.09,0),.040)],new T.Color(0x5b2d86),{sides:14,divisions:5})
   shoe(leg,new V(0,-.004,0),{wide:.080,long:.118,high:.092,leg:.040,ink:0x4a8f47,sole:0x35233f})
   return {skin:b.mesh(skin,'Grumbler'),face:face.mesh(plain,'Cross face'),top:top.mesh(celPaint(u,'wrap=.2;rim=.3;'),'Leaf ears'),leg:leg.mesh(plain,'Boot')}
}
interface Body{root:T.Group;ball:T.Group;top:T.Object3D;legs:T.Object3D[];stars:T.Group;way:Record<'curl'|'shake'|'dizzy'|'walk'|'spin'|'turn',number>}
export class Grumblers{
   readonly root=new T.Group()
   private readonly bodies:Body[]
   private last=0
   constructor(u:Fields,readonly actors:readonly Grumbler[]){
      const k=kit(u),star=new Draft()
      for(let i=0;i<5;i++){const a=TAU*i/5;star.triangle(star.point(new V(),new T.Color(0xffe27a)),star.point(new V(Math.sin(a-.36)*.035,Math.cos(a-.36)*.035,0),new T.Color(0xffe27a)),star.point(new V(Math.sin(a)*.085,Math.cos(a)*.085,0),new T.Color(0xffe27a)));star.triangle(star.count-3,star.count-1,star.point(new V(Math.sin(a+.36)*.035,Math.cos(a+.36)*.035,0),new T.Color(0xffe27a)))}
      const spark=star.mesh(celPaint(u,'add=C*.6;'),'Dizzy star');(spark.material as T.Material).side=T.DoubleSide;spark.userData.noShade=true
      this.root.name='Grape Grumblers'
      this.bodies=actors.map(a=>{
         const root=new T.Group(),ball=new T.Group(),top=k.top.clone(),legs=[k.leg.clone(),k.leg.clone()],stars=new T.Group()
         ball.add(k.skin.clone(),k.face.clone(),top)
         for(let i=0;i<3;i++){const s=spark.clone();s.userData.noShade=true;s.position.set(Math.sin(TAU*i/3)*.36,.05*Math.sin(i*2),Math.cos(TAU*i/3)*.36);stars.add(s)}
         root.add(ball,...legs,stars);root.name='Grumbler · '+a.def.id;root.scale.setScalar(1.22)
         this.root.add(root)
         return {root,ball,top,legs,stars,way:{curl:0,shake:0,dizzy:0,walk:1,spin:0,turn:0}}
      })
   }
   render(t:number,eye:V){
      const dt=clamp(t-this.last,0,.1);this.last=t
      this.bodies.forEach((b,i)=>{
         const a=this.actors[i],{p}=a
         b.root.visible=(a.hit<0||a.hit<.9)&&p.distanceToSquared(eye)<74*74
         if(!b.root.visible)return
         b.root.position.copy(p);b.root.rotation.set(0,a.yaw,0);b.root.scale.setScalar(1.22)
         // Nothing about it changes in one picture: it curls up and gets to its
         // feet, rolls on until it is upright again, and starts to sway.
         const rolling=a.mood==='charge',brace=a.mood==='brace',{way}=b
         way.curl=damp(way.curl,rolling?1:brace?smooth(.45,.05,a.clock):0,rolling?26:9,dt)
         way.shake=damp(way.shake,Number(brace),14,dt);way.dizzy=damp(way.dizzy,Number(a.mood==='dizzy'),6,dt);way.walk=damp(way.walk,Number(a.mood==='stroll'),9,dt)
         way.spin=rolling?way.spin+(a.turn-way.turn)/R/1.22:damp(way.spin,Math.ceil(way.spin/TAU-.12)*TAU,6.5,dt);way.turn=a.turn
         const {curl,shake,dizzy,walk}=way,beat=Math.sin(a.phase*1.9)*walk,swing=Math.cos(a.phase*1.9)*walk
         b.ball.rotation.set(way.spin+dizzy*.16*Math.sin(t*5)+.05*beat,0,shake*.10*Math.sin(t*46)+dizzy*.20*Math.sin(t*3.7)+.09*beat)
         b.ball.position.set(shake*.018*Math.sin(t*51),mix(R+.115+.035*Math.abs(swing)-.05*shake*curl,R*.98,curl),0)
         const breathe=1+.02*Math.sin(t*2.6+i);b.ball.scale.set(1/breathe,breathe,1/breathe)
         b.top.scale.setScalar(mix(1,.35,curl))
         b.legs.forEach((l,k)=>{const s=k?1:-1;l.visible=curl<.9;l.position.set(s*.145,.055*Math.max(0,s*beat)-.02*curl,.12*s*swing);l.rotation.x=.5*s*swing+dizzy*.12*Math.sin(t*5+k);l.scale.setScalar(1-.8*curl)})
         b.stars.visible=dizzy>.03&&a.hit<0;b.stars.scale.setScalar(dizzy);b.stars.position.y=R*2+.36;b.stars.rotation.y=t*3.4
         if(a.hit>=0){if(a.batted)tumble(b.root,a as never);else{const f=clamp(a.hit*5);b.root.scale.set(1.22*(1+.55*f),1.22*Math.max(.07,1-f),1.22*(1+.55*f));b.root.visible=a.hit<.55}}
      })
   }
}
