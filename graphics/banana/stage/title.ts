import {V,mix,smooth} from '../../src/math'
import {at} from './plan'

// Where the painting of the hall was made: a step behind the west wall, a
// little above the gallery, with the whole length of the machine ahead.
export const lookout=at(-7,-1,24.7)
const aim=at(60,1,25.6)
export function titleView(aspect:number){
   const d=new V().subVectors(aim,lookout),tall=smooth(1.2,.55,aspect)
   return {yaw:Math.atan2(d.x,-d.z)+mix(0,-.04,tall),pitch:-Math.atan2(d.y,Math.hypot(d.x,d.z))+mix(0,.03,tall),fov:mix(50,72,tall)}
}
