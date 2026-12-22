import type {V} from '../../src/math'
import type {Player} from './player'
import type {Floor} from './floor'
import type {Item} from './places'
import type {Journal} from './journal'

// What the cast, the lens and the page need to know about an adventure.
// Each chapter has its own geography, puzzles and guardian behind this.
export interface Mark {id:string;at:V;text:string}
// Over a sea of clouds, a fall ends in one of them.
export interface Fall {at:V;back:V;water:boolean;age:number;speed:number;cloud?:boolean}
export interface Bearer {
   journal:Pick<Journal,'flags'>
   trail:{ember:number}
   spill?:Fall
}
export interface Company extends Bearer {
   readonly hero:Player
   readonly floor:Pick<Floor,'surface'|'cameraDistance'|'rock'>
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
export interface Boom {
   readonly run:{trail:{prize?:Mark}}
   readonly angle:number
   // What the stick is read against, where that is not the picture itself.
   readonly frame?:number
   rotate(yaw:number,up:number):void
   dolly(amount:number):void
   steer(dt:number,forward:number,side:number):void
}
export interface Rolling {hit:number;knock:V}
