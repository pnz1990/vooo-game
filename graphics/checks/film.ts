import {PerspectiveCamera} from 'three'
import {Chase} from '../banana/actors/chase'
import {V} from '../src/math'
import type {Hand} from './foreman'

// Looks over the bot's shoulder with the camera of the game, and writes down
// where it could not see him, came too close, or jumped.
export const film=(h:Hand)=>{
   const camera=new PerspectiveCamera(49,16/9,.045,1850),lens=new Chase(camera,h.run),chest=new V(),way=new V()
   lens.reset()
   const seen={frames:0,hidden:0,close:0,jumps:0,ducks:0},where:string[]=[],last=camera.position.clone()
   let far=lens.distance
   let k=0,cut=0
   h.watch=()=>{
      if(++k%2)return
      // It turns as it does for somebody who keeps the stick where he wants to go.
      {const {v,pace}=h.run.hero,a=lens.frame,l=pace>.8?Math.hypot(v.x,v.z)||1:0,e=l?v.x/l:0,n=l?-v.z/l:0;lens.steer(1/60,Math.sin(a)*e+Math.cos(a)*n,Math.cos(a)*e-Math.sin(a)*n)}
      lens.render(1/60)
      const {trail,hero}=h.run
      if(trail.scene||trail.docks.crane.manned){cut=30;last.copy(camera.position);return}
      seen.frames++
      chest.copy(hero.p).y+=.9;way.subVectors(chest,camera.position)
      const d=way.length();way.normalize()
      if(d>.3&&h.run.floor.ray(camera.position,way,d-.3,0,true)<d-.31){seen.hidden++;if(where.length<12)where.push(h.where.join())}
      if(d<1.15)seen.close++
      if(cut>0)cut--
      // It may duck out of the way of a beam in one go, but comes back slowly.
      else if(camera.position.distanceTo(last)>1.1){seen.ducks++;if(lens.distance>far-.6){seen.jumps++;where.push('jump '+h.where.join()+' '+camera.position.distanceTo(last).toFixed(1))}}
      far=lens.distance
      last.copy(camera.position)
   }
   return {seen,where,lens}
}
