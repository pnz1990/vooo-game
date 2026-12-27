import * as T from 'three'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {key} from '../../src/camera/scenes'
import {barleyOf,stick} from '../../src/environment/floss'
import type {Cut} from '../../src/gameplay/blade'
import type {Mover} from '../../src/gameplay/matter'
import type {Mark,Part} from '../../src/gameplay/parts'
import {V,TAU,clamp,damp,fbm,mix,noise,smooth} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {ground,offTop,roll} from '../stage/land'
import type {Great} from './great'

// A hill as long as a street, and round as a cake roll. Three canes are wedged under it. Without them it turns, not
// fast, but it does not wait for anybody either. The stumps on it stand where they stand.
const long=roll.to-roll.from,mid=(roll.from+roll.to)/2
/** How fast it turns: at the top that is a stroll to the east. */
export const pace=.215
/** The stumps: metres from its south end, and how far round. Seven of them are the first line of something. */
const beats=[0,1,3,4,6,7,9],row=TAU*.62/11
export const stumps:readonly (readonly [along:number,round:number,size:number])[]=[
   ...beats.map((b,i)=>[30.5+[0,2.6,2.0,1.4,.8,1.4,0][i],b*row+.2,.40] as const),
   ...Array.from({length:34},(_,i)=>[3.4+(i*6.18)%25.6,(i*2.39996)%TAU,.36+.10*((i*.37)%1)] as const)
]
/** Where the canes are stuck. The last one is on the far side, where hardly anybody ever goes. */
export const canes=[{x:-45.35,n:-13.4,way:-1},{x:-45.35,n:9.2,way:-1},{x:-62.65,n:-3.2,way:1}] as const
interface Cane{root:T.Group;hits:number;tilt:number;gone:number;at:V;struck:boolean}
export class Roll implements Part<Place>{
   readonly mover:Mover
   readonly canes:Cane[]
   private angle=0
   speed=0
   private rung=-1
   private seen=false
   constructor(readonly r:Run,isle:Isle,readonly great:Great){
      const {site}=isle,{u}=site,root=new T.Group(),body=new Draft(),cake=new Draft(),pins=new Draft(),c=new T.Color(),low=new T.Color(0xb86a96),high=new T.Color(0xf6b9cd),v=new V()
      root.name='The Rolling Hill';root.position.set(roll.x,roll.y,-mid)
      const across=132,along=58,bump=(a:number,z:number)=>.13*(fbm(Math.cos(a)*2.4+z*.21,Math.sin(a)*2.4+9,3)-.5)*2
      for(let j=0;j<=along;j++)for(let i=0;i<=across;i++){
         const z=mix(long/2,-long/2,j/along),a=i%across/across*TAU,end=Math.min(1,Math.min(j,along-j)/1.4),r_=(roll.r+bump(a,z)*smooth(0,1,end))*(1-.05*(1-end)**2),tone=noise(Math.cos(a)*5+z*.5,Math.sin(a)*5+z*.3)
         body.point(v.set(Math.sin(a)*r_,Math.cos(a)*r_,z),c.copy(low).lerp(high,clamp(.18+.9*tone)),i/across*48,z,1,end,tone)
      }
      body.join(0,across,along,false)
      // Its two ends: sponge and cream, wound up.
      for(const s of [-1,1]){const first=cake.count,rings=26;for(let j=0;j<=rings;j++)for(let i=0;i<=72;i++){const f=j/rings,a=i%72/72*TAU,q=f*roll.r*.946;cake.point(v.set(Math.sin(a)*q,Math.cos(a)*q,s*(long/2-.03+.22*(1-f*f))),c.set(0xffffff),a/TAU,q,1,0,0)}cake.join(first,72,rings,s>0)}
      for(const [z,a,size] of stumps){
         const dir=new V(Math.sin(a),Math.cos(a),0),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),dir),foot=dir.clone().multiplyScalar(roll.r-.12).setZ(long/2-z),h=.62
         loft(pins,[[0,size*1.16,size*1.16],[.14,size*1.02,size*1.02],[h-.07,size*.94,size*.94],[h,size*.86,size*.86],[h+.03,size*.60,size*.60],[h+.035,0,0]],0xd98f52,{origin:foot,rotation:q,segments:26,steps:2,pigment:(k,_a,y)=>k.lerp(new T.Color(0xffe0a8),smooth(h-.03,h+.02,y))})
      }
      const turf=material(u,/*glsl*/`
         vec2 q_=patchUV;vec4 g_=texture(randomField,q_*vec2(10./48.,.17)),h_=texture(randomField,q_*vec2(40./48.,.83)),k_=texture(randomField,q_*vec2(3./48.,.052));
         vec3 b_=brush(q_*vec2(.25,.31)+.1*(g_.gb-.5))*detail;
         float mint_=smoothstep(.54,.66,k_.b+.25*(g_.g-.5));
         base=C*mix(1.,.70+.42*g_.r+.26*h_.g+.30*b_.x,detail);
         base=mix(base,dye(vec3(.90,.72,.86))*(.62+.5*g_.r),mint_*.5);
         float drift_=smoothstep(.62,.74,g_.b*.6+h_.r*.4);base=mix(base,dye(vec3(.98,.92,.92)),drift_*.55);
         // Many feet have gone along it before.
         n=normalize(n+vec3(h_.g-.5,h_.r-.5,h_.b-.5)*.34*detail);ao=mix(.66,1.,g_.g)*mix(.7,1.,A.y);rough=.95;rim=.2;thin=.12;`,{},T.FrontSide)
      const roulade=material(u,/*glsl*/`
         vec4 g_=texture(randomField,vec2(patchUV.x*9.,patchUV.y*.7)),h_=texture(randomField,vec2(patchUV.x*31.,patchUV.y*2.1));
         float w_=fract(patchUV.y*.74-patchUV.x+.05*(g_.r-.5)),cream_=smoothstep(.60,.64,w_)*smoothstep(1.,.96,w_);
         base=mix(dye(vec3(.86,.60,.44))*(.72+.5*h_.r),dye(vec3(.99,.90,.90))*(.86+.2*g_.g),cream_);
         base=mix(base,dye(vec3(.80,.42,.58)),smoothstep(6.8,6.95,patchUV.y));
         ao=mix(.8,1.,cream_);n=normalize(n+vec3(h_.g-.5,h_.b-.5,0.)*.4*(1.-cream_)*detail);rough=.95;rim=.14;`,{},T.DoubleSide)
      const wood=material(u,'vec4 g_=texture(randomField,vec2(patchUV.x*3.,patchUV.y*1.3)+A.z);base=C*(.70+.5*g_.r);ao=A.x;rough=.9;rim=.24;thin=.1;',{},T.FrontSide)
      root.add(body.mesh(turf,'Turf of the hill'),cake.mesh(roulade,'Its two ends'),pins.mesh(wood,'Stumps'))
      this.mover=site.mover(root)
      const barley=barleyOf(u,.62)
      this.canes=canes.map(({x,n,way},i)=>{
         const g=new T.Group(),d=new Draft(),y=ground(x,n);g.name='Wedge '+(i+1)
         // Its foot is stuck under the hill, its crook leans away from it.
         stick(d,[new V(way*-1.9,-1.5,0),new V(way*-.7,-.2,0),new V(way*.35,1.1,0),new V(way*1.15,2.2,0),new V(way*1.75,2.85,0),new V(way*2.35,2.75,0),new V(way*2.55,2.2,0)].map(p=>p.multiply(new V(-1,1,1))),[.27,.27,.26,.25,.24,.23,.20],[0xd8405f,0x3f9f8c,0xd8405f][i],22)
         g.add(d.mesh(barley,'Candy cane'));g.position.set(x,y,-n);site.show(g,true)
         return {root:g,hits:0,tilt:0,gone:-1,at:new V(x-way*.1,y+.9,-n),struck:false}
      })
      void smooth;this.reset()
   }
   get free(){return this.canes.every((_,i)=>this.out(i))}
   get left(){return this.canes.filter((_,i)=>!this.out(i)).length}
   private out(i:number){return this.r.journal.flags.has('cane'+i)}
   get turning(){return this.free&&!(this.r.trail.scene?.id==='hillFree'&&this.r.trail.scene.age<1.5)}
   reset(){this.canes.forEach((c,i)=>{c.hits=c.tilt=0;c.gone=this.out(i)?9:-1;c.root.visible=!this.out(i)});this.speed=this.free?pace:0}
   private knock(i:number,from_:V){
      const {r}=this,c=this.canes[i];if(c.gone>=0)return
      c.hits++;c.tilt=1;r.cue(c.hits<2?'block':'crumble',c.at)
      if(c.hits<2){r.speak('It moved! Once more!',2.6);return}
      c.gone=0;r.journal.flags.add('cane'+i);r.dirty=true;void from_
      if(!this.free){const n=this.left;r.speak(n===2?'One is out! The hill creaked. Two are left.':'That was the second one. The last one has to be somewhere round the back.',4.6);return}
      const x=roll.x
      r.trail.show({id:'hillFree',span:6.4,glide:false,keys:[key(0,new V(x+19,7.4,31),new V(x+1,2.4,5),52,true),key(3.4,new V(x+17,8.2,22),new V(x,3.2,-2),50),key(6.4,new V(x+11,10.4,-6),new V(offTop.x,8,-offTop.n),46)],shake:a=>a>1.4&&a<4?.05*smooth(1.4,1.8,a)*smooth(4,3,a):0,
         says:[{t:2.2,time:5.4,text:'It rolls! And at its other end stands a crystal. We have to get over there. On top, and against the wind, so to speak.'}]})
   }
   private touches(c:Cane,far=1.62){const h=this.r.hero,x=c.at.x-h.p.x,z=c.at.z-h.p.z,d=Math.hypot(x,z);return d<far&&Math.abs(h.p.y-c.at.y+.9)<1.4&&x*Math.sin(h.yaw)+z*Math.cos(h.yaw)>.1*d}
   cuts(list:Cut[]){this.canes.forEach((c,i)=>{if(c.gone<0)list.push({id:'cane'+i,at:c.at,far:1.9,tall:1.6,cut:p=>this.knock(i,p)})})}
   marks(list:Mark[]){this.canes.forEach((c,i)=>{if(c.gone<0)list.push({id:'cane'+i,at:c.at,hit:()=>{c.tilt=Math.max(c.tilt,.35);this.r.cue('pebbleTink',c.at);this.r.speak('Too small a stone for so big a cane. Knock it out, with the shield!',3.4,'cane')}})})}
   before(dt:number){
      const goal=this.turning?pace:0;this.speed=damp(this.speed,goal,.8,dt)
      if(this.speed<.0004)return
      this.angle=(this.angle+this.speed*dt)%TAU;this.mover.root.rotation.z=-this.angle
      this.play()
   }
   /** Where a stump goes by a certain place there is a note in the air. Nobody knows what plucks it. */
   private play(){
      const at=(1.25-this.angle%TAU+2*TAU)%TAU,notes=[53,60,59,57,55,57,53]
      let k=-1;for(let i=0;i<7;i++){const d=Math.abs(((stumps[i][1]-at)%TAU+TAU+.5*TAU)%TAU-.5*TAU);if(d<.02)k=i}
      if(k>=0&&k!==this.rung){const [z]=stumps[k],p=new V(roll.x+Math.sin(1.25)*roll.r,roll.y+Math.cos(1.25)*roll.r,-roll.from-z);if(this.r.hero.p.distanceTo(p)<34)this.r.cue('silverNote',p,notes[k]);this.rung=k}
   }
   step(dt:number){
      const {r}=this,h=r.hero
      this.canes.forEach((c,i)=>{
         c.tilt=damp(c.tilt,0,6,dt)
         if(c.gone<0){const hit=h.striking&&this.touches(c);if(hit&&!c.struck)this.knock(i,h.p);c.struck=hit||c.struck&&h.striking}else if(c.gone<9){c.gone+=dt;if(c.gone>1.05&&c.gone-dt<=1.05)r.cue('splash',c.at)}
      })
      const on=r.floor.stood===this.mover
      if(on&&this.turning&&!this.seen){this.seen=true;r.speak('Keep going! It takes you along to the right.',3.4)}
      if(this.turning&&!this.great.has('hill')&&h.grounded&&!r.trail.busy&&Math.hypot(h.p.x-offTop.x,-h.p.z-offTop.n)<3.4&&Math.abs(h.p.y-ground(offTop.x,offTop.n))<.8){
         const p=r.book.get('hillCrystal').at
         this.great.wake('hill',[key(0,new V(p.x+4.4,p.y+2.2,p.z+5.4),new V(p.x,p.y+2.0,p.z),52,true),key(4.2,new V(p.x+6.4,p.y+3.6,p.z+6.6),new V(p.x,p.y+2.5,p.z),50)],'It has only been waiting for the hill!')
      }
   }
   draw(t:number){
      this.canes.forEach((c,i)=>{
         const g=c.root,{way,x,n}=canes[i],y=ground(x,n);g.visible=c.gone<1.2;if(!g.visible)return
         const f=Math.max(0,c.gone);g.rotation.z=way*(-.10*c.hits-.13*c.tilt*Math.cos(t*34)*1)-way*f*4.2;g.position.set(x-way*f*2.6,y+f*7.2-f*f*8.6,-n)
      })
   }
}
