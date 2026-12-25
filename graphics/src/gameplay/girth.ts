import type {V} from '../math'

// How thick the things are that stand on every island, for whoever runs into
// them. One place for all four, next to nothing left out: the board of a sign
// is wider than its post, a chest is longer than deep, its lid leans back when
// it is open, and a mushroom has a brim. Measured on the shared models in
// src/environment; checks/girth.spec.ts compares the two.
export interface Thing{kind:string;at:V;angle?:number}
export interface Round{
   x:number;z:number;radius:number;bottom:number;top:number
   // The lens steps round it, the boom is not shortened.
   smallProp?:boolean
   // Only there when the chest is open.
   opened?:boolean
}
type Part=[along:number,before:number,radius:number,bottom:number,top:number,opened?:boolean]
const parts:Record<string,readonly Part[]>={
   sign:[[0,0,.15,-.12,1.34],[-.33,0,.10,.42,.98],[.33,0,.10,.42,.98]],
   lantern:[[0,0,.29,-.12,1.85]],
   stall:[[0,0,.68,-.2,1.66],[-.40,.42,.40,-.2,.9],[0,.42,.42,-.2,.9],[.40,.42,.40,-.2,.9]],
   // A slab on a broad foot, with round shoulders.
   tablet:[[-.52,0,.38,-.3,1.7],[-.17,0,.38,-.3,2.2],[.17,0,.38,-.3,2.2],[.52,0,.38,-.3,1.7]],
   // Two bars on a drum of stone.
   capstan:[[0,0,.46,-.2,1.08]],
   // Somebody who stands there.
   folk:[[0,0,.44,-.2,1.05]],
   chest:[[-.24,0,.29,-.18,.62],[0,0,.29,-.18,.62],[.24,0,.29,-.18,.62],...[-.32,-.11,.11,.32].map((x):Part=>[x,-.45,.14,.2,1.02,true])],
   // From above one lands on the brim; from below one knocks against it.
   spring:[[0,0,.37,-.7,.4],[0,0,.78,.46,.62]],
   mushroom:[[0,0,.42,-.7,.45],[0,0,.82,.52,.7]],
   punch:[[0,0,.38,-.2,.2],[0,0,.24,.2,2.2],[-.33,0,.16,.72,1.75],[.33,0,.16,.72,1.75]],
}
// The kit sets the board of a sign a little askew.
const askew:Record<string,number>={sign:-.32}
export function roundsOf(o:Thing):Round[]{
   const a=(o.angle??0)+(askew[o.kind]??0),c=Math.cos(a),s=Math.sin(a),{x,y,z}=o.at
   return (parts[o.kind]??[]).map(([u,v,radius,bottom,top,opened])=>({x:x+c*u+s*v,z:z-s*u+c*v,radius,bottom:y+bottom,top:y+top,
      ...(o.kind==='spring'||o.kind==='mushroom'?{}:{smallProp:true}),...(opened?{opened}:{})}))
}
