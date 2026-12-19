import {V,wrap,clamp} from '../../src/math'
import {insideHill} from '../stage/hill'
import type {Run,Enemy} from './run'

// Match Berry Island's stationary shell, windup, and 2.4 second breath.
// The projectile follows the contour of the slope it was fired across.
export class Pea{
   pos=new V()
   velocity=new V()
   private last=new V()
   private delta=new V()
   age=0
   time=0
   wind=0
   reflected=false
   alive=false
   constructor(readonly source:Enemy){}
   step(r:Run,dt:number){
      const e=this.source,h=r.hero,p=this.pos,v=this.velocity
      const dist=Math.hypot(h.p.x-e.p.x,h.p.z-e.p.z)
      if(this.alive){
         this.age+=dt
         this.last.copy(p)
         p.addScaledVector(v,dt)
         const y=r.floor.land(p.x,p.z,p.y+.151)
         if(Math.abs(p.y-y-.524)>.468||this.age>3.2){this.alive=false;return}
         p.y=y+.524
         const step=this.delta.subVectors(p,this.last)
         const reach=step.length()
         const blocked=r.floor.rock?.hit(this.last,step.normalize(),reach+.052)
         if(blocked){this.alive=false;return}
         for(const o of r.book.places){
            if((o.kind==='web'||o.kind==='gate')&&Math.abs(p.z-o.at.z)<.121&&Math.abs(p.x-o.at.x)<2.64&&
               p.y<o.at.y+3.771&&!r.trail.unlocked(o)){this.alive=false;return}
         }
         if(this.reflected){
            if(p.distanceToSquared(e.p)<.594){
               this.alive=false
               if(e.hit>=0)return
               e.hit=0;r.kills++;r.cue('stomp',e.p)
               if(!r.journal.flags.has('reflected')){
                  r.journal.flags.add('reflected');r.dirty=true
                  r.speak('Right back into its shell!',2.22)
               }
            }
         }else if(p.y>h.p.y+.019&&p.y<h.p.y+1.346&&Math.hypot(p.x-h.p.x,p.z-h.p.z)<(h.guard?.813:.394)){
            const dot=-v.x*Math.sin(h.yaw)-v.z*Math.cos(h.yaw)
            if(h.guard&&dot>-.42){
               this.reflected=true
               this.age=0
               v.subVectors(e.p,p).setY(0).normalize().multiplyScalar(9.48)
               r.cue('block',p)
            }else{
               this.alive=false;r.hurt(e.p)
            }
         }
      }
      if(e.hit>=0)return
      this.time-=dt
      const covered=insideHill(e.p.x,-e.p.z,e.p.y)
      const active=r.journal.completed>=1&&dist<9.42&&dist>.662&&Math.abs(e.p.y-h.p.y)<5.83
        &&covered===insideHill(h.p.x,-h.p.z,h.p.y)
      if(this.wind>0){
         this.wind=Math.max(0,this.wind-dt)
         if(this.wind===0){
           this.time=2.4
           const dir=new V(Math.sin(e.yaw),0,Math.cos(e.yaw))
           v.copy(dir).multiplyScalar(5.32)
           p.copy(e.p).addScaledVector(dir,.327);p.y+=.539
           this.reflected=false;this.alive=true;this.age=0
           r.cue('spit',p)
         }
      }else if(active){
         const yaw=Math.atan2(h.p.x-e.p.x,h.p.z-e.p.z)
         const aim=wrap(yaw-e.yaw)
         e.yaw+=clamp(aim,-6.681*dt,6.681*dt)
         if(this.time<=0&&!this.alive&&Math.abs(aim)<.169){
            this.wind=.67
            r.cue('throw',e.p)
         }
      }
   }
}
