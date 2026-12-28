import {Quaternion,Euler,type Object3D} from 'three'
import {V,TAU,clamp,damp,mix,smooth} from '../math'
import type {Rig} from '../cast/rig'
import type {Player} from '../gameplay/player'

// Two ways to get about that are not walking, laid over the finished walk: in the water he lies along his way, pulls with
// both arms and kicks from the hips; on the sled he sits on the shield, holds on to its rim and leans into the bend.
const e=new Euler(),q=new Quaternion(),pad=new V()
const turn=(o:Object3D,x:number,y:number,z:number,w:number)=>{o.quaternion.slerp(q.setFromEuler(e.set(x,y,z,'YXZ')),w)}
export class Afloat{
   /** How much he swims, and how much he sits, 0 to 1. */
   wet=0;sat=0
   private lie=0
   private roll=0
   private tilt=0
   reset(){this.wet=this.sat=this.lie=this.roll=this.tilt=0}
   pose(r:Rig,h:Player,t:number,dt:number){
      this.wet=damp(this.wet,h.swim?1:0,h.swim?9:13,dt);if(this.wet<.003)this.wet=0
      this.sat=damp(this.sat,h.sled?1:0,h.sled?16:12,dt);if(this.sat<.003)this.sat=0
      if(this.wet)this.swim(r,h,t,dt)
      if(this.sat)this.ride(r,h,t,dt);else this.tilt=this.roll=0
      r.node.rotation.x=this.tilt*this.sat;r.node.rotation.z=this.roll*this.sat*.35
   }
   private swim(r:Rig,h:Player,t:number,dt:number){
      const w=this.wet,flat=Math.hypot(h.v.x,h.v.z),fast=smooth(.5,2.6,Math.hypot(flat,h.v.y)),up=Math.atan2(h.v.y,Math.max(.3,flat))
      // Along the way he goes: flat on his front, head first down, upright on the spot.
      this.lie=damp(this.lie,mix(.20,clamp(Math.PI/2-up*.9,.10,2.55),fast*(h.swim===1?.92:1)),5.5,dt)
      const {lie}=this,top=h.swim===1?smooth(.4,1.2,lie):0,s=h.stroke%1,kick=h.stroke*TAU*2.0
      const bend=.05*Math.sin(kick*.5),bob=.016*Math.sin(t*1.9)
      r.root.position.x=mix(r.root.position.x,0,w)
      r.root.position.y=mix(r.root.position.y,.60+.23*top+bob+.02*Math.sin(s*TAU)*fast,w);r.root.position.z=mix(r.root.position.z,-.10*smooth(.5,1.5,lie),w)
      turn(r.root,lie-.10*top+bend,0,clamp(-h.spin*.06,-.35,.35),w)
      turn(r.waist,-.10-.10*top+.06*Math.sin(kick*.5+1),0,0,w);turn(r.chest,-.06-.06*Math.sin(s*TAU),0,0,w)
      turn(r.head,-(lie-.2)*(.52+.12*top)-.05*Math.sin(s*TAU),.04*Math.sin(t*.8),0,w)
      for(const l of r.limbs){
         // From the hips, one leg after the other; treading water when he hangs still.
         const a=Math.sin(kick+(l.sign>0?Math.PI:0)),tread=Math.sin(t*3.1+(l.sign>0?Math.PI*.9:0))
         turn(l.hip,mix(-.42+.34*tread,.02+.34*a,fast),0,l.sign*mix(.24,.05,fast),w)
         turn(l.knee,mix(.72-.30*tread,.26-.24*a,fast),0,0,w);turn(l.ankle,mix(.35,.75+.2*a,fast),0,0,w)
         // Long and still, then out and back, then in under the chin and on.
         const pull=smooth(.18,.46,s)*smooth(.80,.62,s),tuck=smooth(.52,.70,s)*smooth(.98,.80,s),row=Math.sin(t*1.9+l.sign*.4)
         const x=mix(-.55-.16*row,-2.86+1.35*pull+1.30*tuck,fast),z=l.sign*mix(.80+.26*row,.12+1.25*pull*(1-tuck)+.10*tuck,fast)
         turn(l.shoulder,x,0,z,w);turn(l.elbow,-mix(.55,.10+.55*pull+1.75*tuck,fast),0,0,w);turn(l.hand,mix(-.2,.10-.45*pull,fast),0,0,w)
      }
      r.heave=Math.max(r.heave,w)
   }
   private ride(r:Rig,h:Player,t:number,dt:number){
      const w=this.sat,c=Math.cos(h.yaw),s=Math.sin(h.yaw),{p,floor}=h
      const lift=h.grounded?Math.atan2(floor.surface(p.x-s*.4,p.z-c*.4,p.y+.6)-floor.surface(p.x+s*.4,p.z+c*.4,p.y+.6),.8):clamp(-h.v.y*.05,-.5,.6)
      this.tilt=damp(this.tilt,clamp(lift,-.9,.9),h.grounded?13:4,dt);this.roll=damp(this.roll,clamp(-h.spin*.34,-1,1),7,dt)
      const shake=.006*Math.sin(t*41)*smooth(4,14,h.sled),crouch=smooth(6,15,h.sled)
      r.root.position.x=mix(r.root.position.x,0,w);r.root.position.y=mix(r.root.position.y,.285+shake,w);r.root.position.z=mix(r.root.position.z,-.10,w)
      turn(r.root,-.30,0,0,w);turn(r.waist,.34+.30*crouch,0,this.roll*.42,w);turn(r.chest,.10,0,this.roll*.18,w);turn(r.head,-.16-.26*crouch,-.2*this.roll,-this.roll*.30,w)
      for(const l of r.limbs){
         turn(l.hip,-1.20,l.sign*.30,l.sign*.30,w);turn(l.knee,.98,0,0,w);turn(l.ankle,.10,0,0,w)
         turn(l.shoulder,-.42-.35*crouch-.3*this.roll*l.sign,0,l.sign*.42,w);turn(l.elbow,-.62,0,0,w);turn(l.hand,.3,0,0,w)
      }
   }
}
/** The shield under him. True if it is there: then it is not on his arm. */
export function sledShield(b:Object3D,h:Player,w:number){
   if(w<.5||!h.sled)return false
   b.position.copy(pad.set(0,.135,.02));b.rotation.set(Math.PI/2,0,0,'YXZ');b.scale.setScalar(1.16);return true
}
