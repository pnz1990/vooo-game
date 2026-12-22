import * as T from 'three'
import type {Cover} from './horizon'

type Indices=Uint16Array|Uint32Array

// Static meshes can span several valleys. Keep the GPU vertex attributes,
// normals and material exactly as authored. A much smaller index list
// describes the portions visible to a particular camera. The collision BVH
// and the full shadow atlas always have access to the original geometry.
class Selection{
   previous:Uint8Array
   buffer?:T.BufferGeometry
   constructor(count:number){
      this.previous=new Uint8Array(count)
   }
   geometry(geom:T.BufferGeometry,cells:T.Box3[],runs:Uint32Array,frustum:T.Frustum,clip:number,horizon?:Cover){
      let included=0,changed=false
      for(let i=0;i<cells.length;i++){
         const b=cells[i]
         const show=(!clip||(clip>0?b.max.y>-.06:b.min.y<.06))&&frustum.intersectsBox(b)&&!horizon?.box(b)
         if(show)included++
         if(this.previous[i]!==+show){
            changed=true
            this.previous[i]=+show
         }
      }
      if(included===cells.length)return geom
      if(!included)return null
      if(!this.buffer){
         const g=this.buffer=new T.BufferGeometry()
         for(const a of Object.keys(geom.attributes))g.setAttribute(a,geom.attributes[a])
         const src=geom.index!.array
         const index=src instanceof Uint16Array?new Uint16Array(src.length):new Uint32Array(src.length)
         g.setIndex(new T.BufferAttribute(index,1).setUsage(T.DynamicDrawUsage))
         g.boundingBox=geom.boundingBox
         g.boundingSphere=geom.boundingSphere
      }
      if(changed){
         let end=0
         const attr=this.buffer.index!
         // Keep coplanar detail in its authored draw order. Fuse adjacent
         // visible spans, including spans from different cells.
         const index=geom.index!.array as Indices
         let start=-1
         for(let i=0;i<runs.length;i+=2){
            if(this.previous[runs[i]]){
               if(start<0)start=i?runs[i-1]:0
            }else if(start>=0){
               const to=runs[i-1]
               attr.array.set(index.subarray(start,to),end)
               end+=to-start
               start=-1
            }
         }
         if(start>=0){
            attr.array.set(index.subarray(start),end)
            end+=index.length-start
         }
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
   private cells:T.Box3[]=[]
   private runs:Uint32Array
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
      for(let k=0;k<low.length;k+=3)this.cells.push(new T.Box3(new T.Vector3(low[k],low[k+1],low[k+2]),new T.Vector3(high[k],high[k+1],high[k+2])))
      this.runs=new Uint32Array(runs)
      for(const box of this.cells){
         box.applyMatrix4(this.transform).expandByScalar(margin)
         this.bounds.union(box)
      }
      this.view=new Selection(this.cells.length)
      this.other=new Selection(this.cells.length)
   }
   restore(){
      if(this.suppressed){
         this.mesh.visible=true
         this.suppressed=false
      }
      this.mesh.geometry=this.source
   }
   select(frustum:T.Frustum,main:boolean,clip:number,horizon?:Cover){
      const m=this.mesh
      if(!m.visible||!m.parent?.visible||!m.matrixWorld.equals(this.transform))return
      if(!frustum.intersectsBox(this.bounds)||horizon?.box(this.bounds)){
         m.visible=false
         this.suppressed=true
         return
      }
      const result=(main?this.view:this.other).geometry(this.source,this.cells,this.runs,frustum,clip,horizon)
      if(result)m.geometry=result
      else{m.visible=false;this.suppressed=true}
   }
}
