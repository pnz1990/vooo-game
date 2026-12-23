import * as T from 'three'
import type {Cover} from './horizon'
import type {Sight} from './culling'

type Indices=Uint16Array|Uint32Array

// Static meshes can span several valleys. Keep the GPU vertex attributes,
// normals and material exactly as authored. A much smaller index list
// describes the portions visible to a particular camera. The collision BVH
// and the full shadow atlas always have access to the original geometry.
// While the lens turns, cells come and go at the rim of the picture with every
// frame, and each of them moves all that follows it in the list. So a list is
// made for a little more than the picture, and serves until something is
// missing from it, or until too much in it is out of sight.
const spare=1.3,few=2000,shrunk=.7
// What will rise over the horizon in the next few steps is in it as well.
const soon=1.4
// The cells of a mesh, sorted into blocks. A block that is out of sight
// answers for everything in it.
interface Blocks{cells:Float64Array;boxes:T.Box3[];sizes:Uint32Array;runs:Uint32Array;outer:Float64Array;first:Uint32Array}
class Selection{
   // What the list holds, one flag for each cell.
   held:Uint8Array
   private hint:Uint8Array
   private rim:Uint8Array
   private block:Uint8Array
   // How much of it was in sight when it was made.
   private wanted=0
   private has=0
   buffer?:T.BufferGeometry
   constructor(count:number,blocks:number){
      this.held=new Uint8Array(count);this.block=new Uint8Array(blocks)
      this.hint=new Uint8Array(count);this.rim=new Uint8Array(count)
   }
   geometry(geom:T.BufferGeometry,{cells,boxes,sizes,runs,outer,first}:Blocks,sight:Sight,wide:Sight|undefined,clip:number,horizon?:Cover){
      const {held,hint,rim,block}=this,{length}=held,flat=horizon?.cell!==undefined
      const above=(i:number)=>!clip||(clip>0?cells[6*i+4]>-.06:cells[6*i+1]<.06)
      const hidden=(i:number,pad=0)=>flat?horizon!.cell!(cells,i,pad):!!horizon?.box(boxes[i],pad)
      let included=0,need=0,missing=false
      for(let b=0;b<block.length;b++){
         if(!sight.box(outer,b,block))continue
         for(let i=first[b];i<first[b+1];i++){
            if(!above(i)||!sight.box(cells,i,hint)||hidden(i))continue
            included++;need+=sizes[i]
            if(!held[i])missing=true
         }
      }
      // The sun wants its own cells and no others.
      if(!wide&&need!==this.has)missing=true
      if(included===length)return geom
      if(!included)return null
      if(!this.buffer){
         const g=this.buffer=new T.BufferGeometry()
         for(const a of Object.keys(geom.attributes))g.setAttribute(a,geom.attributes[a])
         const src=geom.index!.array
         const index=src instanceof Uint16Array?new Uint16Array(src.length):new Uint32Array(src.length)
         g.setIndex(new T.BufferAttribute(index,1).setUsage(T.DynamicDrawUsage))
         g.boundingBox=geom.boundingBox
         g.boundingSphere=geom.boundingSphere
         missing=true
      }
      if(missing||need<this.wanted*shrunk&&this.has>need*spare+few){
         this.wanted=need;this.has=0
         for(let i=0;i<length;i++){
            held[i]=above(i)&&(sight.box(cells,i,hint)||wide?.box(cells,i,rim))&&!hidden(i,wide?soon:0)?1:0
            if(held[i])this.has+=sizes[i]
         }
         let end=0
         const attr=this.buffer.index!,list=attr.array
         // Leaves are strewn over many cells and leave short spans. For those a
         // view of the array would cost more than the copy.
         const copy=(from:number,to:number)=>{
            if(to-from>96)list.set(index.subarray(from,to),end)
            else for(let k=from,at=end;k<to;)list[at++]=index[k++]
            end+=to-from
         }
         // Keep coplanar detail in its authored draw order. Fuse adjacent
         // visible spans, including spans from different cells.
         const index=geom.index!.array as Indices
         let start=-1
         for(let i=0;i<runs.length;i+=2){
            if(held[runs[i]]){
               if(start<0)start=i?runs[i-1]:0
            }else if(start>=0){
               copy(start,runs[i-1])
               start=-1
            }
         }
         if(start>=0)copy(start,index.length)
         this.buffer.setDrawRange(0,end)
         attr.clearUpdateRanges()
         attr.addUpdateRange(0,end)
         attr.needsUpdate=true
      }
      return this.buffer
   }
}

