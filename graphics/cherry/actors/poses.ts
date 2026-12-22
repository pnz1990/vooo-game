import {Euler,Quaternion,type Object3D} from 'three'
import type {Vooo} from '../../src/cast/vooo'
import {V,TAU,clamp,damp,mix,smooth} from '../../src/math'
import {reach,wearShield} from '../../berry/actors/arms'
import {solve} from '../../berry/actors/gait'
import type {Run} from '../game/run'
import {aloftFor} from '../game/terraces'
import {air,buffet,treadAir} from './balance'

const turn=new V(),centre=new V(0,.573,0),identity=new Quaternion(),q0=new Quaternion(),q1=new Quaternion(),p0=new V(),e0=new Euler()
// Down the old root on his shield: sideways on, knees soft, arms out. How
// far he is into it, how steep the board lies, and how far round he has
// spun. The board needs the same numbers a moment later.
const ride={on:0,pitch:0,roll:0,spin:0,crouch:0,was:0}
const deck=.115
function surf(hero:Vooo,run:Run,t:number){
   const o=run.trail.depths.surf,r=hero.rig,h=run.hero,dt=clamp(t-ride.was,0,.05)
   ride.was=t
   ride.on=o?Math.min(1,ride.on+dt/.17):Math.max(0,ride.on-dt/.13)
   if(!o){if(ride.on<=0)ride.pitch=ride.roll=ride.spin=ride.crouch=0;return}
   const w=smooth(0,1,ride.on),flat=Math.hypot(h.v.x,h.v.z),air=o.fly?1:smooth(.04,.4,o.hop),fall=o.fly?o.fly.vy:o.vy
   ride.pitch=damp(ride.pitch,clamp(Math.atan2(h.v.y,Math.max(1,flat))*(air>.5?.45:1),-.7,.5),12,dt)
   ride.roll=damp(ride.roll,o.lean,10,dt)
   // Every hop is a full turn, there and back again on the next one.
   const f=o.fly?smooth(0,.62,o.fly.age):o.hop>0?clamp((6.1-o.vy)/12.2):0
   ride.spin=(o.hops%2||o.fly?1:-1)*smooth(.04,.96,f)*TAU*(f>0&&f<1?1:0)
   ride.crouch=damp(ride.crouch,mix(.15+.03*Math.sin(t*7)+.05*Math.abs(o.lean),fall>1?.10:.2,air),13,dt)
   const lean=ride.roll,sway=Math.sin(t*5.3)
   r.root.position.set(-.05*lean*w,mix(r.root.position.y,.573+deck-ride.crouch,w),mix(r.root.position.z,-.02,w))
   q0.setFromEuler(e0.set(.14-ride.pitch*.35,1.02+ride.spin,-.42*lean,'YXZ'));r.root.quaternion.slerp(q0,w)
   if(ride.spin)r.root.quaternion.copy(q0)
   q0.setFromEuler(e0.set(.2,-.3,-.12*lean,'YXZ'));r.waist.quaternion.slerp(q0,w)
   r.chest.quaternion.slerp(q0.setFromEuler(e0.set(.04,-.2,-.1*lean,'YXZ')),w)
   r.head.quaternion.slerp(q0.setFromEuler(e0.set(-.18+ride.pitch*.2,-.5,.16*lean,'YXZ')),w)
   for(const limb of r.limbs){
      const {sign}=limb,front=sign>0,z=front?.185:-.18
      // Feet across the board, on its slope.
      p0.set(front?.015:-.02,.083+deck+z*Math.sin(ride.pitch),z*Math.cos(ride.pitch)).applyQuaternion(q1.setFromEuler(e0.set(0,ride.spin,-.5*lean,'YXZ')))
      const tilt=q1.setFromEuler(e0.set(-ride.pitch,(front?.9:1.25)+ride.spin,-.4*lean,'YXZ'))
      const a=q0.copy(limb.hip.quaternion),b=limb.knee.quaternion.clone(),c=limb.ankle.quaternion.clone()
      solve(r,limb,p0,tilt)
      if(w<1){limb.hip.quaternion.slerpQuaternions(a,limb.hip.quaternion.clone(),w);limb.knee.quaternion.slerpQuaternions(b,limb.knee.quaternion.clone(),w);limb.ankle.quaternion.slerpQuaternions(c,limb.ankle.quaternion.clone(),w)}
   }
   for(const limb of r.limbs){
      const front=limb.sign>0,up=.1*air+.03*sway*(front?1:-1)-.16*lean*(front?1:-1)
      turn.set(front?.17:-.2,.9+up+deck-ride.crouch*.6,front?.44:-.42).applyAxisAngle(yAxis,ride.spin)
      reach(r,limb,turn.x,turn.y,turn.z,w)
   }
}
const yAxis=new V(0,1,0)
// The shield, on his arm or under his feet.
export function carryShield(b:Object3D,hero:Vooo,run:Run){
   wearShield(b,hero.rig,run.hero)
   const w=smooth(0,1,ride.on)
   if(w<=0)return
   p0.copy(b.position);q0.copy(b.quaternion)
   b.quaternion.setFromEuler(e0.set(Math.PI/2-ride.pitch,ride.spin,0,'YXZ')).premultiply(q1.setFromEuler(e0.set(0,0,-.5*ride.roll)))
   b.quaternion.slerpQuaternions(q0,q1.copy(b.quaternion),w)
   b.position.lerpVectors(p0,turn.set(0,deck,0),w).y+=.5*w*(1-w)
   b.scale.setScalar(mix(.726,.98,w))
}
// On the back of the great crane: astride, both hands in her plumes, and as
// soon as it goes down steeply they are up in the air.
let joy=0,seated=0
function saddled(hero:Vooo,run:Run,t:number){
   const o=run.trail.terraces.ride,r=hero.rig,dt=clamp(t-seated,0,.05)
   seated=t
   if(!o){joy=0;return}
   const w=smooth(.22,.72,o.age)*smooth(aloftFor,aloftFor-.3,o.age)
   if(w<=0)return
   joy=damp(joy,smooth(.20,.42,o.pitch)*smooth(4,6,o.age),4,dt)
   const heave=.03*o.power*Math.sin(o.beat-.9),lean=clamp(o.vx*.05,-.22,.22)
   q0.setFromEuler(e0.set(o.pitch*.9+.20-.30*joy,0,o.roll*.9,'YXZ'));r.root.quaternion.slerp(q0,w)
   r.root.position.lerp(p0.set(0,.17+heave,-.05),w)
   r.waist.quaternion.slerp(q0.setFromEuler(e0.set(.10-.16*joy,0,-lean-.25*o.roll)),w)
   r.chest.quaternion.slerp(q0.setFromEuler(e0.set(.04-.10*joy,0,-lean)),w)
   r.head.quaternion.slerp(q0.setFromEuler(e0.set(-.24-.10*joy-.4*o.pitch,-o.roll*.5,-.3*o.roll,'YXZ')),w)
   for(const {sign,hip,knee,ankle} of r.limbs){
      hip.quaternion.slerp(q0.setFromEuler(e0.set(-1.02,sign*.25,sign*.78,'YXZ')),w)
      knee.quaternion.slerp(q0.setFromEuler(e0.set(1.22+.12*joy,0,0)),w);ankle.quaternion.slerp(q0.setFromEuler(e0.set(.35,0,0)),w)
   }
   for(const limb of r.limbs){
      const {sign}=limb,wave=.05*Math.sin(t*9+sign)*joy
      turn.set(sign*mix(.13,.40,joy),mix(-.10,.86+wave,joy),mix(.40,.12,joy)).applyQuaternion(r.root.quaternion).add(r.root.position)
      reach(r,limb,turn.x,turn.y,turn.z,w)
   }
}
// Laid over the finished walk: how Vooo lies on a petal stream, and how he
// comes down in the cloud that was sent for him.
export function overlay(hero:Vooo,run:Run,t:number){
   const {ride}=run.trail,r=hero.rig,h=run.hero,drop=run.spill
   buffet(run,t);treadAir(hero,t)
   if(ride?.vent.kind==='breeze'){
      const w=smooth(.02,.09,ride.f)*smooth(.985,.93,ride.f)
      if(w>.002){
         // Face down on the wind, arms out like a child being a crane. A
         // hop turns into one quick roll of the shoulders.
         const lean=clamp(ride.vx*.16,-.75,.75),lift=clamp(ride.vy*.09,-.3,.4),climb=clamp(h.v.y*.045,-.5,.35),flap=Math.sin(t*5.1),{x,z,flail,phase}=air
         turn.set(1.12-climb-lift+.45*x,0,-lean+.95*z)
         r.root.rotation.x+=turn.x*w
         r.root.rotation.z+=turn.z*w
         r.root.position.x+=.08*Math.sin(t*1.7+.5)*w
         r.root.position.y+=(.16+.07*Math.sin(t*2.4)+.03*Math.sin(t*4.3+1))*w
         r.waist.rotation.x-=(.2+.04*flap+.4*x)*w;r.waist.rotation.z-=.45*z*w
         r.head.rotation.x-=(.62-climb*.6)*w
         r.head.rotation.y+=(lean*.35-.4*z)*w
         for(const limb of r.limbs){
            const {sign,hip,knee,ankle}=limb,kick=Math.sin(phase*.8+sign*1.5)*(1+1.8*flail)
            hip.quaternion.slerp(identity,.85*w);knee.quaternion.slerp(identity,.8*w);ankle.quaternion.slerp(identity,.7*w)
            hip.rotation.x+=(.1+.09*kick)*w;knee.rotation.x+=(.24+.12*kick)*w;ankle.rotation.x+=.7*w
            hip.rotation.z+=(sign*(.07+.12*flail)-.45*z)*w
         }
         // The reach is measured in the moving hips, so it follows the roll.
         for(const limb of r.limbs){
            // Rowing for balance: the wing he falls away from goes up.
            const {sign}=limb,row=(.03+.17*flail),up=.045*flap+.13*lift*3+.05*sign*lean+.55*sign*z+row*Math.sin(phase+sign*1.2)
            turn.set(sign*.46,1.02+up,.2+row*Math.cos(phase+sign*1.2)).sub(centre)
            turn.applyQuaternion(r.root.quaternion).add(r.root.position)
            reach(r,limb,turn.x,turn.y,turn.z,.94*w)
         }
      }
   }
   surf(hero,run,t)
   saddled(hero,run,t)
   if(drop?.cloud){
      const {age}=drop,sink=smooth(0,.2,age),bounce=Math.exp(-age*4)*Math.sin(age*15)
      hero.node.position.y=mix(h.p.y,drop.at.y+.12,sink)-.34*bounce*sink-.75*smooth(.66,.96,age)
      r.head.rotation.x+=.12*sink
   }
}
