import type {Vooo} from '../../src/cast/vooo'
import {Quaternion} from 'three'
import {V,clamp,damp,mix,smooth} from '../../src/math'
import {reach} from '../../berry/actors/arms'
import type {Run} from '../game/run'

// Nobody lies still on the wind. It pushes from everywhere, he tips, swings
// back, always a little too far, and the further he tips the wilder he rows
// with his arms and legs. A pendulum with too little damping, pushed by
// gusts, does all of that by itself.
export const air={
   // How much of him the wind has: at all, and standing upright in the shaft.
   on:0,shaft:0,
   // How far he has tipped, forwards and to the side, and how fast.
   x:0,z:0,vx:0,vz:0,
   // How wildly he rows, and where the hands are on their way round.
   flail:0,phase:0,
   rise:0,ahead:0,aside:0,was:0
}
export function buffet(run:Run,t:number){
   const {climb,canopy,ride}=run.trail,h=run.hero,dt=clamp(t-air.was,0,.05)
   air.was=t
   const shaft=!h.grounded&&(climb.borne>.02||climb.scene?.id==='ascent'),stream=ride?.vent.kind==='breeze'
   const force=shaft?1:stream?.8:canopy.up?(canopy.pillar||canopy.blown>.1?.85:.4):0
   air.on=damp(air.on,force,force?5:12,dt);air.shaft=damp(air.shaft,Number(shaft),shaft?6:12,dt)
   if(!force&&air.on<.004){air.on=air.shaft=air.x=air.z=air.vx=air.vz=air.flail=0;return}
   // Every few seconds one that nearly turns him over.
   const heavy=smooth(.72,.97,Math.sin(t*.83+1.7*Math.sin(t*.31))),from=Math.sin(t*.53)>0?1:-1
   const gx=2.5*Math.sin(t*2.3)+2*Math.sin(t*3.7+1.3)+1.4*Math.sin(t*5.9+.4)+4.2*heavy*Math.cos(t*.47)
   const gz=2.7*Math.sin(t*2.05+2.1)+2.2*Math.sin(t*3.3+.2)+1.4*Math.sin(t*6.3+1.9)+5*heavy*from
   air.vx+=(gx-20*air.x-2.3*air.vx)*dt;air.vz+=(gz-18*air.z-2.1*air.vz)*dt
   air.x=clamp(air.x+air.vx*dt,-.6,.6);air.z=clamp(air.z+air.vz*dt,-.7,.7)
   air.flail=damp(air.flail,smooth(.10,.40,Math.hypot(air.x,air.z)+.05*Math.hypot(air.vx,air.vz)),7,dt)
   air.phase+=dt*(3.4+10.5*air.flail)
   const cs=Math.cos(h.yaw),sn=Math.sin(h.yaw)
   air.rise=damp(air.rise,smooth(1.4,6.5,h.v.y),5,dt)
   air.ahead=damp(air.ahead,clamp((h.v.x*sn+h.v.z*cs)/5,-1,1),6,dt)
   air.aside=damp(air.aside,clamp((h.v.x*cs-h.v.z*sn)/5,-1,1),6,dt)
}
const turn=new V(),centre=new V(0,.573,0),none=new Quaternion()
// Upright in the shaft of the great tree. The wind comes from below.
export function treadAir(hero:Vooo,t:number){
   const w=air.shaft,r=hero.rig,{x,z,flail,phase,rise,ahead,aside}=air,still=1-.6*rise
   hero.updraft=7*w
   if(w<.003)return
   const about=(.30*Math.sin(t*.71)+.13*Math.sin(t*1.9+1))*still
   r.root.rotation.x+=(.06+.95*x*still+.36*ahead)*w
   r.root.rotation.z+=(1*z*still-.30*aside)*w
   r.root.rotation.y+=about*w
   r.root.position.x+=.075*Math.sin(t*1.7+.5)*still*w
   r.root.position.y+=(.06*Math.sin(t*2.6)+.035*Math.sin(t*4.1+.8))*w
   r.root.position.z+=.06*Math.sin(t*2.1+2)*still*w
   // He bends in the middle to bring his weight back over his feet, and
   // keeps his eyes level.
   r.waist.rotation.x-=(.55*x*still+.12*rise)*w;r.waist.rotation.z-=.55*z*still*w
   r.chest.rotation.z-=.2*z*still*w
   r.head.rotation.x+=(.13*(1-rise)-.30*x*still-.26*rise)*w;r.head.rotation.z-=.35*z*still*w
   r.head.rotation.y+=(.24*Math.sin(t*.93+.6)-.6*about)*w
   for(const {sign,hip,knee,ankle} of r.limbs){
      const step=phase*.62+(sign>0?0:Math.PI),far=(.40+.60*flail)*still
      hip.quaternion.slerp(none,.94*w);knee.quaternion.slerp(none,.94*w);ankle.quaternion.slerp(none,.9*w)
      hip.rotation.x+=(mix(-.34,.10,rise)-.55*Math.sin(step)*far-.35*x)*w
      hip.rotation.z+=(sign*(.12+.20*flail*still)-.50*z*still)*w
      knee.rotation.x+=(mix(.66,.34,rise)+.46*Math.cos(step)*far)*w
      ankle.rotation.x+=(.38+.2*rise+.18*Math.sin(step+1))*w
   }
   for(const limb of r.limbs){
      // The arm on the side he falls away from goes up, the other one down.
      const {sign}=limb,a=phase+sign*1.25,far=(.045+.21*flail)*still
      turn.set(sign*(.43-.05*flail),mix(1.0,.80,rise)+sign*z*.85*still+far*Math.sin(a),mix(.07,-.12,rise)+far*Math.cos(a)-.25*x)
      turn.sub(centre).applyQuaternion(r.root.quaternion).add(r.root.position)
      reach(r,limb,turn.x,turn.y,turn.z,.96*w)
   }
}
