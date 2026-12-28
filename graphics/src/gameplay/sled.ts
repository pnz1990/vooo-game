import {clamp,smooth,wrap,V as Vector,type V} from '../math'
import type {Orders,Player} from './player'

// The Shield Sled. Whoever sprints down a slope with the shield up sits on it instead: the slope pulls, the stick leans
// him to one side, and a jump takes everything along. It stops where the ground does, or when he lets go of the shield.
// An island says through `floor.glide` how well its ground carries a sled: snow and ice very well, grass so-so.
export const sledTop=17
const need=.10
/** The way down there, and how steep: height lost per metre. */
export function slope(h:Player,out:V){
   const {floor,p}=h,s=.42,l=p.y+.6
   return out.set((floor.surface(p.x-s,p.z,l)-floor.surface(p.x+s,p.z,l))/(2*s),0,(floor.surface(p.x,p.z-s,l)-floor.surface(p.x,p.z+s,l))/(2*s))
}
const down=new Vector()
export function sledding(h:Player,dt:number,o:Orders):boolean{
   const {v,p}=h
   if(!h.sled){
      if(!h.grounded||h.stun||h.swim||h.wet>.2||!o.guard||!o.dash||Math.hypot(o.east,o.north)<.5)return false
      grade(h);const along=down.x*o.east-down.z*o.north
      if(along<need)return false
      h.sled=Math.max(3.4,Math.hypot(v.x,v.z));h.event('sled')
      const k=h.sled/(Math.hypot(o.east,o.north)||1);v.x=o.east*k;v.z=-o.north*k
   }
   // He may be thrown, but he does not let go in the air.
   if(!o.guard&&h.grounded||h.stun||h.wet>.35){h.sled=0;return false}
   if(h.grounded){
      grade(h)
      const steep=Math.hypot(down.x,down.z),glide=h.floor.glide?.(p.x,p.z)??.45
      // A wall is no slope.
      if(steep<1.6){v.x+=down.x*dt*13.5/(1+steep*steep);v.z+=down.z*dt*13.5/(1+steep*steep)}
      let fast=Math.hypot(v.x,v.z)
      fast*=Math.exp(-dt*(.05+.62*(1-glide)+.012*fast*(1-.6*glide)));fast=Math.min(sledTop,fast)
      let way=Math.atan2(v.x,v.z)
      const want=Math.min(1,Math.hypot(o.east,o.north))
      if(want>.1){const off=wrap(Math.atan2(o.east,-o.north)-way);way+=clamp(off*2.6,-1,1)*want*dt*(1.9-.055*fast);if(Math.abs(off)>2.2)fast-=dt*7}
      else fast*=Math.exp(-dt*.10)
      v.x=Math.sin(way)*fast;v.z=Math.cos(way)*fast
      if(fast<1.5){h.sled=0;return false}
      h.sled=fast;h.yaw+=wrap(way-h.yaw)*(1-Math.exp(-11*dt))
   }else{
      const want=Math.min(1,Math.hypot(o.east,o.north));if(want>.1){v.x+=o.east*dt*3.2;v.z-=o.north*dt*3.2}
      h.sled=Math.max(1.6,Math.hypot(v.x,v.z))
   }
   return true
}
function grade(h:Player){slope(h,down)}
/** After he has moved: whoever ran into something hard has lost what he had. */
export function crash(h:Player,dt:number){
   if(!h.sled||!h.grounded)return false
   const went=Math.hypot(h.p.x-h.last.x,h.p.z-h.last.z)/dt
   if(went>h.sled*.35)return false
   const hard=smooth(5,12,h.sled);h.sled=0;h.v.x*=.2;h.v.z*=.2;return hard>.2
}
