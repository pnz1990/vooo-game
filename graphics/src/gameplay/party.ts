import type {V} from '../math'
import type {Scene} from '../camera/scenes'
import type {Player,Support} from './player'

// Over a sea of clouds, a fall ends in one of them.
export interface Fall {at:V;back:V;water:boolean;age:number;speed:number;cloud?:boolean}
export interface Bearer {
   journal:{flags:ReadonlySet<string>}
   trail:{ember:number}
   spill?:Fall
}
export interface Rolling {hit:number;knock:V}
export interface Obstacles{
   hit(origin:V,direction:V,length:number):{distance:number}|null|undefined
   /** How far it is to the nearest solid thing, `room` if there is none so near, and which way leads off it. */
   gap?(at:V,room:number,away:V):number
}
export interface Party{
   readonly hero:Player
   readonly floor:Pick<Support,'surface'>&{rock?:Obstacles}
   readonly journal:{inventory:ReadonlySet<string>;clock:number}
   readonly book:{items:readonly {id:string;at:V;kind:string}[]}
   readonly trail:{ride?:object;scene?:Scene}
   t:number
}
