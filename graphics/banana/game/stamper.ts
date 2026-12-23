import {V,clamp,smooth,wrap} from '../../src/math'
import type {Label} from '../stage/tower'
import type {Guard} from './places'
import type {Foe} from './patrol'
import type {Run} from './run'

// A stamp that got tired of waiting for parcels and goes looking for them. It
// means no harm and takes no heart. It only wants everything to have its
// label, and it does not ask which. Knocked over it lies there for a while,
// gets up, and goes on.
export type StamperMood='walk'|'spot'|'leap'|'proud'|'down'
export const crouch=.5,flight=.58,lies=3.2,arc=1.5,sight=6.6
export class Stamper implements Foe{
   readonly p:V
   readonly heart=.75
   readonly hit=-1
   yaw=0;walked=0;lift=0;clock=0
   mood:StamperMood='walk'
   readonly mark:Label
   // He wears its label already: nothing left to do.
   peace=false
   // How long ago it last put its foot down on something.
   struck=9
   private way=1
   private readonly from=new V();private readonly to=new V()
   constructor(readonly def:Guard,index:number){
      this.mark=def.stamp!
      this.p=def.from.clone().lerp(def.to,(.3+index*.43)%1)
      this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
   }
   get away(){return this.mood==='down'}
   calm(wait=0){this.mood='walk';this.clock=-wait;this.lift=0}
   touch(){/* It is only a stamp. */}
   private fall(){if(this.mood==='down')return;this.p.y=this.floor;this.mood='down';this.clock=0;this.lift=0}
   private floor=0
   bop(r:Run){r.cue('boing',this.p);this.fall()}
   pop(r:Run){r.cue('pebbleTink',this.p);this.fall()}
   split(r:Run){r.cue('block',this.p);this.fall()}
   toss(){this.fall()}
   private face(x:number,z:number,k:number,dt:number){this.yaw+=clamp(wrap(Math.atan2(x,z)-this.yaw),-dt*k,dt*k)}
   private fits(x:number,z:number,r:Run){
      const [x0,x1,n0,n1]=this.def.room!
      return x>x0&&x<x1&&-z>n0&&-z<n1&&Math.abs(r.floor.land(x,z,this.p.y+.4)-this.p.y)<.3
   }
   step(r:Run,dt:number){
      const {p,def}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      this.clock+=dt;this.struck+=dt
      if(this.mood!=='leap')this.floor=p.y
      this.peace=r.trail.tower.label===this.mark&&this.mood!=='leap'
      const near=!this.peace&&!r.down&&!r.spill&&!r.trail.busy&&d<sight&&Math.abs(h.p.y-p.y)<1.6
      if(this.mood==='down'){if(this.clock>lies){this.mood='walk';this.clock=0;r.cue('tick',p)}return}
      if(this.mood==='walk'){
         if(near&&this.clock>.7){this.mood='spot';this.clock=0;r.cue('uiMove',p);return}
         // It hops from one foot to the same foot.
         const to=this.way>0?def.to:def.from,x=to.x-p.x,z=to.z-p.z,l=Math.hypot(x,z)
         if(l<.1){this.way=-this.way;return}
         this.face(x,z,6,dt)
         const s=Math.min(l,1.25*dt);p.x+=x/l*s;p.z+=z/l*s;this.walked+=s
         this.lift=.17*Math.abs(Math.sin(this.walked*4.4))
         return
      }
      if(this.mood==='spot'){
         this.face(dx,dz,12,dt);this.lift=0
         if(this.clock<crouch)return
         // Where he will be, as far as its legs and its loft reach.
         const lead=.3,tx=dx+h.v.x*lead,tz=dz+h.v.z*lead,l=Math.hypot(tx,tz)||1
         let far=Math.min(l,4.3)
         while(far>.3&&!this.fits(p.x+tx/l*far,p.z+tz/l*far,r))far-=.35
         if(far<=.3){this.mood='walk';this.clock=-.6;return}
         this.from.copy(p);this.to.set(p.x+tx/l*far,p.y,p.z+tz/l*far)
         this.mood='leap';this.clock=0;r.cue('jump',p)
         return
      }
      if(this.mood==='leap'){
         const f=clamp(this.clock/flight)
         p.lerpVectors(this.from,this.to,f);this.lift=arc*4*f*(1-f)
         this.face(this.to.x-this.from.x,this.to.z-this.from.z,10,dt)
         if(f<1)return
         this.lift=0;this.mood='proud';this.clock=0;this.struck=0;r.cue('thud',p)
         if(r.trail.busy||r.down||r.spill||h.immune||d>.86||h.p.y>p.y+.9||h.p.y<p.y-.6)return
         const front=(p.x-h.p.x)*Math.sin(h.yaw)+(p.z-h.p.z)*Math.cos(h.yaw)
         if(h.guard&&(front>-.1||d<.3)){r.cue('block',p);this.fall();return}
         r.trail.tower.stamped(this.mark,p)
         return
      }
      // It looks at what it has done, and is pleased.
      this.face(dx,dz,5,dt)
      if(this.clock>1.25){this.mood='walk';this.clock=-.4}
   }
   // For the eye: how far it crouches, and how far it lies on its side.
   get low(){return this.mood==='spot'?smooth(.05,crouch,this.clock):this.mood==='proud'?smooth(.22,0,this.clock):0}
   get lying(){return this.mood==='down'?smooth(0,.22,this.clock)*smooth(lies,lies-.4,this.clock):0}
}
