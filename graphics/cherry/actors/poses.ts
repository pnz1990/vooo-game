import {Quaternion} from 'three'
import type {Vooo} from '../../src/cast/vooo'
import {V,clamp,mix,smooth} from '../../src/math'
import {reach} from '../../berry/actors/arms'
import type {Run} from '../game/run'

const turn=new V(),centre=new V(0,.573,0),identity=new Quaternion()
// Laid over the finished walk: how Vooo lies on a petal stream, and how he
// comes down in the cloud that was sent for him.
export function overlay(hero:Vooo,run:Run,t:number){
   const {ride}=run.trail,r=hero.rig,h=run.hero,drop=run.spill
   if(ride?.vent.kind==='breeze'){
      const w=smooth(.02,.09,ride.f)*smooth(.985,.93,ride.f)
      if(w>.002){
         // Face down on the wind, arms out like a child being a crane. A
         // hop turns into one quick roll of the shoulders.
         const lean=clamp(ride.vx*.16,-.75,.75),lift=clamp(ride.vy*.09,-.3,.4),climb=clamp(h.v.y*.045,-.5,.35),flap=Math.sin(t*5.1)
         turn.set(1.12-climb-lift,0,-lean)
         r.root.rotation.x+=turn.x*w
         r.root.rotation.z+=turn.z*w
         r.root.position.y+=.16*w
         r.waist.rotation.x-=(.2+.04*flap)*w
         r.head.rotation.x-=(.62-climb*.6)*w
         r.head.rotation.y+=lean*.35*w
         for(const limb of r.limbs){
            const {sign,hip,knee,ankle}=limb,kick=Math.sin(t*6.3+sign*1.5)
            hip.quaternion.slerp(identity,.85*w);knee.quaternion.slerp(identity,.8*w);ankle.quaternion.slerp(identity,.7*w)
            hip.rotation.x+=(.1+.09*kick)*w;knee.rotation.x+=(.24+.12*kick)*w;ankle.rotation.x+=.7*w
            hip.rotation.z+=sign*.07*w
         }
         // The reach is measured in the moving hips, so it follows the roll.
         for(const limb of r.limbs){
            const {sign}=limb,up=.045*flap+.13*lift*3+.05*sign*lean
            turn.set(sign*.46,1.02+up,.2).sub(centre)
            turn.applyQuaternion(r.root.quaternion).add(r.root.position)
            reach(r,limb,turn.x,turn.y,turn.z,.94*w)
         }
      }
   }
   if(drop?.cloud){
      const {age}=drop,sink=smooth(0,.2,age),bounce=Math.exp(-age*4)*Math.sin(age*15)
      hero.node.position.y=mix(h.p.y,drop.at.y+.12,sink)-.34*bounce*sink-.75*smooth(.66,.96,age)
      r.head.rotation.x+=.12*sink
   }
}
