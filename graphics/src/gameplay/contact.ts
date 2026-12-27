import {Box3,Line3} from 'three'
import type {ExtendedTriangle} from 'three-mesh-bvh'
import {V} from '../math'
import type {Solids} from './solids'

// Vooo is about 1.45 m tall. Even a terminal fall moves 0.20 m per fixed
// step. Keep the radius larger, including on the shortest axis of contact.
export const bodyRadius=.253
export const bodyHeight=1.464
const separation=.00012

export class Contact {
 private axis=new Line3()
 private bounds=new Box3()
 private stone=new V()
 private actor=new V()
 private normal=new V()
 private candidate=new V()
 private before=new V()
 private best=0
 private peak=0
 private next=new V()
 private sign=0
 constructor(readonly world:Solids){}
 private set(p:V){
    const {axis,bounds}=this
    axis.start.copy(p).y+=bodyRadius
    axis.end.copy(p).y+=bodyHeight-bodyRadius
    bounds.min.copy(axis.start).addScalar(-bodyRadius)
    bounds.max.copy(axis.end).addScalar(bodyRadius)
 }
 // Most faces a search hands over are near him and no more. To one side of all three corners, or on one side of the plane
 // they lie in, no exact distance is needed to know that he does not touch it.
 private clear({a,b,c}:ExtendedTriangle){
    const {x,y,z}=this.axis.start,far=bodyRadius*1.000001,top=this.axis.end.y+far
    if(a.x<x-far&&b.x<x-far&&c.x<x-far||a.x>x+far&&b.x>x+far&&c.x>x+far||a.z<z-far&&b.z<z-far&&c.z<z-far||a.z>z+far&&b.z>z+far&&c.z>z+far||
       a.y<y-far&&b.y<y-far&&c.y<y-far||a.y>top&&b.y>top&&c.y>top)return true
    const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const low=nx*(x-a.x)+ny*(y-a.y)+nz*(z-a.z),high=low+ny*(this.axis.end.y-y),near=Math.min(Math.abs(low),Math.abs(high))
    return low*high>0&&near*near>far*far*(nx*nx+ny*ny+nz*nz)
 }
 private check=(tri:ExtendedTriangle)=>{
    if(this.clear(tri))return
    const {axis,actor,stone,normal}=this
    const distance=tri.closestPointToSegment(axis,stone,actor)
    if(distance>=bodyRadius-separation)return
    const depth=bodyRadius-distance
    if(depth<=this.best)return
    this.best=depth
    normal.subVectors(actor,stone)
    if(distance>1.e-7)normal.multiplyScalar(1/distance)
    else {
       tri.getNormal(normal)
       if(normal.dot(this.next.subVectors(this.before,stone))<0)normal.negate()
    }
    const vertical=normal.y
    // The lower and upper caps can rest on walkable faces. Sliding along
    // a steep face must never convert forward input into a free climb.
    if(vertical>.6&&stone.y<axis.start.y-.054){
       this.candidate.set(0,(depth+separation)/vertical,0)
    }else if(vertical<-.63&&stone.y>axis.end.y+.051){
       this.candidate.set(0,(depth+separation)/vertical,0)
    }else{
       normal.y=0
       const horizontal=Math.max(1.e-9,normal.length())
       this.candidate.copy(normal).multiplyScalar((depth+separation)/(horizontal*horizontal))
    }
 }
 // Each pass resolves the deepest contact first, then refreshes the
 // broad phase. This avoids summing impulses from adjacent triangles.
 solve(p:V,previous:V){
    this.sign=0
    this.before.copy(previous).y+=bodyHeight*.5
    const {world,bounds,candidate}=this
    for(let i=0;i<9;i++){
       this.best=0
       this.set(p)
       world.visit(bounds,this.check)
       if(this.best===0)return this.sign
       // At the edge of a thin cap a near-vertical normal can project
       // a tiny overlap several metres sideways. Never move through the
       // next wall or over a gap to satisfy a contact on this one.
       if(candidate.lengthSq()>bodyRadius*bodyRadius){
          // If a loaded or inspected position starts inside geometry
          // the old position is also invalid. Ease it out in bounded
          // steps, refreshing the nearby faces between projections.
          if(this.best>bodyRadius*.975)candidate.setLength(bodyRadius)
          else {p.copy(previous);return 0}
       }
       if(candidate.y>.0001)this.sign=1
       else if(candidate.y<-.0001)this.sign=-1
       p.add(candidate)
    }
    // In a concave corner a failed move is preferable to forcing the
    // capsule through a thinner neighbour.
    if(this.penetration(p)>.005){
       p.copy(previous)
       return 0
    }
    return this.sign
 }
 private measure=(tri:ExtendedTriangle)=>{
    if(this.clear(tri))return
    this.peak=Math.max(this.peak,bodyRadius-tri.closestPointToSegment(this.axis,this.stone,this.actor))
 }
 penetration(p:V){
    this.set(p)
    this.peak=0
    this.world.visit(this.bounds,this.measure)
    return this.peak
 }
}
