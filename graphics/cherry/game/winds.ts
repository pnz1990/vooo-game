import {CatmullRomCurve3} from 'three'
import {V,clamp,smooth} from '../../src/math'
import type {Place} from './places'

// A petal stream is a road with no floor. The rider is carried along its
// line and may lean anywhere inside it. The strokes and the petals that the
// world draws follow the very same curve.
const curves=new Map<Place,CatmullRomCurve3>()
export function lineOf(o:Place){
   let c=curves.get(o)
   if(!c){
      c=new CatmullRomCurve3(o.line!,false,'centripetal')
      c.arcLengthDivisions=600
      curves.set(o,c)
   }
   return c
}
export const reach={side:2.5,up:1.7}
export const pace=14.2
export const spanOf=(o:Place)=>o.span??(o.line?lineOf(o).getLength()/pace:Math.max(1.35,.9+Math.abs(o.target!.y-o.at.y)*.14))
// Slow at both ends, quick over the vista.
export const eased=(f:number)=>f-.5*Math.sin(Math.PI*2*f)/(Math.PI*2)
export interface Frame{at:V;way:V;side:V;up:V}
export const frame=():Frame=>({at:new V(),way:new V(),side:new V(),up:new V()})
export function along(o:Place,f:number,out:Frame){
   const c=lineOf(o),g=clamp(f)
   c.getPointAt(g,out.at)
   c.getTangentAt(g,out.way)
   out.side.set(-out.way.z,0,out.way.x).normalize()
   out.up.crossVectors(out.side,out.way)
   return out
}
// Mushrooms and warm updrafts throw their rider in one clean arc.
const a=new V()
export function toss(p:V,from:V,o:Place,f:number){
   const to=o.target!,rise=Math.max(to.y,from.y)+(o.crest??1.9),t=clamp(f)
   a.lerpVectors(from,o.at,smooth(0,.12,t)).setY(from.y)
   const top=.56,s=t<top?1-(1-t/top)**2:1-((t-top)/(1-top))**2
   p.lerpVectors(a,to,smooth(.06,1,t))
   p.y=t<top?from.y+(rise-from.y)*s:to.y+(rise-to.y)*s
   return p
}
