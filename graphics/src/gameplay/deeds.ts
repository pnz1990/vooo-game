import type {V} from '../math'

// What he does with his hands when he uses something. One list for every
// island: whoever adds a lever gets the arms that pull it.
export type Act='pull'|'turn'|'wind'|'ring'|'drum'|'press'
export interface Deed{
   act:Act
   at:V
   // How long it takes, and how close he stands while he does it.
   span:number
   near:number
   // Where his hands are at work, above his feet.
   high:number
   age:number
}
const acts:Record<string,[act:Act,span:number,near:number,high:number]>={
   switch:['pull',.78,1.02,.95],flap:['turn',1.3,.85,1.0],
   // The first lies flat on its post, the others stand up like a ship's wheel.
   valve:['wind',1.3,.78,1.30],capstan:['wind',1.1,1.0,1.02],air:['turn',1.3,.8,.95],winch:['turn',1.5,.85,.95],lens:['turn',1.2,.95,.95],
   bell:['ring',.7,1.15,1.12],drum:['drum',.8,1.25,1.05],punch:['press',.62,.8,1.0]
}
export function deedFor(o:{kind:string;id:string;at:V}):Deed|undefined{
   const a=acts[o.id==='lowDrum'?'drum':o.kind]
   return a&&{act:a[0],span:a[1],near:a[2],high:a[3],at:o.at,age:0}
}
