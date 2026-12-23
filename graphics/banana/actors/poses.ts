import {Euler,Quaternion} from 'three'
import type {Vooo} from '../../src/cast/vooo'
import {V,clamp,damp,smooth} from '../../src/math'
import {reach} from '../../berry/actors/arms'
import {drop} from '../game/lines'
import {barDrop} from '../render/props'
import type {Run} from '../game/run'

// Laid over the finished walk: how he hangs from a trolley, how he drives the
// crane, how a belt makes him keep his balance, and what a peel does to him.
const none=new Quaternion(),q0=new Quaternion(),e=new Euler(),p=new V()
const now={line:0,desk:0,slide:0,was:0,ride:0}
export function overlay(hero:Vooo,run:Run,t:number){
   const r=hero.rig,h=run.hero,{docks}=run.trail,{lines,crane,belts}=docks,s=lines.ride,dt=clamp(t-now.was,0,.05)
   now.was=t
   now.line=s?Math.min(1,now.line+dt/.16):Math.max(0,now.line-dt/.14)
   now.desk=damp(now.desk,Number(crane.manned),9,dt)
   now.ride=damp(now.ride,Number(h.grounded&&belts.carrying>2&&h.pace<1.4&&!s),6,dt)
   if(now.line>.002){
      // Both fists on the bar, and the legs swing out behind.
      const w=smooth(0,1,now.line),v=s?s.v/14.5:.6,sway=Math.sin(t*3.1),kick=Math.sin(t*6.3)
      r.root.position.y+=.05*w;r.root.rotation.x+=(.30*v+.05*sway)*w;r.root.rotation.z+=.06*Math.sin(t*2.3)*w
      r.waist.rotation.x+=(.10+.10*v)*w;r.head.rotation.x-=(.34*v)*w
      for(const {sign,hip,knee,ankle} of r.limbs){
         hip.quaternion.slerp(none,.92*w);knee.quaternion.slerp(none,.9*w);ankle.quaternion.slerp(none,.85*w)
         hip.rotation.x+=(.28*v+.12*sign*kick*v-.12)*w;hip.rotation.z+=sign*.05*w;knee.rotation.x+=(.42+.10*sign*kick)*w;ankle.rotation.x+=.5*w
      }
      for(const l of r.limbs)reach(r,l,l.sign*.17,drop-barDrop-.02,.03,w)
   }
   if(now.desk>.002){
      // One hand on each lever, and he looks up at what he is doing.
      const w=smooth(0,1,now.desk),a=crane.vn*.09,b=crane.vx*.09
      r.waist.rotation.x+=.12*w;r.waist.rotation.z-=.10*b*w
      r.head.rotation.x-=(.30+.02*Math.sin(t*1.3))*w;r.head.rotation.y-=clamp((crane.x-h.p.x)*.05,-.7,.7)*w
      for(const l of r.limbs){const left=l.sign<0;reach(r,l,l.sign*.27+(left?0:b*.33),1.18,.50+(left?a*.33:0),w)}
   }
   if(now.ride>.002&&!now.line){
      // Something moves under his feet. The knees know it before he does.
      const w=now.ride,k=Math.sin(t*7.4)
      r.root.position.y-=(.022+.008*k)*w;r.waist.rotation.z+=.035*Math.sin(t*2.9)*w
      for(const l of r.limbs){l.shoulder.rotation.z+=l.sign*(.26+.07*Math.sin(t*3.3+l.sign))*w;l.hip.rotation.x-=.10*w;l.knee.rotation.x+=.20*w}
   }
   const age=run.peels.slipped
   if(age<1.15){
      // Feet first and arms everywhere.
      const w=smooth(0,.10,age)*smooth(1.15,.82,age),k=Math.sin(t*21)
      q0.setFromEuler(e.set(-1.05,0,.12*Math.sin(t*8)));r.root.quaternion.slerp(q0,w);r.root.position.y+=(.20-r.root.position.y)*.82*w
      r.waist.rotation.x+=.42*w;r.head.rotation.x+=.5*w
      for(const l of r.limbs){
         l.hip.quaternion.slerp(q0.setFromEuler(e.set(-.55-.28*l.sign*k,0,l.sign*.22)),w);l.knee.quaternion.slerp(q0.setFromEuler(e.set(.35+.25*l.sign*k,0,0)),w)
         l.shoulder.quaternion.slerp(q0.setFromEuler(e.set(-.5+.6*Math.sin(t*17+l.sign),0,l.sign*(1.9+.4*Math.cos(t*15)))),w);l.elbow.quaternion.slerp(none,.8*w)
      }
   }
}
void p
