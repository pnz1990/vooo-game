import * as T from 'three'
import type {Fields} from './field'

// Light that comes round the corner. A lattice of points fills an island, and each of them knows what everything round about
// throws back of the sun, and how much of the sky can be seen from there. `tools/lattice.mjs` works it out from the island
// itself: it cuts it into slices as thin as a hand is long, lets the real paints colour them, and follows the light from one
// to the next three times. The answer is a file beside the island's page (`<island>/light.bin`), so a picture pays for two
// looks into a small volume, and nothing is worked out while somebody waits.
//    node tools/lattice.mjs berry      after changing the lie of the land, what stands on it, or its colours
// Without a file every paint looks as it did before: one sky and one ground for all.
export interface Lattice{x:number;y:number;z:number;w:number;h:number;d:number;cell:number;data:Uint8Array}
/** Seven numbers, and then four bytes for every point. */
const head=7
export function unpack(file:ArrayBuffer):Lattice{
   const [x,y,z,w,h,d,cell]=new Float32Array(file,0,head),data=new Uint8Array(file,4*head)
   if(data.length!==4*w*h*d)throw Error(`A lattice of ${w} x ${h} x ${d} does not have ${data.length} bytes`)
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
export const unlit=():Fields=>({latticeVolume:{value:volume(new Uint8Array([0,0,0,255]),1,1,1)},latticeMin:{value:new T.Vector3()},latticeSpan:{value:new T.Vector3(1,1,1)},latticeTune:{value:new T.Vector4(9,0,1.2,3.4)}})
export function kindle(u:Fields,{x,y,z,w,h,d,cell,data}:Lattice,strength=9){
   u.latticeVolume.value=volume(data,w,h,d);u.latticeMin.value.set(x,y,z);u.latticeSpan.value.set(w*cell,h*cell,d*cell);u.latticeTune.value.set(strength,1,.45*cell,1.3*cell)
}
/** Fetched while the island is being built. An island that has lost its file is still an island. */
export const fetchLattice=(url:string)=>fetch(url).then(async r=>r.ok?unpack(await r.arrayBuffer()):undefined).catch(()=>undefined)
