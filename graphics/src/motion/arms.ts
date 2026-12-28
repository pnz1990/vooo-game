import {Quaternion,type Object3D} from 'three'
import {V,clamp,damp,mix,smooth} from '../math'
import type {Limb,Rig} from '../cast/rig'
import type {Bearer,Rolling} from '../gameplay/party'
import type {Player} from '../gameplay/player'
import {sledShield} from './swim'

const origin=new V(),vector=new V(),out=new V(),towards=new V(),forearm=new V()
const root=new Quaternion(),q=new Quaternion(),u=new Quaternion(),v=new Quaternion()
const down=new V(0,-1,0)
const armLength=.191,gripLength=.206

// Work in the moving chest frame. The pole points outside the ribs and
// below the desired grip. Solve the wrist as part of the forearm, then
// let the knuckles close around a point 4.5 cm beyond the wrist joint.
export function reach(r:Rig,arm:Limb,x:number,y:number,z:number,weight:number){
   if(weight<.0001)return
   const {shoulder,elbow,hand,sign}=arm
   root.copy(r.root.quaternion).multiply(r.waist.quaternion).multiply(r.chest.quaternion).invert()
   origin.copy(shoulder.position).applyQuaternion(r.chest.quaternion).add(r.chest.position)
      .applyQuaternion(r.waist.quaternion).add(r.waist.position).applyQuaternion(r.root.quaternion).add(r.root.position)
   vector.set(x,y,z).sub(origin).applyQuaternion(root)
   const distance=clamp(vector.length(),.093,armLength+gripLength-.001)
   vector.normalize()
   out.set(sign*.58,-.96,-.38).applyQuaternion(root)
   out.addScaledVector(vector,-vector.dot(out)).normalize()
   const along=(distance*distance+armLength*armLength-gripLength*gripLength)/(2*distance)
   const curl=Math.sqrt(Math.max(0,armLength*armLength-along*along))
   towards.copy(vector).multiplyScalar(along).addScaledVector(out,curl)
   forearm.copy(vector).multiplyScalar(distance).sub(towards).normalize()
   u.setFromUnitVectors(down,towards.normalize())
   v.setFromUnitVectors(down,forearm)
   q.copy(u).invert().multiply(v)
   shoulder.quaternion.slerp(u,weight)
   elbow.quaternion.slerp(q,weight)
   hand.quaternion.slerp(q.identity(),weight)
}

export class Carry{
   shield=0
   torch=0
   constructor(readonly run?:Bearer){}
   reset(){
      this.shield=Number(!!this.run?.journal.flags.has('shield'))
      this.torch=Number((this.run?.trail.ember??0)>0)
   }
   pose(r:Rig,h:Player,t:number,dt:number,armSwing:number,air:number){
      if(!this.run)return
      const equipped=this.run.journal.flags.has('shield')
      const hot=this.run.trail.ember>0
      this.shield=damp(this.shield,Number(equipped),18,dt)
      this.torch=damp(this.torch,Number(hot),15,dt)
      const swing=armSwing*(1-air)
      const breath=Math.sin(t*2.619)
      if(this.shield>.001){
          const guard=h.brace,strike=h.lunge
          const recoil=smooth(.105,.172,h.bashAge)*smooth(.363,.193,h.bashAge)
          r.waist.rotation.y-=.184*guard+.421*strike
          r.waist.rotation.x+=.218*strike-.112*recoil
          r.head.rotation.y+=.136*guard+.287*strike
          r.head.rotation.x-=.126*strike
          reach(r,r.limbs[1],mix(.307+.114*air,.011,guard)-.035*strike,
             mix(.589+.122*air+.024*swing,.867+.091*strike,guard)+.012*breath,
             mix(.097-.173*swing,.373,guard)+.17*strike,this.shield)
      }
      if(this.torch>.001){
         reach(r,r.limbs[0],-.384-.033*air+.013*breath,
           .927+.011*breath-.021*swing+.059*air,.293+.034*swing+.036*air,this.torch)
      }
   }
}

// Convert the animated hand or forearm to a socket relative to Vooo.
// These are exact bone positions even in a turn or on uneven ground.
export function socket(r:Rig,index:number,out:V,fromWrist=-.045){
   const hand=r.limbs[index].hand
   out.set(0,fromWrist,0)
   return r.node.worldToLocal(hand.localToWorld(out))
}
export function wearShield(b:Object3D,r:Rig,h:Player){
   if(h.sled&&sledShield(b,h,1))return
   const guard=h.brace
   const tilt=mix(2.061-1.886*guard-.191*h.lunge,1.52,r.heave)
   // With both hands on a stone it hangs outside on his upper arm.
   socket(r,1,b.position,mix(.044,.27,r.heave))
   b.position.x+=.076*Math.sin(tilt)+.045*r.heave
   b.position.y-=.05*r.heave
   b.position.z+=.076*Math.cos(tilt)-.13*r.heave
   b.rotation.set(-.126-.185*guard,tilt,-.192+.168*guard+.041*h.lunge,'YXZ')
   b.scale.setScalar(.726)
}
export function tumble(node:Object3D,enemy:Rolling){
   const f=clamp(enemy.hit/.586)
   node.position.addScaledVector(enemy.knock,f*(1.49-.49*f))
   node.position.y+=3.53*f*(1-f)
   const angle=Math.atan2(enemy.knock.x,enemy.knock.z)
   node.rotation.set(-5.6*f,angle+Math.PI,.932*f,'YXZ')
}
