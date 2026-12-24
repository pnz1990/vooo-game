import type {Foe as Opponent} from '../../src/gameplay/enemies'
import type {Hopper} from './places'
import type {Orders,Run} from './run'

// Whatever means Vooo harm. The rules of the fight are the same for all:
// a pebble or a boot from above ends it, a shield sends it flying.
export interface Foe extends Opponent<Run>{
   readonly def:Hopper
   // Some have their own idea of what happens when he runs into them.
   meet?(r:Run,input:Orders):void
}
