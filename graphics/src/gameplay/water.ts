import {clamp,damp,type V} from '../math'
import type {Orders,Player} from './player'

// Water that one can swim in. Where an island gives him a sea (`hero.sea`), deep water is no fall any more: he floats with
// his head out, dives while the guard button is held, comes up while the jump button is held, and hangs in between when he
// lets go. With the Anchor Hammer in his hand he sinks and walks about on the ground down there, and no current moves him.
export interface Waters{
   /** How high the water stands there; nothing where there is none. */
   level(x:number,z:number):number|undefined
   /** Where it flows, in metres a second. */
   flow?(p:V,out:V):V
}
/** How deep he stands in it before he swims, and how far below the surface his feet hang then. */
export const deep=1.04,hangs=.98
export const paddle={speed:3.5,dash:5.5,soft:1.6,climb:3.0,hold:2.6} as const
export type Swims=0|1|2
/** One step of swimming. True if he swam: then there is nothing left to do for his legs. */
export function swimming(h:Player,dt:number,o:Orders,drift:V):boolean{
   const {p,v,floor}=h,top=h.sea?.level(p.x,p.z)
   h.wet=top===undefined?0:clamp((top-p.y)/1.5)
   if(top===undefined||top-p.y<=0){if(h.swim)leave(h);return false}
   const depth=top-p.y,ground=floor.surface(p.x,p.z,p.y+.125)
   if(h.heavy){if(h.swim)leave(h);return false}
   if(!h.swim){
      // On his way out of it, or standing: not yet.
      if(depth<deep||v.y>0&&h.liftAge<.45&&!h.grounded||h.grounded&&ground>=p.y-.13&&depth<deep+.02)return false
      if(!h.grounded&&v.y<-3)h.event('dive')
      h.swim=depth>1.5?2:1;h.grounded=false;h.guard=false;h.deed=undefined;h.shove=undefined;h.hops=0;h.air=0;h.launch='land';h.liftAge=1
   }
   h.stun=Math.max(0,h.stun-dt);h.immune=Math.max(0,h.immune-dt);h.liftAge+=dt;h.touchdown+=dt;h.brace=damp(h.brace,0,14,dt);h.bashAge=1;h.guard=false
   const at=top-hangs,up=o.hold?1:0,down=o.guard?1:0,afloat=p.y>at-.10
   if(afloat&&!down&&o.jump&&!h.stun){
      // Out with him, as high as a jump from the ground.
      p.y=Math.max(p.y,at);leave(h);h.leap('jump',7.3);h.hops=1;return false
   }
   const want=h.stun?0:Math.min(1,Math.hypot(o.east,o.north)),speed=o.dash?paddle.dash:o.soft?paddle.soft:paddle.speed,k=want?speed/Math.max(1,Math.hypot(o.east,o.north)):0
   drift.set(0,0,0);h.sea!.flow?.(p,drift)
   v.x=damp(v.x,o.east*k+drift.x,want?paddle.hold+.6:paddle.hold,dt);v.z=damp(v.z,-o.north*k+drift.z,want?paddle.hold+.6:paddle.hold,dt)
   const lift=(up-down)*paddle.climb*(o.dash?1.35:1)+drift.y
   // At the top the water holds him; below he hangs where he is.
   if(!down&&p.y>at-.42&&drift.y>-.5)v.y=damp(v.y,clamp((at+.035*Math.sin(h.liftAge*2.1)-p.y)*5,-2,2.4),7,dt)
   else v.y=damp(v.y,lift,v.y<-6?5:3.4,dt)
   if(want>.014){const a=Math.atan2(o.east,-o.north)-h.yaw,d=Math.atan2(Math.sin(a),Math.cos(a)),was=h.yaw;h.yaw+=clamp(d*(1-Math.exp(-8*dt)),-7*dt,7*dt);h.spin=damp(h.spin,(h.yaw-was)/dt,12,dt)}else h.spin=damp(h.spin,0,8,dt)
   floor.move(p,(v.x+h.push.x)*dt,(v.z+h.push.z)*dt);h.push.multiplyScalar(Math.exp(-5*dt))
   const cap=floor.ceiling?.(p.x,p.z,p.y)??Infinity
   p.y+=v.y*dt
   if(p.y>cap-1.1&&v.y>0){p.y=cap-1.1;v.y=0}
   const bed=floor.surface(p.x,p.z,p.y+.125)
   if(p.y<bed){p.y=bed;if(v.y<0)v.y=0}
   floor.resolve?.(p,h.last)
   h.stride=Math.hypot(p.x-h.last.x,p.z-h.last.z);h.pace=damp(h.pace,Math.min(speed*1.3,h.stride/dt),12,dt);h.calm=0
   h.stroke+=dt*(1.2+.62*Math.min(6,Math.hypot(h.pace,v.y)))
   h.swim=top-p.y>1.5?2:1
   // Ground under his feet again, and his head well out of it.
   if(p.y<=bed+.02&&top-p.y<deep-.06){leave(h);h.grounded=true;h.stood=p.y;v.y=0}
   return true
}
function leave(h:Player){h.swim=0;h.air=0;h.liftAge=1;h.launch='land'}
