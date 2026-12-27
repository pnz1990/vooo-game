import {Box3,type BufferAttribute,type BufferGeometry} from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'
import {V} from '../math'
import type {Bed,Planted} from './planter'

// The faces of something solid, sorted so that a foot or the lens finds the few it is near. Sorting them all is half a
// second of an island's loading, and nobody touches anything before the curtain is up: so it is done by other cores while
// the island goes on being built. Whoever asks sooner gets his answer all the same, sorted on the spot. Which of the two
// did it makes no difference to any answer. Where there are no workers, as in the checks, all of it is done when asked for.
const waiting=new Map<number,BodyTree>()
let crew:Worker[]|null|undefined,last=0
function hands(){
   if(crew===undefined)try{
      crew=typeof Worker==='undefined'?null:Array.from({length:Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-2))},()=>{
         const w=new Worker(new URL('./planter.ts',import.meta.url),{type:'module'})
         w.onmessage=({data:{id,tree}}:MessageEvent<Planted>)=>{const t=waiting.get(id);if(t){waiting.delete(id);t.take(tree)}if(!waiting.size)home()}
         w.onerror=()=>{waiting.clear();home();crew=null}
         return w
      })
   }catch{crew=null}
   return crew
}
/** They are not needed again once an island stands. If they should be, new ones come. */
function home(){for(const w of crew??[])w.terminate();crew=undefined}
export class BodyTree{
   private made?:MeshBVH
   private readonly id=++last
   /** A hair wider than the faces, so that nothing is ever passed over. */
   readonly bounds=new Box3()
   constructor(private readonly geo:BufferGeometry){
      const p=geo.getAttribute('position') as BufferAttribute,i=geo.index,v=new V()
      for(let k=0,n=i?i.count:p.count;k<n;k++)this.bounds.expandByPoint(v.fromBufferAttribute(p,i?i.getX(k):k))
      this.bounds.expandByScalar(1e-4)
      // A handful is sorted sooner than it is sent.
      if((i?i.count:p.count)<1500||!(p.array instanceof Float32Array)||(p as {isInterleavedBufferAttribute?:boolean}).isInterleavedBufferAttribute)return
      const all=hands();if(!all)return
      const bed:Bed={id:this.id,corners:p.array.slice() as Float32Array<ArrayBuffer>,index:i?.array.slice() as Bed['index']}
      waiting.set(this.id,this)
      all[this.id%all.length].postMessage(bed,[bed.corners.buffer,...bed.index?[bed.index.buffer]:[]])
   }
   take(tree:Planted['tree']){this.made??=MeshBVH.deserialize(tree,this.geo,{setIndex:false})}
   get bvh(){
      if(!this.made){waiting.delete(this.id);this.made=new MeshBVH(this.geo,{strategy:CENTER,indirect:true});if(!waiting.size&&crew)home()}
      return this.made
   }
}
