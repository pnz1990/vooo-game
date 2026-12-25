import {smooth} from '../math'

// Boom… ba-boom. How hard something beats at a moment, from 0 to 1: one long
// beat, and two short ones that answer it.
export function pulse(t:number,span=3.2){
   const s=((t%span)+span)%span,hit=(at:number,long:number)=>s<at?0:smooth(0,.05,s-at)*Math.exp(-(s-at)/long)
   return Math.min(1,hit(.05,.34)+.62*hit(1.15,.16)+.9*hit(1.45,.30))
}
/** Has a beat begun between two moments? */
export const beats=(from:number,to:number,span=3.2)=>Math.floor((from-.05)/span)!==Math.floor((to-.05)/span)
