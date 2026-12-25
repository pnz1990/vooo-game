import {piping} from '../cast/form'
import type {Draft} from '../art/mesh'
import {V,TAU} from '../math'

// Signs that are carved into stone and can glow: one glance says what a door,
// a bowl or a ring is about, without a word to read.
export type Sigil='water'|'breath'|'stone'|'leaves'|'wind'
type Line=[x:number,y:number][]
const curve=(n:number,f:(k:number)=>[number,number]):Line=>Array.from({length:n+1},(_,i)=>f(i/n))
const lines:Record<Sigil,Line[]>={
   // A boot with a wing at its ankle.
   wind:[[[-.10,.52],[-.12,-.30],[-.16,-.74],[.72,-.74],[.80,-.58],[.66,-.40],[.34,-.26],[.30,.52],[-.10,.52]],[[-.16,-.02],[-.52,.20],[-.80,.62],[-.42,.52]],[[-.42,.52],[-.62,.92],[-.20,.62]],[[-.16,-.22],[-.60,-.12],[-.94,.16],[-.58,.24]]],
   // A drop, and a wave in it.
   water:[curve(28,k=>{const a=k*TAU,w=Math.sin(a/2);return [Math.sin(a)*.66*Math.pow(w,1.1),.98*Math.cos(a)*(Math.cos(a)>0?1:.78)-.12]}),curve(12,k=>[(k-.5)*.62,-.36+.10*Math.sin(k*TAU)])],
   // What comes out of a nose: a curl of air, and two more that follow it.
   breath:[curve(30,k=>{const a=k*TAU*1.45,r=.12+.40*k;return [.24+Math.cos(a+2.2)*r,.26+Math.sin(a+2.2)*r]}),curve(10,k=>[-.92+k*1.36,-.42+.12*Math.sin(k*3.1)]),curve(8,k=>[-.62+k*1.02,-.74+.10*Math.sin(k*3.1)])],
   // Three rings, turned against each other.
   stone:[[.92,.5],[.60,2.3],[.28,4.2]].map(([r,a])=>curve(26,k=>{const q=a+.42+k*(TAU-.84);return [Math.cos(q)*r,Math.sin(q)*r]})),
   // A leaf with its veins.
   leaves:[curve(26,k=>{const a=k*TAU;return [Math.sin(a)*.58*Math.pow(Math.abs(Math.sin(a/2)),.5),-Math.cos(a)*.94]}),curve(8,k=>[0,-1.05+k*1.75]),...[-1,1].flatMap(e=>[[-.42,-.10],[.02,.30]].map(([a,b])=>curve(5,k=>[e*k*.38,a+(b-a)*k] as [number,number])))]
}
/** Flat, facing +z, about one metre across at size .5. */
export function sigil(b:Draft,kind:Sigil,at:V,size:number,ink=0xffffff,wide=.075,place=(p:V)=>p){
   for(const l of lines[kind])piping(b,l.map(([x,y])=>place(new V(x*size,y*size,0)).add(at)),wide*size*1.4,ink,6,1)
}
