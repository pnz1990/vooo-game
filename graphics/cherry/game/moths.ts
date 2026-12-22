import {V,clamp,damp,smooth,wrap} from '../../src/math'
import type {Foe} from './foes'
import type {Hopper} from './places'
import type {Run} from './run'

export const stare=.66
export type Flight='drift'|'stare'|'swoop'|'climb'|'tossed'
const goal=new V(),line=new V()

// Dusk Moth. It dances round a light of its own, and takes anybody who
// carries one for a rival. It stares first, so there is always time to
// raise the shield, to sling a pebble, or to step out of its way.
export class Moth implements Foe{
   readonly p:V
   readonly lift=-.5
   readonly heart=0
   yaw=0
   hit=-1
   mood:Flight='drift'
   clock=0
   phase:number
   // How fast the wings beat, and how far it leans into its flight.
   beat=1
   bank=0
   // Once the great flower is awake there is light enough for everybody.
   peace=false
   private from=new V()
   private to=new V()
   private knock=new V()
   private span=.6
   constructor(readonly def:Hopper,index:number){
      this.p=def.at.clone()
      this.phase=index*1.9
   }
   get away(){return this.mood==='tossed'}
   calm(){
      if(this.hit>=0)return
      this.p.copy(this.def.at);this.mood='drift';this.clock=0
   }
   bop(){this.hit=0}
   pop(){if(this.hit<0)this.hit=0}
   toss(from:V){
      this.knock.subVectors(this.p,from).setY(0)
      if(this.knock.lengthSq()<.001)this.knock.set(1,0,0)
      this.knock.normalize().multiplyScalar(8).setY(3.4)
      this.mood='tossed';this.clock=0
   }
   touch(r:Run){
      r.hurt(this.p,false,2.7)
      this.mood='climb';this.clock=0
   }
   step(r:Run,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const {p,def}=this,h=r.hero
      this.clock+=dt;this.phase+=dt
      goal.copy(h.p).y+=.84
      this.peace=r.journal.flags.has('bloom')
      if(this.peace&&(this.mood==='stare'||this.mood==='swoop')){this.mood='climb';this.clock=0}
      const free=!r.down&&!r.spill&&!r.trail.busy&&!h.immune&&!this.peace
      const face=(x:number,z:number,k:number)=>{const d=clamp(wrap(Math.atan2(x,z)-this.yaw),-dt*k,dt*k);this.yaw+=d;this.bank=damp(this.bank,-d/dt*.09,6,dt)}
      if(this.mood==='tossed'){
         this.knock.y-=9*dt;this.knock.multiplyScalar(Math.exp(-dt*2.4))
         p.addScaledVector(this.knock,dt);this.beat=0
         if(this.clock>.55){r.kills++;r.cue('pebbleHit',p);this.pop()}
         return
      }
      if(this.mood==='stare'){
         face(goal.x-p.x,goal.z-p.z,11)
         p.y+=dt*.55*(1-this.clock/stare)
         this.beat=2.3
         if(this.clock<stare)return
         // Where he will be, more or less. Anybody who moves is missed.
         this.from.copy(p);this.to.copy(goal).addScaledVector(h.v,.16)
         this.span=clamp(p.distanceTo(this.to)/7.4,.42,1)
         this.mood='swoop';this.clock=0;r.cue('swing',p)
         return
      }
      if(this.mood==='swoop'){
         const f=this.clock/this.span,past=Math.max(0,f-1)
         line.subVectors(this.to,this.from)
         p.copy(this.from).addScaledVector(line,f)
         p.y+=-.5*Math.sin(Math.PI*clamp(f))+past*past*2.4+past*1.2
         face(line.x,line.z,14);this.beat=f<.8?.35:1.7
         if(f>1.5){this.mood='climb';this.clock=0}
         return
      }
      const a=this.phase*.9,R=def.roam*(this.peace?1.7:1)
      line.set(def.at.x+Math.cos(a)*R,def.at.y+.34*Math.sin(a*2.3),def.at.z+Math.sin(a)*R)
      const k=this.mood==='climb'?1.5:3
      const x=p.x,z=p.z
      p.x=damp(p.x,line.x,k,dt);p.y=damp(p.y,line.y,k,dt);p.z=damp(p.z,line.z,k,dt)
      this.beat=damp(this.beat,1,4,dt)
      const d=goal.distanceTo(p),near=free&&d<6.6&&d>1.1&&goal.distanceTo(def.at)<R+7.4
      if(near)face(goal.x-p.x,goal.z-p.z,6);else face(p.x-x,p.z-z,5)
      if(this.mood==='climb'){if(this.clock>1.5)this.mood='drift';return}
      if(!near||this.clock<1.1)return
      // Not through rock.
      line.subVectors(goal,p).multiplyScalar(1/d)
      if(r.floor.rock?.hit(p,line,d-.4)){this.clock=.6;return}
      this.mood='stare';this.clock=0;r.cue('tick',p)
   }
   // Seen from far off it is only a glow. It flares before it comes.
   get glow(){return this.mood==='stare'?1+.8*smooth(0,.3,this.clock):this.peace?1.45:1}
}
