import {V,clamp,damp,smooth,wrap} from '../../src/math'
import type {Foe} from './foes'
import type {Hopper} from './places'
import type {Run} from './run'

// Silk Swinger. A plump caterpillar on a thread of its own. It hangs up in
// the blossom until somebody walks by underneath, lets itself down to have a
// look, and swings across the bough like the weight of a clock. A pebble cuts
// the thread. From above it is as good as a trampoline.
export type Hang='curl'|'drop'|'swing'|'reel'|'tossed'
export const beat=2.3
export class Silk implements Foe{
   readonly p:V
   readonly lift=-.42
   readonly heart=0
   readonly peace=false
   yaw=0
   hit=-1
   mood:Hang='curl'
   clock=0
   // How much thread is out, and how far and how fast it swings.
   out=.9
   angle=0
   spin=0
   private knock=new V()
   // The way across the bough. `turn` says where the bough goes.
   readonly across:V
   constructor(readonly def:Hopper,index:number){
      this.p=def.at.clone();this.p.y-=.9
      const a=(def.turn??0)+Math.PI/2
      this.across=new V(Math.sin(a),0,-Math.cos(a))
      this.clock=index*.7
   }
   get away(){return this.mood==='tossed'||this.mood==='curl'&&this.out<1.4}
   get anchor(){return this.def.at}
   calm(){if(this.hit>=0)return;this.mood='curl';this.clock=0;this.out=.9;this.angle=this.spin=0;this.hang()}
   bop(r:Run){this.spin*=.2;this.hit=0;r.cue('boing',this.p)}
   pop(r:Run){if(this.hit<0){this.hit=0;r.cue('webBurn',this.p)}}
   toss(from:V){
      this.knock.subVectors(this.p,from).setY(0)
      if(this.knock.lengthSq()<.001)this.knock.copy(this.across)
      this.knock.normalize().multiplyScalar(7).setY(3)
      this.mood='tossed';this.clock=0
   }
   touch(r:Run){r.hurt(this.p,false,3.4);this.mood='reel';this.clock=0}
   private hang(){this.p.copy(this.def.at).addScaledVector(this.across,Math.sin(this.angle)*this.out);this.p.y=this.def.at.y-Math.cos(this.angle)*this.out}
   step(r:Run,dt:number){
      const {p,def}=this,h=r.hero
      this.clock+=dt
      if(this.hit>=0){
         // Down it goes, and rolls away over the edge.
         this.hit+=dt
         this.knock.y=Math.max(-15,this.knock.y-15*dt)
         p.addScaledVector(this.knock,dt)
         return
      }
      if(this.mood==='tossed'){
         this.knock.y-=9*dt;p.addScaledVector(this.knock,dt)
         if(this.clock>.5){r.kills++;r.cue('pebbleHit',p);this.pop(r)}
         return
      }
      const dx=h.p.x-def.at.x,dz=h.p.z-def.at.z,d=Math.hypot(dx,dz),free=!r.down&&!r.spill&&!r.trail.busy
      const near=free&&d<7.6&&h.p.y<def.at.y&&h.p.y>def.at.y-def.roam-2.6
      if(this.mood==='curl'){
         this.out=damp(this.out,.9,2,dt);this.angle=damp(this.angle,0,2,dt);this.spin=0
         if(near&&this.clock>.8){this.mood='drop';this.clock=0;r.cue('slip',p)}
      }else if(this.mood==='drop'){
         const f=smooth(0,.85,this.clock)
         this.out=.9+(def.roam-.9)*f
         this.angle=.12*Math.sin(this.clock*5)*f
         if(this.clock>1.05){this.mood='swing';this.clock=0;this.spin=1.1}
      }else if(this.mood==='swing'){
         // A clock's weight that is pushed on a little at every pass.
         const w=2*Math.PI/beat,most=clamp(1.75/def.roam,.2,.62)
         this.spin+=-this.angle*w*w*dt
         const size=Math.hypot(this.angle,this.spin/w)
         if(size>.01){const k=1+(most-size)*1.4*dt/Math.max(.1,size);this.spin*=k;this.angle*=k}
         this.angle+=this.spin*dt
         this.out=damp(this.out,def.roam,4,dt)
         if(!near&&d>9.5){this.mood='reel';this.clock=0}
      }else{
         // Back up into the blossom.
         this.out=damp(this.out,.9,1.8,dt);this.angle*=Math.exp(-dt*1.6)
         if(this.clock>2.4){this.mood='curl';this.clock=0}
      }
      this.hang()
      const goal=near?Math.atan2(h.p.x-p.x,h.p.z-p.z):this.yaw+.2
      this.yaw+=clamp(wrap(goal-this.yaw),-dt*3,dt*3)
   }
}
