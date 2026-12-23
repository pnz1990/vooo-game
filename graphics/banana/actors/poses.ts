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
const now={line:0,desk:0,slide:0,was:0,ride:0,board:0,air:0,float:0}
export function overlay(hero:Vooo,run:Run,t:number){
   const r=hero.rig,h=run.hero,{docks,mill}=run.trail,{lines,crane,belts}=docks,s=lines.ride,dt=clamp(t-now.was,0,.05)
   now.was=t
   now.line=s?Math.min(1,now.line+dt/.16):Math.max(0,now.line-dt/.14)
   now.desk=damp(now.desk,Number(crane.manned),9,dt)
   now.ride=damp(now.ride,Number(h.grounded&&(belts.carrying>2||!!run.trail.roofs.cable.here())&&h.pace<1.4&&!s),6,dt)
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
   now.board=damp(now.board,Number(mill.board.manned),9,dt)
   if(now.board>.002){
      // Hand over hand on the chain of the little hoist, and he looks up.
      const w=smooth(0,1,now.board),pull=mill.board.hand?Math.min(1,h.pace*.6+.25):.12,k=Math.sin(t*5.2)*pull
      r.head.rotation.x-=clamp((mill.board.cursor.y-h.p.y-1.1)*.20,.1,.62)*w;r.waist.rotation.x-=.05*w;r.waist.rotation.z+=.05*k*w
      for(const l of r.limbs)reach(r,l,l.sign*.035,1.20+l.sign*.12*k+(l.sign>0?.10:-.06),.27,w)
   }
   now.slide=damp(now.slide,Number(h.grounded&&belts.carrying>8.6&&!s),11,dt)
   if(now.slide>.002){
      // Down the gutter on the seat of his trousers, hands in the air.
      const w=now.slide,k=Math.sin(t*13)
      r.root.position.y-=.33*w;r.root.rotation.x+=-.42*w;r.waist.rotation.x+=.14*w;r.head.rotation.x+=.22*w
      for(const l of r.limbs){
         l.hip.quaternion.slerp(q0.setFromEuler(e.set(-1.18-.06*l.sign*k,0,l.sign*.16)),w);l.knee.quaternion.slerp(q0.setFromEuler(e.set(.28+.08*l.sign*k,0,0)),w)
         l.shoulder.quaternion.slerp(q0.setFromEuler(e.set(-.35+.16*k*l.sign,0,l.sign*(2.35+.14*Math.sin(t*9+l.sign)))),w);l.elbow.quaternion.slerp(none,.85*w)
      }
   }
   // Right under a stamp: as flat as a tin lid, and then he pops up again.
   const flat=run.trail.flat,low=flat<.62?1:Math.cos((flat-.62)*15)*Math.exp(-(flat-.62)*4.6)
   if(flat<1.7){const y=1-(flat<.62?.86*smooth(0,.05,flat):.30*low),x=1/Math.sqrt(Math.max(.2,y));hero.node.scale.set(x,y,x)}else if(hero.node.scale.y!==1)hero.node.scale.setScalar(1)
   if(now.ride>.002&&!now.line&&now.slide<.1){
      // Something moves under his feet. The knees know it before he does.
      const w=now.ride,k=Math.sin(t*7.4)
      r.root.position.y-=(.022+.008*k)*w;r.waist.rotation.z+=.035*Math.sin(t*2.9)*w
      for(const l of r.limbs){l.shoulder.rotation.z+=l.sign*(.26+.07*Math.sin(t*3.3+l.sign))*w;l.hip.rotation.x-=.10*w;l.knee.rotation.x+=.20*w}
   }
   now.float=damp(now.float,run.trail.roofs.breath.riding,7,dt)
   if(now.float>.002){
      // The warm air has him: legs drawn up, and they paddle a little.
      const w=now.float,k=Math.sin(t*4.1)
      r.root.rotation.x+=.10*w;r.waist.rotation.x-=.06*w;r.head.rotation.x-=.20*w
      for(const l of r.limbs){l.hip.quaternion.slerp(q0.setFromEuler(e.set(-.55-.20*l.sign*k,0,l.sign*.14)),.8*w);l.knee.quaternion.slerp(q0.setFromEuler(e.set(.95+.18*l.sign*k,0,0)),.8*w)}
   }
   now.air=damp(now.air,Number(!!run.trail.tower.tubes.ride),12,dt)
   if(now.air>.002){
      // Flat on his belly through the tube, arms ahead, like a letter that can
      // hardly wait. He rolls over once in every long bend.
      const w=now.air,tube=run.trail.tower.tubes.ride,k=Math.sin(t*15),climb=tube?clamp(tube.c.along(tube.at,p).y,-.96,.96):0
      q0.setFromEuler(e.set(Math.PI/2-Math.asin(climb)*.92,0,.16*Math.sin(t*3.3)));r.root.quaternion.slerp(q0,w);r.root.position.y+=(.66-r.root.position.y)*w
      r.waist.rotation.x-=.10*w;r.head.rotation.x-=.62*w
      for(const l of r.limbs){
         l.hip.quaternion.slerp(q0.setFromEuler(e.set(.10+.15*l.sign*k,0,l.sign*.10)),w);l.knee.quaternion.slerp(q0.setFromEuler(e.set(.22+.12*l.sign*k,0,0)),w);l.ankle.quaternion.slerp(q0.setFromEuler(e.set(.7,0,0)),w)
         l.shoulder.quaternion.slerp(q0.setFromEuler(e.set(-2.85+.06*k*l.sign,0,l.sign*.22)),w);l.elbow.quaternion.slerp(none,.85*w)
      }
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
