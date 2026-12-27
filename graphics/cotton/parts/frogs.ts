import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import {globals} from '../../src/render/field'
import type {Mover} from '../../src/gameplay/matter'
import type {Part} from '../../src/gameplay/parts'
import type {Orders} from '../../src/gameplay/player'
import {V,TAU,damp,smooth} from '../../src/math'
import {Frog} from '../actors/frog'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Isle} from '../stage/island'
import {pond,shelf} from '../stage/land'

// Gumbo sits in the pond and chews. Every few seconds he blows a bubble as large as a room, and it goes up along the
// rock and bursts over the shelf. Whoever steps into it in time goes along.
export const wide=1.12,grows=2.3,every=5.4
export const mouth=new V(pond.x,1.62,-(pond.n-.75))
/** Two leaves to stand on, from the shore to where the bubble comes. */
export const leaves=[{x:pond.x-1.0,n:pond.n-3.9,r:1.0},{x:pond.x+.05,n:pond.n-1.35,r:1.3}] as const
const top=shelf.y+1.55,over=new V(pond.x-3.4,top,-(shelf.edge+2.6)),climb=3.1,drift=2.3
interface Blown{age:number;p:V;gone:number}
export class Frogs implements Part<Place>{
   readonly blown:Blown[]=[{age:0,p:mouth.clone(),gone:-1},{age:-every,p:mouth.clone(),gone:9},{age:-every*2,p:mouth.clone(),gone:9}]
   riding?:Blown
   private readonly gumbo:Frog
   private readonly gloop:Frog
   private readonly leaf:{mover:Mover;dip:number;y:number}[]
   private readonly skins:T.Mesh[]
   private next=1
   private clock=0
   private seen=0
   private readonly gloopAt:V
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site
      this.gumbo=new Frog(u,{skin:0x7fcf9a,belly:0xf6f2c8,spots:0xe88fb4});this.gumbo.root.name='Gumbo';this.gumbo.root.scale.setScalar(2.5);this.gumbo.root.position.set(pond.x,-.28,-(pond.n+1.15));site.set(this.gumbo.root)
      const at=site.book.get('bubble');this.gloopAt=at.at
      this.gloop=new Frog(u,{skin:0x9fbdf2,belly:0xfdeaf2,spots:0xc9a2ee,bow:0xf0689a});this.gloop.root.name='Gloop';this.gloop.root.position.copy(at.at);this.gloop.root.rotation.y=at.angle??0;site.show(this.gloop.root,true)
      const green=celPaint(u,'vec4 g_=texture(randomField,P.xz*.7);float v_=abs(fract(atan(patchUV.x-.5,patchUV.y-.5)*1.4)-.5);base*=(.74+.40*g_.r)*mix(1.16,1.,smoothstep(.0,.07,v_));rim=.2;')
      this.leaf=leaves.map(({x,n,r},i)=>{
         const d=new Draft(),g=new T.Group(),c=new T.Color(i?0xa9d98a:0x8fcf8e),rim=new T.Color(0xf0a0b8),k=new T.Color(),p=new V()
         for(let j=0;j<=8;j++)for(let a=0;a<=56;a++){const f=j/8,b=(a/56-.5)*(TAU-.42)+i*2.2,q=f*r*(1+.02*Math.sin(b*7));k.copy(c).lerp(rim,smooth(.80,1,f)*.7);d.point(p.set(Math.sin(b)*q,.02+.10*smooth(.82,1,f)+.012*Math.sin(b*9)*f,Math.cos(b)*q),k,.5+Math.sin(b)*f*.5,.5+Math.cos(b)*f*.5,1,f,i*.3)}
         d.join(0,56,8);for(let j=0;j<=1;j++)for(let a=0;a<=30;a++){const b=a/30*TAU;d.point(p.set(Math.sin(b)*r*.93,-.02-.14*j,Math.cos(b)*r*.93),c,0,0,.6,0,0)}d.join(d.count-62,30,1)
         green.side=T.DoubleSide;g.add(d.mesh(green,'Leaf on the pond'));g.name='Leaf '+(i+1);g.position.set(x,.10,-n);return {mover:site.mover(g),dip:0,y:.10}
      })
      // Gum: pink, thin, and one sees through it.
      const gum=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
         vertexShader:'uniform float t;varying vec3 P,N;void main(){vec3 p=position;p*=1.+.018*sin(p.y*4.+t*3.)+.014*sin(p.x*5.-t*2.4);vec4 q=modelMatrix*vec4(p,1.);P=q.xyz;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*q;}',
         fragmentShader:globals+'varying vec3 P,N;void main(){vec3 e=normalize(cameraPosition-P),n=normalize(N);float f=1.-sat(dot(n,e)),b=texture(randomField,P.xy*.12+t*.01).r;vec3 l=normalize(vec3(-.45,.72,.52)*mat3(viewMatrix));float w=smoothstep(.950,.968,dot(n,l));vec3 c=mix(vec3(.96,.46,.66),vec3(1.,.80,.86),smoothstep(.35,1.,f)+.25*(b-.5));gl_FragColor=vec4(mix(c,vec3(1.,.96,.95),w)*mix(.6,1.,day),.30+.42*smoothstep(.3,1.,f)+.5*w);}'})
      const g=new T.IcosahedronGeometry(1,20);this.skins=this.blown.map((_,i)=>{const m=new T.Mesh(g,gum);m.name='Gum bubble '+(i+1);m.renderOrder=43;m.userData.noClip=m.userData.noShade=true;m.visible=false;site.show(m,true);return m})
      // A little of it under each frog, so that nobody thinks they float.
      const pad=new Draft();oval(pad,new V(pond.x,-.18,-(pond.n+1.1)),1.75,.20,1.65,0x86c98c,{segments:44,steps:10});site.set(pad.mesh(green,'Gumbo’s leaf'))
   }
   get busy(){return false}
   reset(){this.leave()}
   private leave(){if(this.riding&&this.r.trail.ride===this)this.r.trail.ride=undefined;this.riding=undefined}
   private size(b:Blown){return wide*(.12+.88*smooth(0,grows,b.age))}
   private place(b:Blown){
      // It comes out of his mouth, and that is lower than where it lets go.
      if(b.age<grows){b.p.set(mouth.x,1.16,-(pond.n-.02)).lerp(mouth,smooth(0,grows*.9,b.age));return true}
      const up=Math.max(0,b.age-grows),y=mouth.y+climb*up*smooth(0,.8,up),rise=smooth(mouth.y+4,top,y)
      if(y<top){b.p.set(mouth.x+.35*Math.sin(up*1.1)-.9*rise,y,mouth.z+1.0*smooth(0,1.2,up));return true}
      const far=(up-(top-mouth.y)/climb)*drift,line=new V(over.x-mouth.x+.9,0,over.z-mouth.z-1.0),l=line.length(),f=far/l
      b.p.set(mouth.x-.9+(line.x)*f,top+.10*Math.sin(up*2),mouth.z+1.0+line.z*f);return f<1
   }
   private burst(b:Blown){b.gone=0;this.r.cue('bubblePop',b.p)}
   before(dt:number,orders:Orders){
      const {r}=this,h=r.hero;this.clock+=dt
      // It blows on while nobody looks, but not without end.
      if(this.clock>every){this.clock=0;const b=this.blown[this.next];this.next=(this.next+1)%3;if(b!==this.riding){b.age=0;b.gone=-1}}
      for(const b of this.blown){
         if(b.gone>=0){b.gone+=dt;continue}
         const was=b.age;b.age+=dt;if(was<grows&&b.age>=grows&&h.p.distanceTo(b.p)<22)r.cue('bubbleOn',b.p)
         if(!this.place(b)){this.burst(b);if(b===this.riding){this.leave();h.v.set(0,.5,-1.2)}}
      }
      this.leaf.forEach((l,i)=>{const on=r.floor.stood===l.mover;l.dip=damp(l.dip,on?.10:0,5,dt);l.mover.root.position.y=l.y-l.dip+.02*Math.sin(r.t*1.3+i*2)})
      const b=this.riding;if(!b)return
      if(r.trail.ride!==this){this.riding=undefined;return}
      h.last.copy(h.p);const f=1-Math.exp(-dt*9);h.p.x+=(b.p.x-h.p.x)*f;h.p.z+=(b.p.z-h.p.z)*f;h.p.y+=(b.p.y-.62-h.p.y)*(1-Math.exp(-dt*12))
      h.v.set(0,0,0);h.grounded=false;h.air=0;h.hops=1;h.stride=0;h.pace*=.9;h.immune=Math.max(h.immune,.2);h.guard=false
      if(Math.hypot(orders.east,orders.north)>.4)h.yaw=Math.atan2(orders.east,-orders.north)
      if(orders.jump&&b.age>grows+.6){this.leave();this.burst(b);h.leap('jump',6.7)}
      orders.jump=orders.shoot=orders.bonk=orders.guard=orders.interact=false
   }
   step(){
      const {r}=this,h=r.hero
      if(this.riding||r.trail.busy||r.spill||r.down>0)return
      for(const b of this.blown){
         if(b.gone>=0||b.age<grows*.72||b.p.y>8)continue
         const s=this.size(b);if(Math.hypot(h.p.x-b.p.x,h.p.y+.62-b.p.y,h.p.z-b.p.z)>s+.30)continue
         this.riding=b;r.trail.glide.reset();r.trail.ride=this;b.age=Math.max(b.age,grows);r.cue('boing',b.p)
         if(!r.journal.flags.has('gum')){r.journal.flags.add('gum');r.dirty=true;r.speak('Whoa! It takes us along! Not one finger against the gum, please.',4)}
         break
      }
   }
   draw(t:number){
      const dt=Math.min(.1,Math.max(0,t-this.seen));this.seen=t
      const newest=this.blown.reduce((a,b)=>b.age>=0&&b.gone<0&&(a.gone>=0||b.age<a.age)?b:a)
      this.gumbo.render(t,dt,newest.gone<0?smooth(0,.4,newest.age)*smooth(grows+.15,grows-.1,newest.age):0);this.gloop.render(t,dt,.0,2)
      const g=this.gloop.root,d=this.r.hero.p.distanceTo(this.gloopAt);if(d<9)g.rotation.y=damp(g.rotation.y,g.rotation.y+Math.atan2(Math.sin(Math.atan2(this.r.hero.p.x-g.position.x,this.r.hero.p.z-g.position.z)-g.rotation.y),Math.cos(Math.atan2(this.r.hero.p.x-g.position.x,this.r.hero.p.z-g.position.z)-g.rotation.y)),4,dt)
      this.blown.forEach((b,i)=>{const m=this.skins[i];m.visible=b.age>=0&&b.gone<.12;if(!m.visible)return;const s=this.size(b)*(b.gone>=0?1+b.gone*3:1);m.position.copy(b.p);if(b.age<grows)m.position.y-=.0;m.scale.setScalar(s)})
   }
}
