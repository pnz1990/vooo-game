import {fbm,mix,smooth} from '../../src/math'
import {clearing} from './depot'

// How high the ground is. The hall has been cut into the foot of the hill.
export function hillAt(x:number,n:number){
   const away=Math.max(0,-14-x,x-128),south=Math.max(0,-n-34)
   const shore=smooth(46,16,n+.25*Math.max(0,-x-40)),out=smooth(190,150,Math.hypot(x+10,n+60)*.72)
   const rise=smooth(0,46,away)*24*(x<56?1:.45)+smooth(2,64,south)*46+7*fbm(x*.018,n*.018)+2.4*fbm(x*.06,n*.06)
   const flat=smooth(2,16,Math.max(away*1.4,south))
   const lie=mix(-6,mix(9.4,9.4+rise,flat),shore*out)-(n>22&&x>-14&&x<128?20*smooth(22,32,n):0)
   // Round the Shipping Hall it was made level.
   const room=clearing(x,n)
   return room?mix(lie,Math.min(lie,9.8),room):lie
}
