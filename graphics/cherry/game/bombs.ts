import {V,clamp,smooth,wrap} from '../../src/math'
import type {Foe} from './foes'
import type {Hopper} from './places'
import type {Run} from './run'

export type Mood='doze'|'spot'|'hop'|'rest'|'tossed'
export const hopTime=.46,blast=1.75

// Cherry Bomb. It dozes until somebody walks by, jumps with fright, and
// then hops straight at them. It is only a danger to who it touches. From
// above it is a cushion, and a pebble sets it off where it stands.
export class Bomb implements Foe{
   readonly p:V
   readonly heart=.42
   readonly peace=false
   yaw:number
   phase:number
   // Seconds since it was dealt with. `boom` tells a burst from a bop.
   hit=-1
   boom=false
   knock=new V()
   mood:Mood='doze'
   clock=0
   lift=0
   hops=0
   private from=new V()
   private to=new V()
   constructor(readonly def:Hopper,index:number){
      this.p=def.at.clone()
      this.phase=index*2.31
      this.yaw=index*1.9
   }
   get away(){return this.mood==='tossed'}
   touch(r:Run){this.burst(r)}
   pop(r:Run){this.burst(r,true)}
   calm(){
      if(this.hit>=0)return
      this.p.copy(this.def.at);this.mood='doze';this.clock=.8;this.lift=0
   }
   bop(){this.hit=0;this.boom=false}
   burst(r:Run,quiet=false){
      if(this.hit>=0)return
      this.hit=0;this.boom=true
      r.cue('explode',this.p)
      // One sets off the next, and whoever stands too close gets singed.
      for(const e of r.bombs)if(e!==this&&e.hit<0&&e.p.distanceTo(this.p)<blast+.5){e.burst(r,quiet);if(quiet)r.kills++}
      if(!quiet||r.hero.p.distanceTo(this.p)<1.05)if(r.hero.p.distanceTo(this.p)<blast&&!r.hero.guard)r.hurt(this.p)
   }
   // Knocked away by the shield. It goes off where it comes down.
   toss(from:V){
      this.knock.subVectors(this.p,from).setY(0)
      if(this.knock.lengthSq()<.001)this.knock.set(1,0,0)
      this.knock.normalize().multiplyScalar(3.4)
      this.from.copy(this.p);this.mood='tossed';this.clock=0
   }
   // The next hop must land on the isle it lives on.
   private ground(r:Run,x:number,z:number){
      const y=r.floor.land(x,z,this.p.y+.8)
      return Math.abs(y-this.p.y)<.75&&r.floor.firm(x,z,y,.75)?y:undefined
   }
   private aim(r:Run,gx:number,gz:number,far:number){
      const dx=gx-this.p.x,dz=gz-this.p.z,d=Math.hypot(dx,dz)
      if(d<.05)return false
      const l=Math.min(far,d)
      for(const turn of [0,.6,-.6]){
         const c=Math.cos(turn),s=Math.sin(turn),x=this.p.x+(dx*c-dz*s)/d*l,z=this.p.z+(dz*c+dx*s)/d*l,y=this.ground(r,x,z)
         if(y===undefined)continue
         this.from.copy(this.p);this.to.set(x,y,z)
         return true
      }
      return false
   }
   step(r:Run,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const {p,def}=this,h=r.hero
      const dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz),home=Math.hypot(p.x-def.at.x,p.z-def.at.z)
      const free=!r.down&&!r.spill&&!r.trail.busy&&!h.immune
      const near=free&&d<6.6&&Math.abs(h.p.y-p.y)<1.7&&Math.hypot(h.p.x-def.at.x,h.p.z-def.at.z)<def.roam+4.4
      this.clock+=dt;this.phase+=dt
      const face=(x:number,z:number,k:number)=>{this.yaw+=clamp(wrap(Math.atan2(x,z)-this.yaw),-dt*k,dt*k)}
      if(this.mood==='tossed'){
         const f=clamp(this.clock/.46)
         p.copy(this.from).addScaledVector(this.knock,f);this.lift=1.15*4*f*(1-f)
         p.y=Math.max(p.y,r.floor.land(p.x,p.z,this.from.y+.9))
         if(f>=1){this.lift=0;r.kills++;this.burst(r,true)}
         return
      }
      if(this.mood==='doze'){
         this.lift=0
         if(near&&this.clock>.5){this.mood='spot';this.clock=0;r.cue('uiMove',p)}
         else if(home>.4&&this.clock>1.1&&this.aim(r,def.at.x,def.at.z,1)){this.mood='hop';this.clock=0}
         return
      }
      if(this.mood==='spot'){
         face(dx,dz,13)
         const f=clamp(this.clock/.44)
         this.lift=.5*4*f*(1-f)
         if(f>=1){this.mood='rest';this.clock=.1;this.lift=0}
         return
      }
      if(this.mood==='rest'){
         face(dx,dz,8)
         if(this.clock<.24)return
         if(!near){this.mood='doze';this.clock=0;return}
         if(this.aim(r,h.p.x,h.p.z,1.34)){this.mood='hop';this.clock=0;this.hops++;r.cue('land',p)}
         else this.clock=-.3
         return
      }
      const f=clamp(this.clock/hopTime)
      p.lerpVectors(this.from,this.to,f);this.lift=.62*4*f*(1-f)
      face(this.to.x-this.from.x,this.to.z-this.from.z,9)
      if(f>=1){this.mood=near?'rest':'doze';this.clock=0;this.lift=0}
   }
   // Swells a little before each hop, for the eye and for the sound.
   get squash(){return this.mood==='rest'?.13*smooth(.04,.22,this.clock):this.mood==='hop'?-.12*Math.sin(Math.PI*clamp(this.clock/hopTime)):0}
}
