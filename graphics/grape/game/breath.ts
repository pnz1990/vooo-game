import {smooth} from '../../src/math'

// Everything on this island keeps time with one very slow breath: the wind out
// of the caves, the leaves over them, the vapour on the lake, and the music.
export const span=9.6,out=3.4
/** `wind` runs from 0 to 1 while air streams out, `chest` from 0 to 1 as she fills up. */
export function breath(t:number){
   const f=((t%span)+span)%span
   return {phase:f,wind:smooth(0,.55,f)*smooth(out,out-.8,f),chest:f<out?1-smooth(.1,out,f):smooth(out+.3,span-.4,f),soon:smooth(span-1.6,span-.2,f)}
}
