import {V,clamp,mix,smooth,wrap} from '../../src/math'
import type {Guard} from './places'
import type {Run} from './run'

// The Banana Patrol walks its beat and has forgotten what it guards. Whoever
// comes near gets a peel thrown at him. A peel that misses lies on the floor
// and does what peels do. The shield sends it back to where it came from.
export interface Foe{
   readonly def:{id:string;area:number;shift?:'day'|'night'}
   readonly p:V
   yaw:number;hit:number;lift:number
   readonly heart:number
   readonly away:boolean;readonly peace:boolean;readonly hard?:boolean
   asleep?:boolean
   step(r:Run,dt:number):void
   calm(wait?:number):void;bop(r:Run):void;pop(r:Run):void;toss(from:V):void;touch(r:Run):void
   // What a blade does to it.
   split?(r:Run,from:V):void
}
export type Mood='walk'|'spot'|'wind'|'rest'|'tossed'
export const windup=.62,sight=8.6,lies=8
export class Banana implements Foe{
   readonly p:V
   readonly heart=.86
   // Whoever sits in a parcel does nothing until somebody opens it.
   out=true
   // It has the other shift, and sleeps through this one.
   asleep=false
   dozed=0
   get peace(){return !this.out||this.asleep}
   yaw=0
   // How far it has walked, for its feet.
   walked=0
   hit=-1
   lift=0
   knock=new V()
   mood:Mood='walk'
   clock=0
   // Whether it has a peel in its hand.
   armed=1
   private way=1
   private from=new V()
   private readonly line:V
   private readonly long:number
   constructor(readonly def:Guard,index:number){
      this.p=def.from.clone().lerp(def.to,(index*.37)%1)
      this.line=def.to.clone().sub(def.from);this.long=this.line.length();this.line.multiplyScalar(1/this.long)
      this.yaw=Math.atan2(this.line.x,this.line.z)
   }
   get away(){return this.mood==='tossed'}
   wake(){this.out=true;this.mood='spot';this.clock=0}
   calm(wait=0){if(this.hit>=0&&this.hit<3)return;this.mood='walk';this.clock=-wait;this.lift=0;this.armed=1}
   touch(r:Run){r.hurt(this.p)}
   bop(r:Run){this.hit=0;r.peels.drop(this.p)}
   pop(r:Run){if(this.hit>=0)return;this.hit=0;r.peels.drop(this.p)}
   split(r:Run,_from:V){this.pop(r)}
   toss(from:V){
      this.knock.subVectors(this.p,from).setY(0)
      if(this.knock.lengthSq()<.001)this.knock.set(1,0,0)
      this.knock.normalize().multiplyScalar(3.6)
      this.from.copy(this.p);this.mood='tossed';this.clock=0
   }
   private go(x:number,z:number,speed:number,dt:number,r:Run){
      const dx=x-this.p.x,dz=z-this.p.z,d=Math.hypot(dx,dz)
      if(d<.05)return true
      this.face(dx,dz,7,dt)
      const s=Math.min(d,speed*dt),nx=this.p.x+dx/d*s,nz=this.p.z+dz/d*s
      // It never walks off anything.
      if(Math.abs(r.floor.land(nx+dx/d*.4,nz+dz/d*.4,this.p.y+.3)-this.p.y)>.3)return true
      this.p.x=nx;this.p.z=nz;this.p.y=r.floor.land(nx,nz,this.p.y+.3);this.walked+=s
      return d<=s
   }
   private face(x:number,z:number,k:number,dt:number){this.yaw+=clamp(wrap(Math.atan2(x,z)-this.yaw),-dt*k,dt*k)}
   step(r:Run,dt:number){
      if(!this.out)return
      this.dozed=clamp(this.dozed+(this.asleep?dt/.9:-dt/.5))
      if(this.dozed>.02&&this.hit<0){this.mood='walk';this.clock=0;this.lift=0;this.armed=1;return}
      if(this.hit>=0){
         this.hit+=dt
         // They get up again when nobody is looking.
         return
      }
      const {p,def}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      this.clock+=dt
      if(this.mood==='tossed'){
         const f=clamp(this.clock/.5)
         p.copy(this.from).addScaledVector(this.knock,f);this.lift=1.2*4*f*(1-f)
         p.y=Math.max(p.y,r.floor.land(p.x,p.z,this.from.y+.9))
         if(f>=1){this.lift=0;r.kills++;this.pop(r)}
         return
      }
      const free=!r.down&&!r.spill&&!r.trail.busy
      const near=free&&d<sight&&Math.abs(h.p.y-p.y)<2.2&&h.immune<1.2&&this.sees(r,d)
      if(this.mood==='walk'){
         if(near&&this.clock>.8){this.mood='spot';this.clock=0;r.cue('uiMove',p);return}
         const to=this.way>0?def.to:def.from
         if(this.go(to.x,to.z,1.15,dt,r))this.way=-this.way
         return
      }
      if(this.mood==='spot'){
         this.face(dx,dz,13,dt)
         const f=clamp(this.clock/.4)
         this.lift=.34*4*f*(1-f)
         if(f>=1){this.lift=0;this.mood='wind';this.clock=0;r.cue('spit',p)}
         return
      }
      if(this.mood==='wind'){
         this.face(dx,dz,6,dt)
         if(this.clock<windup)return
         this.armed=0;this.mood='rest';this.clock=0
         r.peels.throw(this,h.p,h.v)
         return
      }
      // A pause, in which it follows a few steps, but never far from its beat.
      if(near&&d>3){
         const s=clamp(def.from.distanceTo(p)?this.along():0,-2.5,this.long+2.5),home=this.from.copy(def.from).addScaledVector(this.line,s)
         if(p.distanceTo(home)<3.4)this.go(h.p.x,h.p.z,1.5,dt,r);else this.face(dx,dz,7,dt)
      }else this.face(dx,dz,7,dt)
      this.armed=smooth(.9,1.5,this.clock)
      if(this.clock>1.7){this.clock=0;this.mood=near?'wind':'walk';if(near)r.cue('spit',p)}
   }
   private along(){return (this.p.x-this.def.from.x)*this.line.x+(this.p.z-this.def.from.z)*this.line.z}
   private sees(r:Run,d:number){
      if(d<1.5)return true
      const eye=this.eye.copy(this.p).setY(this.p.y+1.3),way=this.way_.copy(r.hero.p).setY(r.hero.p.y+1).sub(eye),l=way.length()
      return !r.floor.rock.hit(eye,way.multiplyScalar(1/l),l-.4)
   }
   private eye=new V();private way_=new V()
   // For the eye: how far it leans back to throw, and how far the arm is.
   get cock(){return this.mood==='wind'?smooth(0,windup*.7,this.clock):this.mood==='rest'?-smooth(.34,.0,this.clock):0}
}
export interface Peel{p:V;v:V;age:number;on:boolean;lying:number;back?:boolean;from?:Banana;spin:number}
const g=13
export class Peels{
   readonly list:Peel[]=Array.from({length:14},()=>({p:new V(),v:new V(),age:0,on:false,lying:-1,spin:0}))
   private next=0
   // How long he has been sliding, for his legs.
   slipped=9
   constructor(readonly r:Run){}
   reset(){for(const o of this.list)o.on=false;this.slipped=9}
   private take(){const o=this.list[this.next++%this.list.length];o.on=true;o.age=0;o.lying=-1;o.back=false;o.from=undefined;o.spin=0;return o}
   // What is left of a guard is one more thing to slip on.
   drop(p:V){const o=this.take();o.p.copy(p);o.lying=.45;o.v.set(0,0,0)}
   throw(e:Banana,to:V,v:V){
      const o=this.take(),{r}=this
      o.p.set(e.p.x+Math.sin(e.yaw)*.5,e.p.y+1.3,e.p.z+Math.cos(e.yaw)*.5);o.from=e
      const d=Math.hypot(to.x-o.p.x,to.z-o.p.z),t=mix(.42,.95,clamp(d/sight)),lead=.45*t
      o.v.set((to.x+v.x*lead-o.p.x)/t,(to.y+.7-o.p.y)/t+g*t/2,(to.z+v.z*lead-o.p.z)/t)
      r.cue('throw',o.p)
   }
   step(dt:number){
      const {r}=this,h=r.hero
      this.slipped+=dt
      for(const o of this.list){
         if(!o.on)continue
         o.age+=dt
         if(o.lying>=0){
            if(!r.trail.busy)o.lying+=dt
            if(o.lying>lies){o.on=false;continue}
            if(o.lying<.45||!h.grounded||Math.abs(h.p.y-o.p.y)>.2||Math.hypot(h.p.x-o.p.x,h.p.z-o.p.z)>.42||h.pace<.6||r.trail.busy)continue
            o.lying=Math.max(o.lying,lies-.5)
            if(r.gifts.has('soles')){r.cue('land',o.p);continue}
            // Off he goes, in whatever direction he was going.
            const l=Math.max(.5,Math.hypot(h.v.x,h.v.z))
            h.push.set(h.v.x/l*7.4,0,h.v.z/l*7.4);h.stun=.62;h.guard=false;this.slipped=0
            r.cue('slip',o.p);r.trail.once('peel','Whoops! Watch out for the peels.',3)
            continue
         }
         o.v.y-=g*dt;o.p.addScaledVector(o.v,dt);o.spin+=dt*13
         if(o.back){
            const e=o.from
            if(e&&e.hit<0&&Math.hypot(e.p.x-o.p.x,e.p.z-o.p.z)<.6){o.on=false;e.toss(h.p);r.kills++;r.cue('pebbleHit',o.p);continue}
         }else if(!r.trail.busy&&!r.down&&!r.spill){
            const dx=o.p.x-h.p.x,dz=o.p.z-h.p.z,dy=o.p.y-h.p.y
            if(Math.hypot(dx,dz)<.52&&dy>.05&&dy<1.5){
               const front=dx*Math.sin(h.yaw)+dz*Math.cos(h.yaw)
               if(h.guard&&front>-.1){
                  r.cue('block',o.p)
                  const e=o.from,t=.4
                  if(e&&e.hit<0)o.v.set((e.p.x-o.p.x)/t,(e.p.y+.8-o.p.y)/t+g*t/2,(e.p.z-o.p.z)/t);else o.v.set(Math.sin(h.yaw)*6,4,Math.cos(h.yaw)*6)
                  o.back=true
                  continue
               }
               if(!h.immune){o.on=false;r.hurt(o.from?.p??o.p);continue}
            }
         }
         const y=r.floor.land(o.p.x,o.p.z,o.p.y+.5)
         if(o.p.y<=y){o.p.y=y;o.v.set(0,0,0);o.lying=0;if(y<3)o.on=false}
         if(o.age>5&&o.lying<0)o.on=false
      }
   }
}
