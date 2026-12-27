import type {PerspectiveCamera} from 'three'
import {V,mix,smooth,wrap} from '../math'

/** How the title looks at the island. */
export interface View{yaw:number;pitch:number;fov:number}
// Open on the whole island, then settle behind Vooo. It orbits the moving shoulder from the very first step: a chord
// through the arc would push the player out of frame. `a` runs from 0, the title, to 1, the lens of play.
export function opening(lens:PerspectiveCamera,aim:V,arm:V,a:number,from:{lookout:V;landing:V;view:View},
   to:{yaw:number;sidestep:number;pitch:number;distance:number;field:number;room:(aim:V,arm:V)=>number}){
   const {lookout,landing,view}=from,{yaw,sidestep,pitch,distance}=to
   const dx=lookout.x-landing.x,dz=lookout.z-landing.z
   const entry=Math.atan2(-dx,dz),arc=entry+wrap(yaw+sidestep-entry)*a
   const reach=mix(Math.hypot(dx,dz),distance*Math.cos(pitch),a)
   const height=mix(lookout.y-landing.y-.941,Math.sin(pitch)*distance,a)
   arm.set(-Math.sin(arc)*reach,height,Math.cos(arc)*reach)
   const r=arm.length(),limit=to.room(aim,arm)
   lens.position.copy(aim).addScaledVector(arm,mix(1,Math.min(1,limit/r),smooth(0,.54,a)))
   lens.rotation.set(mix(-view.pitch,-pitch,a),-arc+(entry-view.yaw)*(1-a),0,'YXZ')
   return mix(view.fov,to.field,a)
}
