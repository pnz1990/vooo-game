import {Quaternion} from 'three'
import {reach} from '../motion/arms'
import type {Vooo} from './vooo'

// Laid over the walk: he holds on to something above him with both hands.
const none=new Quaternion()
/** `high` is how far above his feet it is, `speed` how fast he goes, from 0 to
 * 1, with a sign: his legs stay behind. On a rope one hand is above the other. */
export function hang({rig:r}:Vooo,t:number,w:number,{high=1.70,speed=0,rope=true,lean=0}:{high?:number;speed?:number;rope?:boolean;lean?:number}={}){
   if(w<=.002)return
   const kick=Math.sin(t*4.7),v=Math.abs(speed)
   r.root.rotation.x+=(lean+.05*Math.sin(t*2.6))*w
   r.waist.rotation.x+=(.06+.12*speed)*w;r.head.rotation.x-=(.16+.18*v)*w
   for(const l of r.limbs){
      const {sign,hip,knee,ankle}=l
      hip.quaternion.slerp(none,.92*w);knee.quaternion.slerp(none,.9*w);ankle.quaternion.slerp(none,.85*w)
      hip.rotation.x+=(.42*speed+.14*sign*kick*(.4+v)-(rope?.34+.18*sign:.12))*w;hip.rotation.z+=sign*.05*w
      knee.rotation.x+=(.62+.20*sign+.10*sign*kick)*w;ankle.rotation.x+=.5*w
      reach(r,l,rope?sign*.035:sign*.17,high-(rope?.02+.13*Number(sign>0):.02),rope?.14:.03,w)
   }
}