export class Facets{
   private source:T.BufferGeometry
   private blocks:Blocks
   private bounds=new T.Box3()
   private view:Selection
   private other:Selection
   private transform:T.Matrix4
   private suppressed=false
   constructor(readonly mesh:T.Mesh,width:number,margin:number){
      this.transform=mesh.matrixWorld.clone()
      const geo=this.source=mesh.geometry
      if(!geo.boundingSphere)geo.computeBoundingSphere()
      const index=geo.index!.array as Indices
      const p=geo.attributes.position.array
      const key=new Map<number,number>()
      const runs:number[]=[],low:number[]=[],high:number[]=[]
      const scale=1/(3*width)
      // Every page sorts a million triangles here before it can open, and
      // most of them lie in the cell of the one before.
      let last=NaN,j=-1
      for(let i=0;i<index.length;i+=3){
         const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
         const ax=p[a],ay=p[a+1],az=p[a+2],bx=p[b],by=p[b+1],bz=p[b+2],cx=p[c],cy=p[c+1],cz=p[c+2]
         const id=Math.floor((ax+bx+cx)*scale)+
            2048*Math.floor((az+bz+cz)*scale)+4194304*Math.floor((ay+by+cy)*scale)
         if(id===last)runs[runs.length-1]=i+3
         else{
            last=id
            const known=key.get(id)
            if(known===undefined){
               key.set(id,j=key.size)
               low.push(Infinity,Infinity,Infinity);high.push(-Infinity,-Infinity,-Infinity)
            }else j=known
            runs.push(j,i+3)
         }
         const k=3*j
         low[k]=Math.min(low[k],ax,bx,cx);low[k+1]=Math.min(low[k+1],ay,by,cy);low[k+2]=Math.min(low[k+2],az,bz,cz)
         high[k]=Math.max(high[k],ax,bx,cx);high[k+1]=Math.max(high[k+1],ay,by,cy);high[k+2]=Math.max(high[k+2],az,bz,cz)
      }
      // Neighbours next to each other: what lies in the same block of four by
      // four by four cells gets one row of numbers.
      const n=key.size,home=(i:number)=>{
         const side=4*width
         return Math.floor((low[3*i]+high[3*i])*.5/side)+2048*Math.floor((low[3*i+2]+high[3*i+2])*.5/side)+4194304*Math.floor((low[3*i+1]+high[3*i+1])*.5/side)
      }
      const homes=Float64Array.from({length:n},(_,i)=>home(i)),order=Array.from({length:n},(_,i)=>i).sort((a,b)=>homes[a]-homes[b]||a-b),rank=new Uint32Array(n)
      order.forEach((old,i)=>{rank[old]=i})
      const sizes=new Uint32Array(n),cells=new Float64Array(6*n),boxes:T.Box3[]=[],first:number[]=[],outer:number[]=[]
      for(let i=0;i<runs.length;i+=2){runs[i]=rank[runs[i]];sizes[runs[i]]+=runs[i+1]-(i?runs[i-1]:0)}
      let block=new T.Box3()
      const close=()=>{if(first.length)outer.push(...block.min.toArray(),...block.max.toArray())}
      order.forEach((old,i)=>{
         const k=3*old,box=new T.Box3(new T.Vector3(low[k],low[k+1],low[k+2]),new T.Vector3(high[k],high[k+1],high[k+2]))
         box.applyMatrix4(this.transform).expandByScalar(margin)
         this.bounds.union(box);boxes.push(box)
         cells.set([box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z],6*i)
         if(!i||homes[old]!==homes[order[i-1]]){close();first.push(i);block=new T.Box3()}
         block.union(box)
      })
      close();first.push(n)
      this.blocks={cells,boxes,sizes,runs:new Uint32Array(runs),outer:new Float64Array(outer),first:new Uint32Array(first)}
      this.view=new Selection(n,first.length-1)
      this.other=new Selection(n,first.length-1)
   }
   restore(){
      if(this.suppressed){
         this.mesh.visible=true
         this.suppressed=false
      }
      this.mesh.geometry=this.source
   }
   select(frustum:T.Frustum,sight:Sight,wide:Sight|undefined,main:boolean,clip:number,horizon?:Cover){
      const m=this.mesh
      if(!m.visible||!m.parent?.visible||!m.matrixWorld.equals(this.transform))return
      if(!frustum.intersectsBox(this.bounds)||horizon?.box(this.bounds)){
         m.visible=false
         this.suppressed=true
         return
      }
      const result=(main?this.view:this.other).geometry(this.source,this.blocks,sight,wide,clip,horizon)
      if(result)m.geometry=result
      else{m.visible=false;this.suppressed=true}
   }
}
