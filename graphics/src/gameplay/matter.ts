import {Box3,DoubleSide,Group,InstancedMesh,Matrix4,Mesh,Quaternion,Ray,Vector3,type Object3D} from 'three'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {MeshBVH,CENTER,ExtendedTriangle} from 'three-mesh-bvh'
import {V} from '../math'
import {Solids,type Query} from './solids'

// The picture is the body. Whatever stands on an island is asked for its own
// triangles: whether there is a floor, a wall, a ceiling, or something between
// the lens and Vooo. Nobody describes it a second time, so nothing can be there
// for the eye and not for the feet.

/** Something that moves, together with whoever stands on it. Move `root` as you
 * like, then call place() once in the same step. */
export class Mover{
   readonly bvh:MeshBVH
   readonly now=new Matrix4()
   readonly was=new Matrix4()
   readonly back=new Matrix4()
   readonly bounds=new Box3()
   private readonly local=new Box3()
   /** Nothing stops at it, and it carries nobody, while this is off. */
   on=true
   /** The lens passes through it: whatever wears a paint that makes way. */
   sheer=false
   /** A step on it, for whoever wants to know (crumbling stones, plates). */
   stood=0
   constructor(readonly root:Object3D,filter:(m:Mesh)=>boolean=()=>true){
      root.updateWorldMatrix(true,true,true)
      const home=root.matrixWorld.clone().invert(),at:number[]=[],v=new V(),m4=new Matrix4()
      root.traverse(o=>{
         if(!(o instanceof Mesh)||o instanceof InstancedMesh||o.userData.noClip||!filter(o))return
         const p=o.geometry.getAttribute('position'),index=o.geometry.index
         if(!p?.count)return
         m4.multiplyMatrices(home,o.matrixWorld)
         for(let i=0,n=index?index.count:p.count;i<n;i++){v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m4);at.push(v.x,v.y,v.z)}
      })
      if(!at.length)throw new Error('Nothing solid in '+(root.name||'a mover'))
      const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(at,3))
      this.bvh=new MeshBVH(g,{strategy:CENTER,indirect:true})
      this.bvh.getBoundingBox(this.local)
      this.place();this.was.copy(this.now)
   }
   /** Take over where the picture stands now, and remember where it stood. */
   place(){
      const {root,now,was,back,bounds,local}=this
      was.copy(now)
      if(!this.moved())return
      root.updateWorldMatrix(true,true,true)
      now.copy(root.matrixWorld)
      if(now.equals(was)&&!bounds.isEmpty())return
      back.copy(now).invert()
      bounds.copy(local).applyMatrix4(now)
   }
   // Where it stood at the last look, and all it hangs from. Most of them never stir, and this is asked 120 times a second.
   private readonly stand:number[]=[]
   private moved(){
      const {stand}=this
      let k=0,other=false
      const see=(v:number)=>{if(stand[k]!==v){stand[k]=v;other=true}k++}
      for(let o:Object3D|null=this.root;o;o=o.parent){
         // A matrix somebody sets by hand tells nobody.
         if(!o.matrixAutoUpdate)return true
         const {position:p,quaternion:q,scale:s}=o
         see(o.id);see(p.x);see(p.y);see(p.z);see(q.x);see(q.y);see(q.z);see(q.w);see(s.x);see(s.y);see(s.z)
      }
      if(stand.length!==k){stand.length=k;other=true}
      return other
   }
   get still(){return this.now.equals(this.was)}
   /** Take a point along that stands on it. Returns by how much it has turned. */
   carry(p:V){
      p.applyMatrix4(undo.copy(this.was).invert()).applyMatrix4(this.now)
      ahead.setFromMatrixColumn(this.was,2);const a=Math.atan2(ahead.x,ahead.z)
      ahead.setFromMatrixColumn(this.now,2);const b=Math.atan2(ahead.x,ahead.z)
      return Math.atan2(Math.sin(b-a),Math.cos(b-a))
   }
}
const undo=new Matrix4(),ahead=new V()

export class Matter extends Solids{
   readonly movers:Mover[]=[]
   private readonly beam=new Ray()
   private readonly inner=new Box3()
   private readonly tri=new ExtendedTriangle()
   private readonly tip=new V()
   constructor(){super(new Group())}
   mover(root:Object3D,filter?:(m:Mesh)=>boolean){const m=new Mover(root,filter);this.movers.push(m);return m}
   /** What he stands on, if it can move. */
   under(p:V,reach=.12):Mover|undefined{
      let best:Mover|undefined,top=p.y-reach
      for(const m of this.movers){const y=this.top(m,p.x,p.z,p.y+reach,top);if(y>top){top=y;best=m}}
      return best
   }
   private top(m:Mover,x:number,z:number,limit:number,floor:number){
      const {bounds,bvh,back,now}=m
      if(!m.on||x<bounds.min.x||x>bounds.max.x||z<bounds.min.z||z>bounds.max.z||limit<bounds.min.y||floor>=bounds.max.y)return -Infinity
      const {beam,tip}=this
      beam.origin.set(x,limit,z);beam.direction.set(0,-1,0);beam.applyMatrix4(back)
      const scale=tip.set(0,-1,0).transformDirection(back).length()
      const hit=bvh.raycastFirst(beam,DoubleSide,0,Infinity)
      if(!hit||!scale||!hit.face)return -Infinity
      // Steep faces are walls and not floors, as everywhere.
      if(Math.abs(tip.copy(hit.face.normal).transformDirection(now).y)<=.46)return -Infinity
      return tip.copy(hit.point).applyMatrix4(now).y
   }
   override support(x:number,z:number,floor:number,limit:number){
      let y=super.support(x,z,floor,limit)
      for(const m of this.movers){const t=this.top(m,x,z,limit,y);if(t>y&&t<=limit)y=t}
      return y
   }
   override visit(bounds:Box3,intersectsTriangle:Query){
      if(super.visit(bounds,intersectsTriangle))return true
      const {inner,tri}=this
      for(const m of this.movers){
         if(!m.on||!m.bounds.intersectsBox(bounds))continue
         inner.copy(bounds).applyMatrix4(m.back)
         if(m.bvh.shapecast({intersectsBounds:box=>box.intersectsBox(inner),intersectsTriangle:t=>{
            tri.a.copy(t.a).applyMatrix4(m.now);tri.b.copy(t.b).applyMatrix4(m.now);tri.c.copy(t.c).applyMatrix4(m.now)
            tri.needsUpdate=true
            return intersectsTriangle(tri)
         }}))return true
      }
      return false
   }
   override hit(from:V,dir:V,max=Infinity,past=false){
      let result=super.hit(from,dir,max,past)
      if(result)max=result.distance
      const {beam,tip}=this
      for(const m of this.movers){
         if(!m.on||past&&m.sheer)continue
         beam.set(from,dir)
         if(!m.bounds.containsPoint(from)&&!beam.intersectsBox(m.bounds))continue
         beam.applyMatrix4(m.back)
         const hit=m.bvh.raycastFirst(beam,DoubleSide,.0005,Infinity)
         if(!hit)continue
         const d=tip.copy(hit.point).applyMatrix4(m.now).distanceTo(from)
         if(d<max){max=d;result={...hit,distance:d,point:tip.clone()}}
      }
      return result
   }
}
export const turnOf=(q:Quaternion)=>{const v=new Vector3(0,0,1).applyQuaternion(q);return Math.atan2(v.x,v.z)}
