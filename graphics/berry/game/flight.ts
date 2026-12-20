import {V,smooth} from '../../src/math'

// The visible air currents and the actual flight share one trajectory.
// Draw the rider into the centre before sweeping out above the ledge.
export function flight(p:V,from:V,flower:V,to:V,f:number,loft=1.343){
   p.lerpVectors(from,flower,smooth(0,.288,f)).lerp(to,smooth(.325,.983,f))
   p.y=from.y+(to.y-from.y)*(1-(1-f)**3)+loft*Math.sin(Math.PI*f)
   return p
}
