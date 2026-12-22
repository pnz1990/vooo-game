import {V,clamp,smooth,wrap} from '../../src/math'
import type {Foe} from './foes'
import type {Hopper} from './places'
import type {Run} from './run'

export type Air='perch'|'bow'|'sweep'|'pant'|'tumble'|'dizzy'
export const bowing=.74,sweeping=.3,panting=1.5
// What it sends off: how fast, how long, how wide and how thick.
export const wind={speed:8.6,span:1.3,wide:1.55,deep:.95,push:6.3}
export interface Gust{p:V;way:V;age:number;back:boolean;from:Flurry;spent:number}

// Flurry, the fan sparrow. As round as a dumpling, with a fan as big as
// itself. It means to dance, but nobody has shown it the steps, so it bows
// and sweeps at whoever comes along. The gust hurts nobody. It only takes
// them along, and on a terrace that can be far. A shield stands firm in it,
// and a well-timed push sends it back where it came from.
export class Flurry implements Foe{
   readonly p:V
   readonly heart=.52
   readonly peace=false
   lift=0
   yaw:number
   hit=-1
   mood:Air='perch'
   clock:number
   phase:number
   // How often it has been blown off its own feet.
   spin=0
   private slide=new V()
   constructor(readonly def:Hopper,index:number){
      this.p=def.at.clone();this.yaw=def.turn??0
      this.clock=-index*.4;this.phase=index*1.7
   }
   get away(){return this.mood==='tumble'}
   // How far the fan is raised, and how far it has been swung.
   get raised(){return this.mood==='bow'?smooth(0,.62,this.clock/bowing):this.mood==='sweep'?1-smooth(0,.7,this.clock/sweeping):0}
   get swung(){return this.mood==='sweep'?smooth(0,.6,this.clock/sweeping):this.mood==='pant'?1-smooth(.1,.5,this.clock):0}
   calm(){
      if(this.hit>=0)return
      this.p.copy(this.def.at);this.yaw=this.def.turn??0;this.mood='perch';this.clock=0;this.lift=this.spin=0
   }
   bop(){this.hit=0}
   pop(){this.hit=0}
   touch(r:Run){r.hurt(this.p)}
   // Off its feet and rolling, by a shield or by its own gust.
   toss(from:V,hard=5.4){
      this.slide.subVectors(this.p,from).setY(0)
      if(this.slide.lengthSq()<.001)this.slide.set(1,0,0)
      this.slide.normalize().multiplyScalar(hard)
      this.mood='tumble';this.clock=0
   }
   step(r:Run,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const {p,def}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      const near=!r.down&&!r.spill&&!r.trail.busy&&d<10.5&&Math.abs(h.p.y-p.y)<2.4&&Math.hypot(h.p.x-def.at.x,h.p.z-def.at.z)<def.roam+9
      this.clock+=dt;this.phase+=dt
      const face=(k:number)=>{this.yaw+=clamp(wrap(Math.atan2(dx,dz)-this.yaw),-dt*k,dt*k)}
      if(this.mood==='tumble'){
         const x=p.x+this.slide.x*dt,z=p.z+this.slide.z*dt,y=r.floor.land(x,z,p.y+.7)
         this.slide.multiplyScalar(Math.exp(-dt*2.6))
         this.spin+=dt*(3+this.slide.length()*2.2);this.lift=.34*Math.abs(Math.sin(this.clock*7))*Math.exp(-this.clock*1.6)
         // Over the edge it remembers that it can fly, and is gone.
         if(y<p.y-1.4){this.hit=0;r.kills++;return}
         p.set(x,y,z)
         if(this.clock>1.05){this.mood='dizzy';this.clock=0;this.lift=0}
         return
      }
      if(this.mood==='dizzy'){this.spin*=Math.exp(-dt*7);if(this.clock>2.3){this.mood='perch';this.clock=.2;this.spin=0}return}
      if(this.mood==='perch'){
         if(near)face(5)
         // Small hops on the spot, out of nothing but good spirits.
         this.lift=.13*Math.max(0,Math.sin(this.phase*4.6))*Number(Math.sin(this.phase*.9)>.2)
         if(near&&this.clock>.55&&Math.abs(wrap(Math.atan2(dx,dz)-this.yaw))<.5){this.mood='bow';this.clock=0;this.lift=0;r.cue('uiMove',p)}
         return
      }
      if(this.mood==='bow'){
         // It makes up its mind well before it strikes.
         if(this.clock<bowing*.62)face(7)
         if(this.clock<bowing)return
         this.mood='sweep';this.clock=0
         const way=new V(Math.sin(this.yaw),0,Math.cos(this.yaw))
         r.trail.terraces.gusts.push({p:p.clone().addScaledVector(way,.7),way,age:0,back:false,from:this,spent:-1})
         r.cue('swing',p);r.cue('spit',p)
         return
      }
      if(this.mood==='sweep'){if(this.clock>=sweeping){this.mood='pant';this.clock=0}return}
      if(this.clock>panting){this.mood='perch';this.clock=0}
   }
}
