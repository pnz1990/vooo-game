import {V,mix,smooth} from '../../src/math'
import {at} from './plan'

// Where the painting of the hall was made: on the gallery, over his shoulder,
// with the whole length of the machine ahead and bananas on their way below
// the roof. The words of the title stand on the right, and so he does not.
export const lookout=at(12.2,9.5,22.9)
const aim=at(60,6.5,25.4)
// He looks up at it, and turns to the door only when the story begins.
export const gaze=-1.12
export function titleView(aspect:number){
   const d=new V().subVectors(aim,lookout),tall=smooth(1.5,.55,aspect)
   return {yaw:Math.atan2(d.x,-d.z)+mix(0,-.26,tall),pitch:-Math.atan2(d.y,Math.hypot(d.x,d.z))+mix(0,.15,tall),fov:mix(56,74,tall)}
}
