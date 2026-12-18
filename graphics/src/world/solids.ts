import {Box3,DoubleSide,Group,Mesh,Ray,Vector3} from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'
import {V} from '../math'
import {ground,normalAt} from './land'

export class Solids{
 private chunks:{bounds:Box3,bvh:MeshBVH}[]=[]
 private ray=new Ray()
 constructor(group:Group){
   group.traverse(o=>{
     if(!(o instanceof Mesh)||o.userData.noClip)return
     const bvh=new MeshBVH(o.geometry,{strategy:CENTER})
     this.chunks.push({bounds:bvh.getBoundingBox(new Box3()),bvh})
   })
 }
 hit(from:V,dir:V,max=Infinity){
    this.ray.set(from,dir)
    let result=null
    for(const {bounds,bvh} of this.chunks){
      if(!this.ray.intersectsBox(bounds))continue
      const hit=bvh.raycastFirst(this.ray,DoubleSide,.0005,max)
      if(hit&&hit.distance<max){max=hit.distance;result=hit}
    }
    return result
 }
 top(x:number,z:number,limit=61,normal?:Vector3){
    this.ray.origin.set(x,limit,z)
    this.ray.direction.set(0,-1,0)
    const floor=ground(x,z)
    const hit=this.hit(this.ray.origin,this.ray.direction,limit-floor)
    if(hit&&hit.point.y>floor){
      if(normal&&hit.face)normal.copy(hit.face.normal).multiplyScalar(hit.face.normal.y>=0?1:-1)
      return hit.point.y
    }
    if(normal)normal.copy(normalAt(x,z))
    return floor
 }
}
