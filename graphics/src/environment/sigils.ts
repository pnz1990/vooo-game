import {Ray,type BufferAttribute} from 'three'
import {oval} from '../art/loft'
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
/** For a stone that is worn and not quite even: brings a point to its outermost face there, seen along `way`. Whatever
 * was put a hand's breadth before the middle of such a stone is half sunk into it, or all of it. */
export function onto(stone:Draft,way:V,proud=.006){
   const g=stone.geometry(),p=g.attributes.position as BufferAttribute,index=g.index!,faces:[V,V,V][]=[],n=new V(),hit=new V(),ray=new Ray()
   for(let k=0;k<index.count;k+=3){
      const t=[0,1,2].map(j=>new V().fromBufferAttribute(p,index.getX(k+j))) as [V,V,V]
      if(n.subVectors(t[1],t[0]).cross(hit.subVectors(t[2],t[0])).dot(way)>0)faces.push(t)
   }
   return (q:V)=>{
      ray.origin.copy(q).addScaledVector(way,2);ray.direction.copy(way).negate();let far=Infinity
      for(const [a,b,c] of faces)if(ray.intersectTriangle(a,b,c,true,hit))far=Math.min(far,ray.origin.distanceTo(hit))
      return far<4?q.addScaledVector(way,2-far+proud):q
   }
}
/** Flat, facing +z, about one metre across at size .5. `lay` puts every point where it belongs at the end, see `onto`. */
export function sigil(b:Draft,kind:Sigil,at:V,size:number,ink=0xffffff,wide=.075,place=(p:V)=>p,lay?:(p:V)=>V){
   const r=wide*size*1.4
   for(const l of lines[kind]){
      // A long stroke has to follow the stone between its ends, too.
      const q=lay?l.flatMap(([x,y],i):Line=>{const [u,v]=l[i-1]??[x,y],n=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)/.12));return i?Array.from({length:n},(_,k)=>[u+(x-u)*(k+1)/n,v+(y-v)*(k+1)/n]):[[x,y]]}):l,
         p=q.map(([x,y])=>{const o=place(new V(x*size,y*size,0)).add(at);return lay?lay(o):o});piping(b,p,r,ink,6,1)
      // Where a line comes back to its beginning the two ends leave a notch between them.
      if(p[0].distanceTo(p.at(-1)!)<.01)oval(b,p[0],r,r,r,ink,{segments:12,steps:8})
   }
}
