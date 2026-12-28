import { Quaternion } from 'three'
import { V,up,TAU,smooth,mix,clamp,damp,profile,wrap } from '../math'
import type { Vooo } from '../cast/vooo'
import type { Rig,Limb } from '../cast/rig'
import type { Player,Shove } from '../gameplay/player'
import type {Bearer} from '../gameplay/party'
import {Carry,reach as grip} from './arms'
import {Deeds} from './deeds'
import {Afloat} from './swim'

const down=new V(0,-1,0),front=new V(0,0,1)
const thigh=.245, shin=.238
const cycle=[
 // fraction of the swing, forward distance, heel lift, ankle pitch
 [0,-.177,0,0],[.13,-.282,.106,.91],[.32,-.213,.204,1.17],
 [.53,.012,.171,.736],[.73,.206,.112,.122],[.887,.26,.052,-.259],[1,.177,0,0]
]
const hip=new V(),delta=new V(),pole=new V(),calf=new V(),side=new V()
const upper=new Quaternion(),lower=new Quaternion(),q=new Quaternion()
function joint(r:Rig,l:Limb){
 return hip.copy(l.hip.position).applyQuaternion(r.root.quaternion).add(r.root.position)
}
export function solve(r:Rig,l:Limb,target:V,tilt:Quaternion){
  delta.subVectors(target,joint(r,l))
  const length=clamp(delta.length(),.083,thigh+shin-.00009)
  delta.normalize()
  pole.copy(front).addScaledVector(delta,-delta.z)
  pole.x+=l.sign*.112
  pole.addScaledVector(delta,-pole.dot(delta)).normalize()
  const along=(thigh*thigh-shin*shin+length*length)/(2*length)
  const height=Math.sqrt(Math.max(.0,thigh*thigh-along*along))
  pole.multiplyScalar(height).addScaledVector(delta,along)
  calf.copy(delta).multiplyScalar(length).sub(pole)
  upper.setFromUnitVectors(down,pole.normalize())
  lower.setFromUnitVectors(down,calf.normalize())
  l.hip.quaternion.copy(r.root.quaternion).invert().multiply(upper)
  l.knee.quaternion.copy(upper).invert().multiply(lower)
  l.ankle.quaternion.copy(lower).invert().multiply(tilt)
}

class Contact{
  at=new V()
  world=new V()
  planted=false
  amount=0
  lock=new V()
  rotation=new Quaternion()
  direction=0
  constructor(readonly limb:Limb){}
  // `behind`: how far back from under him he sets his feet.
  sample(h:Player,phase:number,step:number,run:number,travel:number,air:number,behind=0){
    const {sign}=this.limb
    const stride=step*2
    const duration=clamp(.354/stride,.154,.56)
    const local=(phase+(sign>0?.5:0)+duration*.5)%1
    const half=duration*step
    const swing=local>duration
    const f=clamp((local-duration)/(1-duration))
    const reach=swing?profile(cycle,f,1,.896)*half/.177:half-local*stride
    const lift=profile(cycle,f,2,.935)*mix(.306,1,run)
    const pitch=swing?profile(cycle,f,3,.86)*mix(.417,1,run):0
    const w=this.at.set(sign*(mix(.136,.091,travel)+.10*behind),0,reach*travel-behind)
    // Sample heel and toe at this foot's own location. Large discontinuities
    // are ledges and deliberately excluded from the ankle's slope estimate.
    const point=this.world.copy(w).applyAxisAngle(up,h.yaw).add(h.p)
    const plant=!swing&&travel>.24&&air<.14
    if(plant&&!this.planted){
       this.lock.copy(point)
       this.direction=h.yaw
    }
    if(plant){
       const strength=smooth(.126,.041,point.distanceTo(this.lock))*smooth(.565,.16,Math.abs(wrap(h.yaw-this.direction)))
       point.lerp(this.lock,strength)
       w.subVectors(point,h.p).applyAxisAngle(up,-h.yaw)
    }
    this.planted=plant
    this.amount=travel*(swing?Math.max(1-smooth(0,.153,f),smooth(.822,1,f)):1)+(1-travel)
    this.amount*=1-air
    let rise=0
    side.set(0,1,0)
    if(air<.996){
       const {x,z}=point,floor=h.floor,limit=h.p.y+.269
       const base=floor.surface(x,z,limit)
       rise=clamp(base-h.p.y,-.121,.176)
       if(Math.abs(base-h.p.y)<.22){
          const dx=floor.surface(x-.054,z,limit)-floor.surface(x+.054,z,limit)
          const dz=floor.surface(x,z-.054,limit)-floor.surface(x,z+.054,limit)
          side.set(clamp(dx,-.068,.068)*this.amount,.108,clamp(dz,-.082,.082)*this.amount)
          side.normalize().applyAxisAngle(up,-h.yaw)
       }
    }
    w.y=.083+lift*travel+rise
    const high=clamp(.544+h.v.y*.067)
    const leading=sign===(h.hops===2?-1:1)
    const flutter=h.launch==='spring'?smooth(.129,.72,h.liftAge)*Math.sin(h.liftAge*5.33)*sign:0
    const ankle=(leading?.096+.163*high:.128+.047*high)+flutter*.052
    w.x=mix(w.x,sign*(.115+.026*high),air)
    w.y=mix(w.y,ankle,air)
    w.z=mix(w.z,(leading?.083+.127*high:-.163-.073*high)+flutter*.074,air)
    const splay=sign*mix(.283,.062,travel)+(plant?clamp(wrap(this.direction-h.yaw),-.34,.34):0)
    this.rotation.setFromUnitVectors(up,side)
    this.rotation.multiply(q.setFromAxisAngle(up,splay))
    this.rotation.multiply(q.setFromAxisAngle(delta.set(1,0,0),mix(pitch*travel,leading?.14:.87,air)))
  }
}

