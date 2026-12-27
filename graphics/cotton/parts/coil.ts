import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {key} from '../../src/camera/scenes'
import {celPaint} from '../../src/cast/paint'
import {barleyOf,stick} from '../../src/environment/floss'
import {Smith} from '../../src/environment/smith'
import type {Mover} from '../../src/gameplay/matter'
import type {Part} from '../../src/gameplay/parts'
import type {Orders} from '../../src/gameplay/player'
import type {Vooo} from '../../src/cast/vooo'
import {V,TAU,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {material} from '../../src/render/surface'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {coil,ground,shelf} from '../stage/land'
import type {Great} from './great'

// A spring as high as a tower. On top of it stands a key with two wings, and whoever leans against a wing and walks
// winds it up. The way down is a slide, twice and a bit round the whole of it.
export const turns=2,wing=3.7,deck=coil.y
/** The slide: where it begins, how far round it goes, and how it falls. Angles as a hero turns: 0 is south, a quarter is east. */
const begin=-.35,round=TAU*2.1,foot=1.15
export const slideAt=(f:number,out=new V())=>{const a=begin-round*f,fall=mix(deck-.55,ground(coil.x+Math.sin(begin-round)*coil.slide,coil.n-Math.cos(begin-round)*coil.slide)+foot,f+.035*Math.sin(f*TAU));return out.set(coil.x+Math.sin(a)*coil.slide,fall,-coil.n+Math.cos(a)*coil.slide)}
export const slideLong=round*coil.slide
/** The bridge from the shelf. */
const bridgeFrom=new V(shelf.west+1.2,shelf.y,-43.6),bridgeTo=new V(coil.x+Math.sin(2.10)*(coil.deck-.5),deck+.085,-coil.n+Math.cos(2.10)*(coil.deck-.5))
export class Coil implements Part<Place>{
   readonly key:Mover
   /** How far it is wound, in radians. */
   wound=0
   sliding=-1
   private speed=0
   private angle=.9
   private slack=0
   private tick=0
   private sat=0
   private last=0
   private readonly spring:T.Group
   private readonly mid=new V(coil.x,deck,-coil.n)
   constructor(readonly r:Run,isle:Isle,readonly great:Great){
      const {site}=isle,{u}=site,y0=ground(coil.x,coil.n),b=new Smith(63),brass=0xc79046,dark=0x8a5a3a
      // A post through the middle, and the deck on it: planks like the rays of the sun, with a ring of brass round them.
      b.lathe(coil.x,coil.n,[[1.9,y0-.4],[1.75,y0+.5],[1.15,y0+1.0],[1.0,y0+1.6],[.95,deck-1.7],[1.5,deck-1.0],[2.6,deck-.62],[2.7,deck-.5]],0xb27a86,44)
      const plank=new Draft(),c=new T.Color(),p=new V(),many=36
      for(let i=0;i<many;i++){
         const a0=i/many*TAU+.006,a1=(i+1)/many*TAU-.006,tone=.86+.22*((i*.618)%1);c.set(0xd9a27a).multiplyScalar(tone);const r0=.3,r1=coil.deck,seg=(yy:number,flip:boolean)=>{const k=plank.count;for(let j=0;j<=8;j++)for(let s=0;s<=2;s++){const q=mix(r0,r1,j/8),a=mix(a0,a1,s/2);plank.point(p.set(coil.x+Math.sin(a)*q,yy,-coil.n+Math.cos(a)*q),c,s/2+i,q,flip?.6:1,s===1?1:.3,tone)}for(let j=0;j<8;j++)for(let s=0;s<2;s++){const o=k+j*3+s;flip?plank.quad(o,o+1,o+4,o+3):plank.quad(o+3,o+4,o+1,o)}}
         seg(deck,false);seg(deck-.24,true)
      }
      b.lathe(coil.x,coil.n,[[coil.deck-.02,deck-.34],[coil.deck+.16,deck-.32],[coil.deck+.18,deck+.02],[coil.deck+.06,deck+.07],[coil.deck-.10,deck+.05],[coil.deck-.12,deck-.02]],brass,96)
      const wood=material(u,'vec4 g_=texture(randomField,vec2(patchUV.x*.7,patchUV.y*.31)),h_=texture(randomField,P.xz*1.7+P.y);base=C*(.66+.42*g_.r+.22*h_.g);float moss_=smoothstep(.58,.74,g_.b*.6+.45*(n.y-.3)*h_.r);base=mix(base,dye(vec3(.92,.68,.80)),moss_*.6);n=normalize(n+(h_.rgb-.5)*.3*detail);ao=A.x;rough=.95;rim=.18;',{},T.DoubleSide)
      site.set(plank.mesh(wood,'Deck of the Coil'));site.set(b.mesh(wood,'Post of the Coil'))
      // The spring itself: a band of steel gone rosy, wound seven times. It is only looked at.
      const s=new Draft(),n=132,loops=6.5,steel=new T.Color(0xd98aa6);sweep(s,Array.from({length:n+1},(_,i)=>{const f=i/n,a=f*loops*TAU,q=3.35+.5*Math.sin(f*Math.PI);return ring(new V(Math.sin(a)*q,f*(deck-y0-2.2),Math.cos(a)*q),.44,.20)}),steel,{sides:14,divisions:n*3})
      const shine=material(u,'vec4 g_=texture(randomField,vec2(patchUV.x*2.,patchUV.y*.4)),h_=texture(randomField,P.xz*.9+P.y*.7);base=mix(C,dye(vec3(.99,.80,.62)),smoothstep(.45,.7,h_.r)*.55)*(.72+.42*g_.r);n=normalize(n+(g_.gbr-.5)*.22*detail);ao=A.x;rough=.8;rim=.34;',{},T.DoubleSide)
      this.spring=new T.Group();this.spring.name='The spring';this.spring.position.set(coil.x,y0+.7,-coil.n);this.spring.add(s.mesh(shine,'Band of the spring'));this.spring.traverse(o=>{o.userData.noClip=true});site.show(this.spring,true)
      // What stops one from walking through it.
      const core=new Smith(5);core.lathe(coil.x,coil.n,[[3.7,y0-.3],[3.7,deck-1.5]],dark,28);const hide=core.mesh(wood,'Core');hide.visible=false;site.set(hide)
      // The slide: glazed, with a rim on both sides, on striped poles.
      const g=new Draft(),long=220,cross=16,a=new T.Color(0xf6a9c4),e=new T.Color(0xfff0e6),q=new V(),tint=new T.Color()
      for(const side of [0,1]){const first=g.count;for(let j=0;j<=long;j++){const f=j/long;slideAt(f,q);const t=begin-round*f;for(let i=0;i<=cross;i++){const v=i/cross*2-1,w=v*1.02,h=.62*Math.abs(v)**3.2-.02-(side?.13:0);tint.copy(a).lerp(e,smooth(.72,.92,Math.abs(v))).lerp(e,.5*Math.max(0,Math.sin(f*150)-.8)*5);g.point(p.set(coil.x+Math.sin(t)*(coil.slide+w),q.y+h,-coil.n+Math.cos(t)*(coil.slide+w)),tint,i/cross,f*slideLong,side?.6:1,0,0)}}
         g.join(first,cross,long,side===1)}
      const glaze=material(u,'vec4 g_=texture(randomField,vec2(patchUV.x*.9,patchUV.y*.06)),h_=texture(randomField,vec2(patchUV.x*2.,patchUV.y*.5));base=C*(.80+.26*g_.r+.10*h_.g);ao=A.x*mix(.78,1.,smoothstep(.0,.3,abs(patchUV.x-.5)*2.));rough=.8;rim=.32;thin=.2;',{},T.DoubleSide)
      site.set(g.mesh(glaze,'The slide'))
      const poles=new Draft();for(let i=1;i<9;i++){const f=(i+.3)/9.6;slideAt(f,q);const t=begin-round*f,x=coil.x+Math.sin(t)*(coil.slide+.55),z=-coil.n+Math.cos(t)*(coil.slide+.55),low=ground(x,-z)
         // Not where the loop below runs through.
         if(q.y-low<1.2)continue;const under=[...Array(9)].map((_,k)=>slideAt((k+.3)/9.6).y);void under;stick(poles,[new V(x+Math.sin(t)*.9,low-.3,z+Math.cos(t)*.9),new V(x+Math.sin(t)*.75,(low+q.y)/2,z+Math.cos(t)*.75),new V(x+Math.sin(t)*.35,q.y-.05,z+Math.cos(t)*.35)],[.15,.13,.12],0xe0607e,14)}
      site.set(poles.mesh(barleyOf(u,.8),'Poles of the slide'))
      // A lip from the deck to where it begins, and the bridge.
      const w=new Smith(71),lay=(from:V,to:V,half:number,tones:readonly number[],thick:number)=>{
         const d=new V().subVectors(to,from),l=d.length(),x=d.clone().multiplyScalar(1/l),side=new V(-x.z,0,x.x).normalize(),up=new V().crossVectors(side,x).normalize();if(up.y<0)up.negate();const k=Math.ceil(l/.52)
         for(let i=0;i<k;i++){const m=from.clone().addScaledVector(x,l*(i+.5)/k);m.y+=-thick/2-.12*Math.sin(Math.PI*(i+.5)/k)*(l>4?1:0);w.solid(m,side,up,x,half*(.97+.05*((i*.618)%1)),thick/2,l/k/2-.012,tones[i%tones.length])}
      }
      lay(new V(coil.x+Math.sin(begin+.06)*(coil.deck-.1),deck,-coil.n+Math.cos(begin+.06)*(coil.deck-.1)),new V(coil.x+Math.sin(begin+.02)*(coil.slide+.2),deck-.36,-coil.n+Math.cos(begin+.02)*(coil.slide+.2)),.8,[0xd9a27a,0xcf9470],.14)
      lay(bridgeFrom,bridgeTo,.95,[0xd9a27a,0xcf9470,0xe0ae86],.16)
      const rope=new Draft(),across=new V().subVectors(bridgeTo,bridgeFrom).setY(0).normalize(),aside=new V(-across.z,0,across.x)
      for(const k of [-1,1]){const at=(f:number,h:number)=>new V().lerpVectors(bridgeFrom,bridgeTo,f).addScaledVector(aside,k*.98).add(new V(0,h,0));for(const f of [0,.33,.66,1])stick(rope,[at(f,-.2),at(f,.4),at(f,.82)],[.06,.055,.05],0xe0607e,12);for(let i=0;i<3;i++)sweep(rope,[0,.25,.5,.75,1].map(v=>ring(at((i+v)/3,.76-.16*Math.sin(Math.PI*v)),.026)),new T.Color(0xfff0e6),{sides:8,divisions:12})}
      const trim=barleyOf(u,2.2);site.set(w.mesh(wood,'Bridge to the Coil'));site.set(rope.mesh(trim,'Ropes of the bridge'))
      // The key: a shaft, and two wings with a hole in each, as on every toy that walks when it is wound up.
      const root=new T.Group(),k=new Smith(17),kd=new Draft();root.name='The big key';root.position.copy(this.mid)
      k.lathe(0,0,[[.62,.0],[.62,.16],[.44,.24],[.34,.36],[.30,.60],[.30,2.35],[.40,2.45],[.40,2.62],[.26,2.74],[.0,2.80]],brass,40)
      for(const o of [-1,1]){
         sweep(kd,Array.from({length:29},(_,i)=>{const t=i/28*TAU;return ring(new V(o*(2.05-1.55*Math.cos(t)),1.25+.86*Math.sin(t),0),.23,.17)}),new T.Color(0xe0b05c),{sides:16,divisions:84})
         oval(kd,new V(o*2.05,1.25,0),.20,.20,.10,0xf28fb0,{segments:26,steps:14});sweep(kd,[ring(new V(o*2.05,.55,0),.07),ring(new V(o*2.05,1.25,0),.06),ring(new V(o*2.05,1.95,0),.07)],new T.Color(0xd49a48),{sides:12,divisions:8})
      }
      const gold=celPaint(u,'vec4 g_=texture(randomField,P.xz*.8+P.y*.5),h_=texture(randomField,P.xy*2.1+P.z);base*=.74+.34*g_.r+.14*h_.g;rim=.36;add=C*.05*g_.b;')
      root.add(k.mesh(gold,'Shaft of the key'),kd.mesh(gold,'Wings of the key'))
      this.key=site.mover(root,m=>m.name==='Shaft of the key')
      this.reset()
   }
   get done(){return this.great.has('coil')}
   get up(){const {p}=this.r.hero;return p.y>deck-1.2&&Math.hypot(p.x-coil.x,p.z+coil.n)<coil.deck+.6}
   reset(){this.sliding=-1;this.speed=0;if(!this.done)this.wound=Math.min(this.wound,turns*TAU*.98);else this.wound=turns*TAU;if(this.r.trail?.ride===this)this.r.trail.ride=undefined}
   private get busyWith(){return this.r.trail.scene}
   before(dt:number,orders:Orders){
      const {key,r}=this,h=r.hero
      if(this.done&&!this.busyWith)this.angle-=dt*.42
      key.root.rotation.y=this.angle;this.slack=damp(this.slack,0,6,dt);key.root.position.y=this.mid.y-.03*this.slack
      if(this.sliding<0)return
      if(r.trail.ride!==this){this.sliding=-1;return}
      const fast=mix(3,10.4,smooth(0,.13,this.sliding))*mix(1,.62,smooth(.90,1,this.sliding));this.speed=damp(this.speed,fast,2.2,dt);this.sliding+=this.speed*dt/slideLong
      const f=Math.min(1,this.sliding),q=slideAt(f,at),a=begin-round*f;h.last.copy(h.p)
      const lean=clamp(this.speed/10.4)*.42,k=1-Math.exp(-dt*14);q.x+=Math.sin(a)*lean;q.z+=Math.cos(a)*lean;q.y+=.10+lean*lean*.6
      h.p.lerp(q,k);h.yaw+=wrap(a-Math.PI/2-h.yaw)*(1-Math.exp(-dt*10));h.v.set(0,0,0);h.grounded=false;h.air=0;h.hops=1;h.stride=0;h.pace*=.9;h.immune=Math.max(h.immune,.2);h.guard=false
      const out=f>=1,jump=orders.jump&&this.sliding>.05;if(out||jump){const v=this.speed;this.leave();h.p.y+=.05;h.v.set(Math.sin(a-Math.PI/2)*v*.8,out?2.6:0,Math.cos(a-Math.PI/2)*v*.8);if(jump&&!out)h.leap('jump',6.7);else if(out)r.cue('boing',h.p)}
      orders.jump=orders.shoot=orders.bonk=orders.guard=orders.interact=false
   }
   private leave(){this.sliding=-1;this.speed=0;if(this.r.trail.ride===this)this.r.trail.ride=undefined}
   step(dt:number){
      const {r}=this,h=r.hero,dx=h.p.x-coil.x,dz=h.p.z+coil.n,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz)
      if(this.up&&!r.journal.flags.has('saw:key')){r.journal.flags.add('saw:key');r.dirty=true;if(!this.done)r.speak('A key, as large as a house door! Lean against a wing and walk. Round we go!',4.6)}
      // On to the slide: it begins where the lip ends.
      if(this.sliding<0&&!r.trail.busy&&d>coil.slide-1.0&&d<coil.slide+1.0&&h.p.y>3){
         const along=wrap(begin-a);for(let n=0;n<3;n++){const f=(along+n*TAU)/round;if(f<-.004||f>.97)continue;const y=slideAt(Math.max(0,f)).y;if(h.p.y<y+.55&&h.p.y>y-.5&&h.v.y<1){this.sliding=Math.max(0,f);this.speed=Math.max(2,h.pace);r.trail.glide.reset();r.trail.ride=this;r.cue('slip',h.p);if(!r.journal.flags.has('slid')){r.journal.flags.add('slid');r.dirty=true;r.speak('Wheeee!',1.6)}break}}
      }
      if(this.sliding>=0){h.p.copy(h.p);this.tick+=dt;if(this.tick>.5){this.tick=0;r.cue('swing',h.p)}return}
      if(!this.up||d<.7||d>wing+.25||h.p.y>deck+1.7)return
      // The wings: they give way to whoever pushes them round to the left, slowly, and to nobody the other way.
      for(const w of [this.angle+Math.PI/2,this.angle-Math.PI/2]){
         const off=wrap(a-w),gap=.46/Math.max(.9,d);if(Math.abs(off)>=gap)continue
         const push=off<0&&!this.done&&!r.trail.busy&&h.pace>.25?Math.min(gap+off,1.05*dt):0
         if(push>0){
            this.angle+=push;this.wound+=push;this.slack=1;this.tick+=push
            h.shove={x:Math.cos(a),z:-Math.sin(a),gap:.34,high:.95,heft:.75}
            if(this.tick>TAU/14){this.tick=0;r.cue('block',this.mid)}
         }
         const to=w+push+(off<0?-gap:gap);h.p.x=coil.x+Math.sin(to)*d;h.p.z=-coil.n+Math.cos(to)*d
         if(this.wound>=turns*TAU&&!this.done)this.finish()
         break
      }
   }
   private finish(){
      const {r}=this,c=r.book.get('coilCrystal').at;this.wound=turns*TAU;r.cue('crumble',this.mid)
      this.great.wake('coil',[key(0,new V(coil.x+9,deck+5.4,-coil.n+8.4),new V(coil.x,deck-.5,-coil.n),52,true),key(3.6,new V(coil.x+15,7.6,-coil.n+10),new V(c.x,c.y+2.4,c.z),50)],'It ticks! The whole tower ticks. And there is a slide!')
   }
   draw(t:number){
      const dt=Math.min(.1,Math.max(0,t-this.last));this.last=t
      const f=clamp(this.wound/(turns*TAU)),live=this.done?1:0;this.spring.scale.set(1-.13*f+.02*live*Math.sin(t*2.2),1,1-.13*f+.02*live*Math.sin(t*2.2));this.spring.rotation.y=this.wound*.5+(this.done?-t*.42:0)
      this.sat=damp(this.sat,this.sliding>=0?1:0,12,dt)
   }
   /** Whoever slides sits, leans back and has his arms in the air. */
   overlay(hero:Vooo,t:number){
      const w=this.sat;if(w<.004)return
      const r=hero.rig;r.root.position.y-=.40*w;r.root.rotation.x-=.30*w;r.waist.rotation.x-=.10*w;r.head.rotation.x+=.24*w
      for(const l of r.limbs){l.hip.rotation.x=mix(l.hip.rotation.x,-1.22+.05*Math.sin(t*9+l.sign),w);l.knee.rotation.x=mix(l.knee.rotation.x,.42,w);l.ankle.rotation.x=mix(l.ankle.rotation.x,.05,w)
         l.shoulder.rotation.x=mix(l.shoulder.rotation.x,-2.45+.16*Math.sin(t*7+l.sign*1.3),w);l.shoulder.rotation.z=mix(l.shoulder.rotation.z,l.sign*.42,w);l.elbow.rotation.x=mix(l.elbow.rotation.x,-.32,w)}
   }
}
const at=new V()
