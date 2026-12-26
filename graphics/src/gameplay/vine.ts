import * as T from 'three'
import {Draft} from '../art/mesh'
import {oval} from '../art/loft'
import {ring,sweep} from '../art/sweep'
import {hang} from '../cast/hang'
import type {Vooo} from '../cast/vooo'
import {V,TAU,clamp,damp,rng,smooth,wrap} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Part} from './parts'
import type {Orders,Player} from './player'
import type {Site} from './site'

// A vine that swings to and fro. Whoever leaps at it holds on, swings along,
// and leaps off again with all the speed it gives him.
export interface Swing{
   /** Where it is tied. */
   at:V
   long:number
   /** Which way it swings: north is 0, east a quarter turn. */
   yaw:number
   /** How far, from the plumb line. */
   most:number
   seconds?:number;offset?:number
}
interface Host{t:number;readonly hero:Player;cue(kind:Sfx,at:V):void
   readonly trail:{ride?:object;readonly busy:boolean;readonly glide:{reset():void};once(key:string,text:string,time?:number):void}}
const arms=1.70,down=new V(0,-1,0),way=new V(),was=new V(),q=new V()
export class SwingingVine<P extends Placed=Placed,F=never> implements Part<P>{
   angle=0
   private rate=0
   private held?:{s:number;age:number;face:number;from:V}
   private let=-9
   private along=0
   private pose=0
   private seen=0
   private readonly root=new T.Group()
   private readonly dir:V
   constructor(readonly r:Host,site:Site<P,F>,readonly o:Swing,bark:T.Material,leaf:T.Material,private readonly on:{taken?():void}={}){
      this.dir=new V(Math.sin(o.yaw),0,-Math.cos(o.yaw))
      const b=new Draft(),g=new Draft(),d=rng(Math.round(o.at.x*7+o.long*31)),{long}=o,n=Math.ceil(long*2.4),ink=new T.Color(0xb3a566),sprig=new T.Color(0x54803c),light=new T.Color(0xb9d25e)
      // Two strands, wound round each other, and a knot to sit on.
      for(const k of [0,1])sweep(b,Array.from({length:n+1},(_,i)=>{const f=i/n,a=k*Math.PI+f*long*2.1;return ring(new V(Math.cos(a)*.050,-long*f,Math.sin(a)*.050),.056-.012*f)}),ink,{sides:6,divisions:n*4,length:2})
      // The end of it goes three times round itself. What is left over hangs down and curls.
      const wound=(f:number)=>{const a=f*TAU*3.3,s=.070+.036*Math.sin(Math.PI*f);return new V(Math.cos(a)*s,-long+.60-.36*f,Math.sin(a)*s)}
      sweep(b,Array.from({length:34},(_,i)=>ring(wound(i/33),.050)),ink,{sides:9,divisions:99,length:1})
      sweep(b,[ring(new V(0,-long+.74,0),.05),ring(new V(0,-long+.42,0),.09),ring(new V(0,-long+.18,0),.06),ring(new V(.015,-long+.03,.03),.034),ring(new V(-.02,-long-.08,.07),.022),ring(new V(-.01,-long-.12,.15),.008)],ink,{sides:10,divisions:24,length:1})
      for(let i=0;i<long*4.6;i++){
         const y=-d(.6,long-.9),a=d(0,TAU),l=d(.12,.24),f=g.count,side=new V(-Math.sin(a),0,Math.cos(a)),c=sprig.clone().lerp(light,d())
         for(let j=0;j<=6;j++)for(const e of [-1,0,1]){const k=j/6,w=l*.42*Math.sin(Math.PI*Math.min(.97,k*.86+.12));g.point(new V(Math.cos(a)*(.05+l*k),y-l*(.3*k+.55*k*k),Math.sin(a)*(.05+l*k)).addScaledVector(side,e*w),c,e,k,.8,.10*k,d())}
         g.join(f,2,6)
      }
      // Flowers at the end of it: that is where one holds on.
      for(let i=0;i<9;i++){
         const a=i*2.4,y=-long+.98-.075*i,out=new V(Math.cos(a),.25,Math.sin(a)).normalize(),c=new V(Math.cos(a)*.11,y,Math.sin(a)*.11),side=new V(-out.z,0,out.x).normalize(),up=new V().crossVectors(side,out).normalize(),gold=new T.Color(i%3?0xffc24f:0xff9a5c),pale=new T.Color(0xfff0c4),ink_=new T.Color()
         for(let k=0;k<5;k++){const e=k/5*TAU+i,w=side.clone().multiplyScalar(Math.cos(e)).addScaledVector(up,Math.sin(e)),s=new V().crossVectors(out,w).normalize(),f=g.count
            for(let j=0;j<=6;j++)for(let m=-2;m<=2;m++){const v=j/6,x=m/2,wide=.060*Math.pow(Math.max(0,Math.sin(Math.PI*(.10+.87*v))),.75)
               ink_.copy(gold).lerp(pale,.45*v*v);g.point(c.clone().addScaledVector(w,.165*v).addScaledVector(out,.05+.055*v-.05*v*v+.018*x*x).addScaledVector(s,x*wide),ink_,x,v,1,.04,.5)}
            g.join(f,4,6)}
         oval(g,c.clone().addScaledVector(out,.06),.026,.026,.026,0xe8803a,{segments:10,steps:6,mask:()=>[1,.04,.5]})
      }
      const rope=b.mesh(bark,'Vine'),foliage=g.mesh(leaf,'Vine leaves');rope.userData.noClip=foliage.userData.noClip=true
      this.root.name='Swinging vine';this.root.position.copy(o.at);this.root.add(rope,foliage);site.show(this.root,true);this.turn()
   }
   get busy(){return false}
   /** A point on it, that far from where it is tied. */
   point(s:number,out=new V()){const {o,dir,angle}=this;return out.copy(o.at).addScaledVector(dir,Math.sin(angle)*s).setY(o.at.y-Math.cos(angle)*s)}
   private turn(){
      const {o,r}=this,k=TAU*r.t/(o.seconds??3.8)+(o.offset??0)
      this.angle=o.most*Math.sin(k);this.rate=o.most*Math.cos(k)*TAU/(o.seconds??3.8)
      this.root.quaternion.setFromUnitVectors(down,this.point(1,way).sub(o.at).normalize())
   }
   reset(){this.release();this.let=-9;this.along=0}
   private release(){if(this.held&&this.r.trail.ride===this)this.r.trail.ride=undefined;this.held=undefined}
   before(dt:number,orders:Orders){
      const {r,dir}=this,h=r.hero;this.turn()
      if(r.t<this.let+.9&&r.t>=this.let&&!h.grounded&&!this.held&&!r.trail.busy&&this.along){
         // What it gave him stays with him for a while. He may still steer.
         const now=h.v.x*dir.x+h.v.z*dir.z,want=this.along*(1-.35*(r.t-this.let))
         if(now*Math.sign(want)<Math.abs(want)){h.v.x+=dir.x*(want-now);h.v.z+=dir.z*(want-now)}
      }
      const g=this.held
      if(!g)return
      g.age+=dt
      if(r.trail.ride!==this){this.held=undefined;return}
      h.last.copy(h.p);was.copy(h.p)
      this.point(g.s,h.p).y-=arms
      if(g.age<.2)h.p.lerpVectors(g.from,h.p,smooth(0,.2,g.age))
      const push=orders.east*dir.x-orders.north*dir.z;if(Math.abs(push)>.5)g.face=Math.sign(push)
      h.yaw+=wrap(Math.atan2(dir.x*g.face,dir.z*g.face)-h.yaw)*(1-Math.exp(-dt*9))
      h.v.subVectors(h.p,was).multiplyScalar(1/dt);h.grounded=false;h.air=0;h.hops=1;h.stride=0;h.pace*=.86;h.liftAge+=dt;h.immune=Math.max(h.immune,.2);h.guard=false
      if(orders.jump&&g.age>.16){
         const swift=this.rate*g.s,out=Math.max(3.5,Math.min(7.6,swift*Math.cos(this.angle)*g.face*1.12))
         this.release();this.let=r.t;this.along=out*g.face
         h.leap('jump',6.7+clamp(swift*Math.sin(this.angle)*.6,0,2.2));h.v.x=dir.x*this.along;h.v.z=dir.z*this.along
      }
      orders.jump=orders.shoot=orders.bonk=orders.guard=orders.interact=false
   }
   step(){
      const {r,o,dir}=this,h=r.hero
      if(this.held||r.trail.busy||r.t-this.let<.55&&r.t>=this.let||h.v.y>5.2)return
      const f=this.point(1,way).sub(o.at);q.copy(h.p).sub(o.at).y+=arms
      const s=clamp(q.dot(f),o.long-3.0,o.long-.42)
      if(q.addScaledVector(f,-s).length()>1.12)return
      r.trail.glide.reset();this.held={s:Math.min(s,o.long-.6),age:0,face:Math.sin(h.yaw)*dir.x+Math.cos(h.yaw)*dir.z>=0?1:-1,from:h.p.clone()};r.trail.ride=this
      r.cue('swing',h.p);this.on.taken?.()
   }
   /** For whoever draws him. */
   overlay(hero:Vooo,t:number){
      const dt=clamp(t-this.seen,0,.05);this.seen=t
      this.pose=damp(this.pose,this.held?1:0,this.held?16:11,dt)
      const f=this.held?.face??1
      hang(hero,t,this.pose,{high:arms,speed:clamp(this.rate*f*.9,-1,1),lean:-this.angle*f*.8})
   }
}
