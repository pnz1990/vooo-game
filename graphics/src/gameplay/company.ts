import type {Bearer,Party} from './party'
import type {V} from '../math'
import type {Player} from './player'
import type {Sfx} from '../../../src/audio/audio'
import type {Item} from './atlas'
import type {Journal} from './journal'

// What the cast, the lens and the page need to know about an adventure.
// Each chapter has its own geography, puzzles and guardian behind this.
export interface Mark {id:string;at:V;text:string}
export type {Fall,Bearer,Rolling} from './party'
// A sound, and where it comes from.
export interface Cue{kind:Sfx;at:V;tone?:number;phrase?:number}
export interface Company extends Bearer {
   readonly hero:Player
   readonly floor:Party['floor']&{cameraDistance(eye:V,direction:V,length?:number):number}
   readonly journal:Journal
   readonly enemies:readonly {p:V;hit:number}[]
   readonly book:{items:Item[]}
   readonly trail:{
      ember:number
      prize?:Mark
      revealAge:number
      opened:Map<string,number>
      ride?:object
      gold(o:Mark):number
   }
   t:number
}
export interface Speaker {p:V;yaw:number;lines:number;saying:number;story?:'before'|'after'}
export type {Boom} from '../../shell/controller'
