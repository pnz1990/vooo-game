import type {V} from '../../src/math'
import type {Hopper} from './places'
import type {Orders,Run} from './run'

// Whatever means Vooo harm. The rules of the fight are the same for all:
// a pebble or a boot from above ends it, a shield sends it flying.
export interface Foe{
   readonly def:Hopper
   readonly p:V
   yaw:number
   // Seconds since it was dealt with, or below zero while it lives.
   hit:number
   // Its feet, as an offset to `p`. A flier has none, but a height to be
   // met at. And where its heart is, for the pebble.
   lift:number
   readonly heart:number
   readonly away:boolean
   // It means no harm any more, and nobody should harm it.
   readonly peace:boolean
   // Pebbles glance off it. The sling would rather have something else.
   readonly hard?:boolean
   step(r:Run,dt:number):void
   calm():void
   bop(r:Run):void
   pop(r:Run):void
   toss(from:V):void
   touch(r:Run):void
   // Some have their own idea of what happens when he runs into them.
   meet?(r:Run,input:Orders):void
}