export class Gait {
  readonly feet:Contact[]
  private phase=0
  private path=0
  private travel=0
  private air=0
  private lean=0
  private speed=0
  private bounce=0
  private pendulum=0
  private swing=0
  private shove=0
  private readonly thing:Shove={x:0,z:1,gap:.3,high:.8,heft:1}
  readonly carry:Carry
  readonly deeds=new Deeds()
  readonly afloat=new Afloat()
  constructor(readonly model:Vooo,run?:Bearer){
    this.carry=new Carry(run)
     this.feet=model.rig.limbs.map(l=>new Contact(l))
     model.node.rotation.order='YXZ'
  }
  reset(h:Player){
    this.phase=this.travel=this.air=this.lean=this.speed=this.bounce=this.pendulum=this.swing=this.shove=0
    this.path=h.footsteps
    this.model.scarf.reset()
    this.carry.reset();this.deeds.reset();this.afloat.reset()
    for(const foot of this.feet)foot.planted=false
  }
  pose(h:Player,t:number,dt:number,stumble=0){
    const {model}=this,r=model.rig
    // Something heavy is before him: he falls against it with straight arms and
    // drives it on with his legs.
    if(h.shove)Object.assign(this.thing,h.shove)
    this.shove=damp(this.shove,h.shove?1:0,h.shove?8.5:10,dt);if(this.shove<.002)this.shove=0
    const shove=this.shove,heave=shove*mix(.42,1,this.thing.heft),back=shove*Math.max(0,.53+.07*this.thing.heft-this.thing.gap)
    const pace=h.pace,run=smooth(.86,4.06,pace),sprint=smooth(4.04,6.45,pace)
    const step=mix(.349+.46*smooth(.18,4.11,pace)+.238*sprint,.33+.2*run,shove)
    const path=h.footsteps
    this.phase=(this.phase+clamp(path-this.path,0,1)/(step*2))%1
    this.path=path
    this.travel=damp(this.travel,smooth(.018,1.56,pace),20,dt)
    this.air=damp(this.air,h.grounded?0:1,h.grounded?24:18,dt)
    const air=this.air,travel=this.travel,phase=this.phase*TAU
    const breath=Math.sin(2.16*t),sway=Math.sin(phase)
    const kick=clamp((pace-this.speed)*.382,-1,1)
    this.speed=damp(this.speed,pace,5.3,dt)
    this.lean=damp(this.lean,clamp(h.spin*.074,-1,1)*travel,13.8,dt)
    const thump=h.shock*Math.exp(-h.touchdown*11.1)*Math.sin(Math.min(4.17,h.touchdown*22.7))
    const launch=h.launch==='boing'?1.28:1
    const lift=clamp(.514+h.v.y*.063)
    const flying=h.launch==='spring'?air*smooth(.08,.62,h.liftAge):0
    const bank=flying*Math.sin(h.liftAge*3.98)
    const prep=Math.exp(-((h.liftAge-.03)**2)*539)
    const hurt=clamp(h.stun/.15+stumble)
    const crouch=.068*h.brace+.021*h.lunge+thump*.091+.034*prep
    this.bounce=damp(this.bounce,crouch,27,dt)
    const wave=.5-.5*Math.cos(2*phase)
    const low=travel*(.057-.068*wave)*(1-air)
    const pelvis=r.root
    // It gives a little with every step, and between two of them he strains.
    const drive=heave*(.5-.5*Math.cos(2*phase))*travel,strain=heave*(1-travel)*.006*Math.sin(t*31)
    pelvis.position.set(-.014*Math.cos(phase)*travel,.565+.0024*breath-low-this.bounce-.088*heave,-back+.03*drive)
    pelvis.rotation.set(.02*travel+.26*heave,-.133*sway*travel*(1-air),-.031*Math.cos(phase)*travel*(1+1.6*heave)+.041*this.lean)
    for(const foot of this.feet){
       foot.sample(h,this.phase,step,run,travel,air,back+.21*heave+(foot.limb.sign>0?.10:-.06)*heave*(1-travel))
       const dif=delta.subVectors(foot.at,joint(r,foot.limb))
       const limit=Math.sqrt(Math.max(.066,.482**2-dif.x**2-dif.z**2))
       const gap=clamp(-dif.y-limit,0,.131)
       pelvis.position.y-=gap*foot.amount
    }
    for(const foot of this.feet)solve(r,foot.limb,foot.at,foot.rotation)
    const twist=sway*.196*travel*(1-air)
    const forward=.047+.17*run+.116*sprint+.154*kick+.093*air+.46*this.bounce
    r.waist.rotation.set(forward-.356*hurt-.083*flying+(.37+.07*Math.sin(2*phase)*travel)*heave+strain,.036+twist+.089*bank,.018-.173*this.lean+.122*bank+.085*Math.cos(phase)*travel*heave,'YXZ')
    r.chest.rotation.set(.013*breath+.036*travel*Math.cos(phase*2.)+.116*thump,twist*.24,-.011-.074*this.lean)
    r.head.rotation.set(-.71*forward-.40*heave+.017*Math.sin(t*1.55)-.093*air*(2*lift-1),
      -.834*twist+.28*this.lean-.28*bank+.097*Math.sin(t*.86)*(1.-travel),-.027+.067*this.lean+.025*Math.sin(t*.76))
    for(const {sign,shoulder,elbow,hand} of r.limbs){
       const arm=sign*sway*travel
       const guard=h.guard&&sign>0?1:0
       const open=air*(.78+.371*(1.-lift))*launch+.39*hurt+flying*(.263+.183*Math.sin(h.liftAge*4.34+sign))
       const pump=.135+.211*run-(sign>0?.181*(1.-travel):0)+arm*(.314+.168*run+.079*sprint)
       const flex=.318+.69*run+.199*sprint-.214*arm
       const reach=sign===(h.hops===2?1:-1)
       shoulder.rotation.set(mix(pump,reach?.46:-.117-lift*.58,air)-.941*guard+bank*.332*sign,
         sign*(.046-.093*run-.41*guard),sign*(.353-.084*run+open-.38*guard+.081*arm+(sign===1?(.266+.062*(1-run)):0)*smooth(-.382,.675,arm)*travel*(1-air)))
       elbow.rotation.set(-mix(flex,.293,air)-.426*guard-.19*flying+.14*bank*sign,0,-sign*(.142+.097*run))
       hand.rotation.set(.057-.16*run,.134*sign,sign*(.117+.063*arm))
    }
    this.carry.pose(r,h,t,dt,sway*travel,air)
    r.heave=shove
    if(shove){
       const s=Math.sin(h.yaw),c=Math.cos(h.yaw),{x,z,gap,high}=this.thing,ahead=x*s+z*c,aside=x*c-z*s
       for(const arm of r.limbs){
          // The torch stays up, out of harm's way.
          const w=shove*(arm.sign<0?1-this.carry.torch:1)
          grip(r,arm,aside*gap+arm.sign*.212*ahead,high+.015*arm.sign-.02*drive,ahead*gap-.055-.212*arm.sign*aside,w)
          // The palm lies flat against it, fingers up.
          arm.hand.rotation.x-=1.12*w
       }
    }
    this.deeds.pose(r,h,dt)
    if(!this.carry.run?.spill)this.afloat.pose(r,h,t,dt)
    // The bag is suspended from the belt. Damping persists across a turn.
    const target=travel*.144*Math.cos(phase)-.233*this.lean-.021*clamp(h.v.y,-5,6)
    const sub=Math.max(1,Math.ceil(dt*90))
    for(let i=0;i<sub;i++){
       this.swing+=(159*(target-this.pendulum)-14*this.swing)*dt/sub
       this.pendulum+=this.swing*dt/sub
    }
    model.bag.rotation.x=-.186+this.pendulum
    model.bag.rotation.z=-.276-.076*run+.034*travel*Math.sin(phase*2.1)
    model.bag.position.y=.008+.011*travel*Math.sin(phase*2)
    model.bag.position.z=-.127-.029*run
    model.bag.position.x=.178-.058*run
    model.node.position.copy(h.p)
    model.node.rotation.y=h.yaw
    const spill=this.carry.run?.spill
    if(spill){
       const {age,at,water}=spill
       const surprised=smooth(0,.121,age)
       if(water){
          const sink=(.929+.11*Math.sin(age*14.8))*smooth(0,.206,age)
          model.node.position.y=mix(h.p.y,at.y,surprised)-sink-.466*smooth(.422,.77,age)
       }else model.node.position.y-=5.21*age*age
       r.head.rotation.x-=.321*surprised
       r.waist.rotation.x-=.293*surprised
       for(const arm of r.limbs){
          arm.shoulder.rotation.z=mix(arm.shoulder.rotation.z,arm.sign*(2.171+.226*Math.sin(20*age+arm.sign)),surprised)
          arm.elbow.rotation.x=-.496+.119*Math.cos(17*age)
       }
    }
    model.animate(t,pace,h.v.y,this.lean)
  }
}
