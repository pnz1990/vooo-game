import * as T from 'three'
import type {Fields} from './field'

// Light that comes round the corner. A lattice of points fills an island, and each of them knows what everything round about
// throws back of the sun, and how much of the sky can be seen from there. `tools/lattice.mjs` works it out from the island
// itself: it cuts it into slices as thin as a hand is long, lets the real paints colour them, and follows the light from one
// to the next three times. The answer is a file beside the island's page (`<island>/light.bin`), so a picture pays for two
// looks into a small volume, and nothing is worked out while somebody waits.
// Where something burns, a second layer holds what is thrown back of that, for the sun has nothing to do with it.
//    node tools/lattice.mjs berry      after changing the lie of the land, what stands on it, or its colours
// Without a file every paint looks as it did before: one sky and one ground for all.
/** Four bytes for every point: light and sky. Where something burns as many again, on top. */
export interface Lattice{x:number;y:number;z:number;w:number;h:number;d:number;cell:number;data:Uint8Array}
/** Seven numbers, and then the points. */
const head=7
export function unpack(file:ArrayBuffer):Lattice{
   const [x,y,z,w,h,d,cell]=new Float32Array(file,0,head),data=new Uint8Array(file,4*head)
   if(data.length!==4*w*h*d&&data.length!==8*w*h*d)throw Error(`A lattice of ${w} x ${h} x ${d} does not have ${data.length} bytes`)
   return {x,y,z,w,h,d,cell,data}
}
export function pack({x,y,z,w,h,d,cell,data}:Lattice){
   const file=new Uint8Array(4*head+data.length)
   file.set(new Uint8Array(new Float32Array([x,y,z,w,h,d,cell]).buffer));file.set(data,4*head)
   return file
}
function volume(data:Uint8Array,w:number,h:number,d:number){
   const t=new T.Data3DTexture(data as Uint8Array<ArrayBuffer>,w,h,d)
   t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.unpackAlignment=1
   t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.needsUpdate=true
   return t
}
/** `latticeTune`: how much the bounced light counts, whether there is any, and how far out from a surface the two looks go. */
export const unlit=():Fields=>({latticeVolume:{value:volume(new Uint8Array([0,0,0,255]),1,1,1)},latticeMin:{value:new T.Vector3()},latticeSpan:{value:new T.Vector3(1,1,1)},latticeTune:{value:new T.Vector4(9,0,1.2,3.4)},latticeFire:{value:new T.Vector3()}})
export function kindle(u:Fields,{x,y,z,w,h,d,cell,data}:Lattice,strength=9,fire=3.2){
   const layers=data.length/(4*w*h*d)
   u.latticeFire.value.set(layers>1?fire:0,layers-1,.5/(layers*h));u.latticeVolume.value=volume(data,w,layers*h,d);u.latticeMin.value.set(x,y,z);u.latticeSpan.value.set(w*cell,h*cell,d*cell);u.latticeTune.value.set(strength,1,.45*cell,1.3*cell)
}
/** Fetched while the island is being built. An island that has lost its file is still an island. */
export const fetchLattice=(url:string)=>fetch(url).then(async r=>{
   if(!r.ok)return undefined
   const file=await r.arrayBuffer(),[a,b]=new Uint8Array(file,0,2)
   // It is sent small, whether or not whoever sends it knows how to do that.
   return unpack(a===31&&b===139?await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():file)
}).catch(()=>undefined)
