import {V,clamp,smooth,wrap} from '../../src/math'
import type {Guard} from './places'
import type {Foe} from './patrol'
import type {Run} from './run'

// A banana that has put itself in a tin, because it is safe in there. Nothing
// that is thrown at it or lands on it gets through. It pulls in its legs, lies
// down and rolls, and then it is dizzy. A thorn opens it like a tin-opener,
// and without its tin it is not brave at all.
export type TinMood='walk'|'spot'|'tuck'|'roll'|'dizzy'|'flee'
export const tuck=.62,dazed=2.3,speed=6.4
export class Tin implements Foe{
   readonly p:V
   readonly heart=.7
   asleep=false
   dozed=0
   get peace(){return this.asleep}
   readonly hard=true
   yaw=0;walked=0;hit=-1;lift=0
   mood:TinMood='walk'
   clock=0
   // Out of its tin, and since when.
   bare=false
   opened=9
   // How far it has rolled, for the label, and where the open tin lies.
   rolled=0
   readonly left=new V()
   leftYaw=0
   private way=1
   private readonly run=new V()
   private readonly line:V
   private readonly long:number
   constructor(readonly def:Guard,index:number){
      this.p=def.from.clone().lerp(def.to,(.2+index*.41)%1)
      this.line=def.to.clone().sub(def.from);this.long=this.line.length();this.line.multiplyScalar(1/this.long)
      this.yaw=Math.atan2(this.line.x,this.line.z)
   }
   get away(){return false}
   calm(wait=0){if(this.hit>=0&&this.hit<3)return;this.mood=this.bare?'flee':'walk';this.clock=-wait;this.lift=0}
   touch(r:Run){if(!this.bare&&this.mood!=='dizzy')r.hurt(this.p,false,this.mood==='roll'?7.6:5.6)}
   // It rings like a bell, and whoever jumped on it flies on.
   bop(r:Run){
      if(this.bare){this.hit=0;r.peels.drop(this.p);return}
      r.cue('block',this.p);this.daze()
      if(!r.journal.carries('sword'))r.trail.once('tin','It sits in a tin! Nothing gets through that. We need something sharp.',4.6);else r.trail.once('tin2','Jumping does not open it. Cut it open! [shoot], close by.',4.6)
   }
   pop(r:Run){if(this.hit>=0)return;if(this.bare){this.hit=0;r.peels.drop(this.p)}else{r.cue('pebbleTink',this.p);if(this.mood==='walk')this.wake()}}
   private wake(){this.mood='spot';this.clock=0}
   private daze(){this.mood='dizzy';this.clock=0;this.lift=0}
   toss(from:V){
      if(this.bare)return
      this.run.subVectors(this.p,from).setY(0).normalize().multiplyScalar(3.4);this.daze()
   }
   split(r:Run,from:V){
      if(this.hit>=0)return
      if(this.bare){if(this.opened>.3){this.hit=0;r.peels.drop(this.p)}return}
      this.bare=true;this.opened=0;this.mood='flee';this.clock=0;this.lift=0
      this.left.copy(this.p);this.leftYaw=this.yaw
      this.run.subVectors(this.p,from).setY(0).normalize()
      r.cue('gate',this.p);r.cue('boing',this.p)
      r.trail.once('bare','Look at it run!',2.4)
   }
   private face(x:number,z:number,k:number,dt:number){this.yaw+=clamp(wrap(Math.atan2(x,z)-this.yaw),-dt*k,dt*k)}
   // One step, if there is a floor for it and nothing in the way.
   private step_(x:number,z:number,r:Run){
      const l=Math.hypot(x,z)
      if(l<1e-6)return true
      const p=this.p,ax=p.x+x+x/l*.42,az=p.z+z+z/l*.42
      if(Math.abs(r.floor.land(ax,az,p.y+.3)-p.y)>.3)return false
      this.probe.set(ax,p.y,az)
      if(r.floor.blocked(this.probe))return false
      p.x+=x;p.z+=z;p.y=r.floor.land(p.x,p.z,p.y+.3);this.walked+=l
      return true
   }
   private probe=new V()
   step(r:Run,dt:number){
      this.opened+=dt
      if(this.hit>=0){this.hit+=dt;return}
      // At night it shuts the lid and lies down where it is.
      this.dozed=clamp(this.dozed+(this.asleep&&!this.bare?dt/1.1:-dt/.6))
      if(this.dozed>.02){this.mood='walk';this.clock=0;this.lift=0;return}
      const {p,def}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      this.clock+=dt
      const free=!r.down&&!r.spill&&!r.trail.busy,near=free&&d<8&&Math.abs(h.p.y-p.y)<1.4&&h.immune<1.2
      if(this.mood==='walk'){
         if(near&&this.clock>.5){this.wake();r.cue('uiMove',p);return}
         const to=this.way>0?def.to:def.from,x=to.x-p.x,z=to.z-p.z,l=Math.hypot(x,z)
         if(l<.08){this.way=-this.way;return}
         this.face(x,z,6,dt)
         const s=Math.min(l,1*dt)
         if(!this.step_(x/l*s,z/l*s,r))this.way=-this.way
         return
      }
      if(this.mood==='spot'){
         this.face(dx,dz,12,dt)
         const f=clamp(this.clock/.4)
         this.lift=.26*4*f*(1-f)
         if(f>=1){this.lift=0;this.mood='tuck';this.clock=0;r.cue('uiMove',p)}
         return
      }
      if(this.mood==='tuck'){
         if(this.clock<tuck*.7)this.face(dx,dz,9,dt)
         if(this.clock<tuck)return
         this.run.set(Math.sin(this.yaw),0,Math.cos(this.yaw)).multiplyScalar(speed)
         this.mood='roll';this.clock=0;r.cue('grind',p)
         return
      }
      if(this.mood==='roll'){
         const v=speed*smooth(0,.18,this.clock)*smooth(1.55,1.2,this.clock)
         this.rolled+=v*dt
         if(this.clock>1.5||!this.step_(this.run.x/speed*v*dt,this.run.z/speed*v*dt,r)){if(this.clock<1.4)r.cue('thud',p);this.run.multiplyScalar(-.25);this.daze()}
         return
      }
      if(this.mood==='dizzy'){
         const v=Math.exp(-this.clock*5)
         if(v>.02)this.step_(this.run.x*v*dt,this.run.z*v*dt,r)
         if(this.clock>dazed){this.mood='walk';this.clock=0}
         return
      }
      // Without its tin it only wants to get away from him.
      if(this.clock<.35){this.lift=.5*4*(this.clock/.35)*(1-this.clock/.35);return}
      this.lift=0
      if(d>9||!free){this.face(dx,dz,4,dt);return}
      const run=this.flee.set(-dx/d,0,-dz/d)
      for(const g of [0,.6,-.6,1.2,-1.2,1.9,-1.9]){
         const c=Math.cos(g),s=Math.sin(g),x=run.x*c-run.z*s,z=run.x*s+run.z*c
         if(!this.step_(x*3.3*dt,z*3.3*dt,r))continue
         this.face(x,z,10,dt)
         return
      }
      this.face(dx,dz,8,dt)
   }
   private flee=new V()
   // For the eye: how far head and legs are pulled in, and how far it lies.
   get tucked(){return this.dozed?smooth(0,.6,this.dozed):this.mood==='tuck'?smooth(0,tuck*.6,this.clock):this.mood==='roll'?1:this.mood==='dizzy'?smooth(.9,.3,this.clock):0}
   get lying(){return this.dozed?smooth(.35,1,this.dozed):this.mood==='tuck'?smooth(tuck*.35,tuck*.95,this.clock):this.mood==='roll'?1:this.mood==='dizzy'?smooth(.7,.15,this.clock):0}
}
