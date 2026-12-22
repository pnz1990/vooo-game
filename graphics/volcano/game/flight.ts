import {V,clamp,smooth} from '../../src/math'
import type {Place} from './places'

// Steam draws the rider to the middle of the jet, throws them over the
// crest and sets them down on a target that never moves. The column drawn
// by the world and the ride itself share this curve.
const a=new V(),b=new V()
export function crest(vent:Place){
   const to=vent.target!
   return vent.via??new V(vent.at.x*.62+to.x*.38,Math.max(to.y,vent.at.y)+1.6,vent.at.z*.62+to.z*.38)
}
export const spanOf=(o:Place)=>o.span??Math.max(1.35,.9+Math.abs(o.target!.y-o.at.y)*.14)
export function flight(p:V,from:V,vent:Place,f:number){
   if(vent.ferry){
      const f0=smooth(0,.137,f)
      const s=smooth(.118,.935,f)
      const seat=p.lerpVectors(vent.at,vent.target!,s)
      seat.y+=.14+9.8*Math.sin(Math.PI*s)
      return p.lerpVectors(from,seat,f0)
   }
   const to=vent.target!,via=crest(vent)
   a.lerpVectors(from,vent.at,smooth(0,.16,f)).setY(from.y)
   const t=clamp((f-.02)/.98),s=t<.5?1-(1-t*2)**1.7:1
   if(t<.5){
      // Straight up first. Sideways motion waits until the throat is clear.
      b.lerpVectors(a,via,smooth(.34,1,t*2))
      b.y=from.y+(via.y-from.y)*s
   }else{
      const q=t*2-1
      b.lerpVectors(via,to,q*(1.35-.35*q))
      b.y=via.y+(to.y-via.y)*q**1.75
   }
   return p.copy(b)
}
