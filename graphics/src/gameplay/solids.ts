import {Box3,BufferGeometry,Float32BufferAttribute,DoubleSide,Group,InstancedMesh,Matrix4,Mesh,Ray,type Object3D} from 'three'
import type {ExtendedTriangle} from 'three-mesh-bvh'
import {V} from '../math'
import {BodyTree} from './bodytree'

const identity=new Matrix4()
type Region={bounds:Box3,tree:BodyTree,name:string,sheer?:boolean}
// Only where it is matters to a body, not its colours.
function placed(source:BufferGeometry,mat:Matrix4){
   const g=new BufferGeometry();g.setAttribute('position',source.getAttribute('position').clone().applyMatrix4(mat));g.setIndex(source.index);return g
}
export interface Post{x:number;z:number;radius:number;bottom:number;top:number;smallProp?:boolean}
export type Query=(triangle:ExtendedTriangle)=>boolean|void

// All spatial queries take world coordinates. Rigid, authored meshes with
// parents (the cottage in particular) get a transformed collision copy.
// MeshBVH's index can be reordered without changing the rendered geometry.
export class Solids{
 private chunks:Region[]=[]
 // Slender things that only shoulders meet, for the floor to take up.
 readonly posts:Post[]=[]
 private ray=new Ray()
 private castBox=new Box3()
 private offsetRay=new V()
 private lateral=new V()
 private vertical=new V()
 private about=new Box3()
 private skin=new V()
 private overlaps=(box:Box3)=>box.intersectsBox(this.castBox)
 constructor(group:Group){
   this.add(group)
 }
 add(group:Object3D,filter:(m:Mesh)=>boolean=()=>true){
   this.take(group,o=>!o.userData.noClip&&filter(o))
 }
 // Dressing that one can walk up to: solid for him, while the lens looks past.
 // `keep` tells by the highest corner of a face whether it is worth a body.
 dress(group:Object3D,names:RegExp,keep?:(top:V)=>boolean){
   this.take(group,o=>names.test(o.name),true,keep)
 }
 private take(group:Object3D,filter:(m:Mesh)=>boolean,sheer=false,keep?:(top:V)=>boolean){
   // Forced: a body placed by a matrix of its own never asks to be moved, and
   // would be left lying in the middle of the map.
   group.updateWorldMatrix(true,true,true)
   group.traverse(o=>{
     if(!(o instanceof Mesh)||o instanceof InstancedMesh||!filter(o))return
     const source=o.geometry
     if(!source.getAttribute('position')?.count||source.index?.count===0)return
     let geo=o.matrixWorld.equals(identity)&&source.index&&!keep?source:placed(source,o.matrixWorld)
     if(keep){
        const p=geo.getAttribute('position'),{index}=geo,n=index?index.count:p.count,spot=new V(),at:number[]=[],known=new Int8Array(p.count)
        // Many faces have their highest corner in common, and what is asked of it is often the ground below.
        for(let i=0;i<n;i+=3){
           const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2
           let top=a;if(p.getY(b)>p.getY(top))top=b;if(p.getY(c)>p.getY(top))top=c
           if((known[top]||=keep(spot.fromBufferAttribute(p,top))?1:-1)>0)for(const k of [a,b,c])at.push(p.getX(k),p.getY(k),p.getZ(k))
        }
        if(!at.length)return
        geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(at,3))
     }
     const tree=new BodyTree(geo)
     this.chunks.push({bounds:tree.bounds,tree,name:o.name,sheer:sheer||o.userData.sheer})
   })
 }
 // Analytic grading gives a smooth floor. The steep sides of the actual
 // triangulated land still need a wall at the edge of the player's body.
 cliffs(tiles:Group,playable:Box3){
   const points:number[]=[]
   const a=new V(),b=new V(),c=new V(),ab=new V(),norm=new V()
   for(const m of tiles.children){
      if(!(m instanceof Mesh))continue
      const {index,attributes:{position},boundingBox}=m.geometry
      if(!index||!playable.intersectsBox(boundingBox))continue
      for(let i=0;i<index.count;i+=3){
          a.fromBufferAttribute(position,index.getX(i))
          b.fromBufferAttribute(position,index.getX(i+1))
          c.fromBufferAttribute(position,index.getX(i+2))
          if(!playable.containsPoint(a)&&!playable.containsPoint(b)&&!playable.containsPoint(c))continue
          norm.subVectors(c,a).cross(ab.subVectors(b,a))
          if(norm.y*norm.y>norm.lengthSq()*.312)continue
          points.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
      }
   }
   if(!points.length)return
   const geo=new BufferGeometry()
   geo.setAttribute('position',new Float32BufferAttribute(points,3))
   const tree=new BodyTree(geo)
   this.chunks.push({bounds:tree.bounds,tree,name:'Land walls'})
 }
 /** The corners of everything solid, one body after another, for whoever wants to go over all of it once. */
 *bodies():Iterable<BufferGeometry>{for(const {tree} of this.chunks)yield tree.geo}
 visit(bounds:Box3,intersectsTriangle:Query){
    this.castBox.copy(bounds)
    for(const part of this.chunks){
       if(!part.bounds.intersectsBox(bounds))continue
       if(part.tree.bvh.shapecast({intersectsBounds:this.overlaps,intersectsTriangle}))return true
    }
    return false
 }
 /** How far it is to the nearest face, `room` if there is none so near, and which way leads off it. */
 gap(at:V,room:number,away:V){
    const {about,skin}=this
    about.min.copy(at).subScalar(room);about.max.copy(at).addScalar(room)
    let gap=room
    this.visit(about,face=>{
       face.closestPointToPoint(at,skin)
       const d=skin.distanceTo(at)
       if(d<gap&&d>.004){gap=d;away.subVectors(at,skin).divideScalar(d)}
    })
    return gap
 }
 // `past` looks through what opens up by itself between the lens and Vooo.
 hit(from:V,dir:V,max=Infinity,past=false){
    this.ray.set(from,dir)
    let result=null
    for(const {bounds,tree,sheer} of this.chunks){
      if(past&&sheer||!this.ray.intersectsBox(bounds))continue
      const hit=tree.bvh.raycastFirst(this.ray,DoubleSide,.0005,max)
      if(hit&&hit.distance<max){max=hit.distance;result=hit}
    }
    return result
 }
 // Cast the edges of the near plane as well as its centre. A single
 // centre ray often slips through a narrow gap at the edge of a cliff.
 arm(origin:V,unit:V,span:number,radius=.104){
    this.lateral.set(-unit.z,0,unit.x)
    if(this.lateral.lengthSq()<.00001)this.lateral.set(1,0,0)
    this.lateral.normalize()
    this.vertical.crossVectors(unit,this.lateral)
    let d=span
    for(let i=-2;i<=2;i++){
       this.offsetRay.copy(origin).addScaledVector(Math.abs(i)===2?this.lateral:this.vertical,Math.sign(i)*radius)
       const hit=this.hit(this.offsetRay,unit,d+.111,true)
       if(hit)d=Math.min(d,hit.distance-.111)
    }
    return Math.max(0,d)
 }
 // A short down ray for feet and landing, with a separate upper limit
 // for each layer. Never replace the path by a ceiling above a walker.
 support(x:number,z:number,floor:number,limit:number){
    if(limit<=floor)return floor
    this.ray.origin.set(x,limit,z)
    this.ray.direction.set(0,-1,0)
    for(const {bounds,tree} of this.chunks){
       if(limit<bounds.min.y||floor>=bounds.max.y||x<bounds.min.x||x>bounds.max.x||
          z<bounds.min.z||z>bounds.max.z)continue
       const hit=tree.bvh.raycastFirst(this.ray,DoubleSide,0,limit-floor)
       if(hit&&hit.point.y>floor&&Math.abs(hit.face?.normal.y??0)>.46)floor=hit.point.y
    }
    return floor
 }
}
