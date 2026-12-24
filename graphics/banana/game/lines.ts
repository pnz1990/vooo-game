import {V,clamp,damp,wrap} from '../../src/math'
import type {Orders} from '../../src/gameplay/player'
import type {Place} from './places'
import type {Run} from './run'

// Lines strung over the harbour. He hangs from a trolley and slides down.
// They only go down, so they are ways back, and rides.
export const drop=2.02,swift=14.5
export interface Slide{o:Place;at:number;long:number;v:number;age:number}
// The rope sags. Where it is, `f` of the way along.
export function rope(o:Place,f:number,out=new V()){
   const a=o.at,b=o.to!
   out.lerpVectors(a,b,f).y+=drop+.35-.022*a.distanceTo(b)*4*f*(1-f)
   return out
}
const way=new V(),was=new V()
export class Lines{
   ride?:Slide
   // Each trolley waits at the top, and rolls back there by itself.
   readonly rest=new Map<string,number>()
   constructor(readonly r:Run){}
   reset(){this.ride=undefined}
   ready(o:Place){return !this.ride&&(this.rest.get(o.id)??0)<.02}
   take(o:Place){
      const {r}=this,h=r.hero
      this.ride={o,at:0,long:o.at.distanceTo(o.to!),v:0,age:0}
      h.guard=false;r.cue('guard',o.at);r.cue('swing',h.p)
   }
   step(dt:number,orders:Orders):boolean{
      for(const [id,f] of this.rest)if(this.ride?.o.id!==id)this.rest.set(id,Math.max(0,f-dt*.4))
      const s=this.ride
      if(!s)return false
      const {r}=this,h=r.hero
      s.age+=dt
      s.v=damp(s.v,swift*(1-.72*clamp((s.at/s.long-.84)/.16)),s.age<.3?.6:1.15,dt)
      s.at=Math.min(s.long,s.at+s.v*dt);this.rest.set(s.o.id,s.at/s.long)
      was.copy(h.p);h.last.copy(h.p)
      const f=s.at/s.long
      rope(s.o,f,h.p).y-=drop
      if(s.age<.22)h.p.lerpVectors(was,h.p,clamp(s.age/.22*.5+.15))
      way.subVectors(s.o.to!,s.o.at)
      h.yaw+=wrap(Math.atan2(way.x,way.z)-h.yaw)*(1-Math.exp(-dt*7))
      h.v.subVectors(h.p,was).multiplyScalar(1/dt);h.grounded=false;h.immune=Math.max(h.immune,.4);h.stride=0;h.pace*=.9;h.liftAge+=dt
      if(Math.floor(s.at/2.6)!==Math.floor((s.at-s.v*dt)/2.6))r.cue('tick',h.p)
      const ground=r.floor.land(h.p.x,h.p.z,h.p.y+.3)
      if(f<1&&!(orders.jump&&s.age>.4)&&!(f>.9&&h.p.y-ground<.12))return true
      // Off at the end, or wherever he lets go.
      const leap=orders.jump&&f<1
      this.ride=undefined;orders.jump=false
      h.v.multiplyScalar(.45);h.hops=1;h.launch='jump';h.air=0;h.v.y=leap?5.4:Math.min(h.v.y,0)
      if(leap)r.cue('jump',h.p)
      return true
   }
}
