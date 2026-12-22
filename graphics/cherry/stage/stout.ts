import * as T from 'three'
import {ConvexHull} from 'three/examples/jsm/math/ConvexHull.js'
import {V} from '../../src/math'

// What looks as if one could bump into it or stand on it, one can. The body
// of everything that grows or stands about is taken from the very picture:
// each loose part of a mesh gets a tight skin of its own, and small fry is
// left to be walked through.
export interface Build{
   // Thick enough to matter: this wide both ways, or this tall.
   wide?:number
   tall?:number
   // How much of its girth counts. Leaves give way before the wood does.
   slim?:number
   // How many corners tell enough about its shape.
   corners?:number
   // Only what lies in here.
   within?:(x:number,n:number,y:number)=>boolean
}
const plain=new T.MeshBasicMaterial({side:T.DoubleSide})
// The parts of a mesh that hang together, as lists of their corners.
export function parts(g:T.BufferGeometry){
   const {index,attributes:{position}}=g,count=position.count,up=new Int32Array(count).map((_,i)=>i)
   const find=(a:number)=>{while(up[a]!==a)a=up[a]=up[up[a]];return a}
   const used=new Uint8Array(count),n=index?.count??count,at=(i:number)=>index?index.getX(i):i
   for(let i=0;i<n;i+=3){
      const a=at(i),b=at(i+1),c=at(i+2),r=find(a)
      up[find(b)]=r;up[find(c)]=r;used[a]=used[b]=used[c]=1
   }
   const list=new Map<number,number[]>()
   for(let i=0;i<count;i++)if(used[i]){const r=find(i),l=list.get(r);if(l)l.push(i);else list.set(r,[i])}
   return [...list.values()]
}
const hull=new ConvexHull(),box=new T.Box3(),mid=new V(),size=new V()
export function skins(mesh:T.Mesh,name:string,{wide=.6,tall=.9,slim=1,corners=64,within}:Build={},move?:T.Matrix4){
   const {position}=mesh.geometry.attributes,out:number[]=[]
   for(const part of parts(mesh.geometry)){
      const p=part.map(i=>{const v=new V().fromBufferAttribute(position,i);return move?v.applyMatrix4(move):v})
      box.setFromPoints(p);box.getSize(size);box.getCenter(mid)
      const thin=Math.min(size.x,size.z)
      if(thin<.13||Math.min(thin,size.y*3)<wide&&size.y<tall||within&&!within(mid.x,-mid.z,mid.y))continue
      const step=Math.max(1,Math.floor(p.length/corners)),few=step>1?p.filter((_,i)=>i%step===0):p
      for(const v of few){v.x=mid.x+(v.x-mid.x)*slim;v.z=mid.z+(v.z-mid.z)*slim;v.y=box.min.y+(v.y-box.min.y)*slim}
      if(few.length<4)continue
      hull.setFromPoints(few)
      for(const f of hull.faces){let e=f.edge;for(let i=0;i<3;i++){const q=e.head().point;out.push(q.x,q.y,q.z);e=e.next}}
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(out,3))
   g.setIndex(Array.from({length:out.length/3},(_,i)=>i))
   const m=new T.Mesh(g,plain);m.name=name
   return m
}
// The thing itself, down to a chosen depth under its bark: feet sink into
// moss by a finger's width, and a floor laid along its back stays the floor.
export function itself(mesh:T.Mesh,name:string,sink=.05){
   const m=new T.Mesh(mesh.geometry,plain);m.name=name;m.position.y=-sink
   return m
}
// Only what is as thick as this, however it winds. What a part holds by what
// it takes to wrap it up tells how thick it is.
export function sturdy(mesh:T.Mesh,name:string,thick:number,sink=.05){
   const {index,attributes:{position}}=mesh.geometry,of=new Int32Array(position.count),kept:number[]=[]
   const list=parts(mesh.geometry),room=new Float64Array(list.length),wrap=new Float64Array(list.length),a=new V(),b=new V(),c=new V(),o=new V()
   list.forEach((part,k)=>{for(const i of part)of[i]=k})
   for(let i=0;i<index!.count;i+=3){
      const k=of[index!.getX(i)]
      o.fromBufferAttribute(position,list[k][0])
      a.fromBufferAttribute(position,index!.getX(i)).sub(o);b.fromBufferAttribute(position,index!.getX(i+1)).sub(o);c.fromBufferAttribute(position,index!.getX(i+2)).sub(o)
      room[k]+=a.dot(o.crossVectors(b,c))/6;wrap[k]+=o.crossVectors(b.sub(a),c.sub(a)).length()/2
   }
   for(let i=0;i<index!.count;i+=3){const k=of[index!.getX(i)];if(4*Math.abs(room[k])>=thick*wrap[k])kept.push(index!.getX(i),index!.getX(i+1),index!.getX(i+2))}
   const g=new T.BufferGeometry()
   g.setAttribute('position',position);g.setIndex(kept)
   const m=new T.Mesh(g,plain);m.name=name;m.position.y=-sink
   return m
}
