import {BufferAttribute,BufferGeometry} from 'three'
import {MeshBVH,CENTER,type SerializedBVH} from 'three-mesh-bvh'

// Sorts the faces of solid things into trees for `bodytree.ts`, beside the thread that builds the island.
export interface Bed{id:number;corners:Float32Array<ArrayBuffer>;index?:Uint32Array<ArrayBuffer>|Uint16Array<ArrayBuffer>}
export interface Planted{id:number;tree:SerializedBVH}
const here=self as unknown as {onmessage:(e:{data:Bed})=>void;postMessage(o:Planted,all:Transferable[]):void}
here.onmessage=({data:{id,corners,index}})=>{
   const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(corners,3));if(index)g.setIndex(new BufferAttribute(index,1))
   const {roots,indirectBuffer,...tree}=MeshBVH.serialize(new MeshBVH(g,{strategy:CENTER,indirect:true}),{cloneBuffers:false})
   here.postMessage({id,tree:{...tree,index:null as unknown as Uint32Array,roots,indirectBuffer}},[...roots as ArrayBuffer[],...indirectBuffer?[indirectBuffer.buffer as ArrayBuffer]:[]])
}
