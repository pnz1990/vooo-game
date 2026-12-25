import {Box3,DoubleSide,Matrix4,Ray,Sphere,type BufferGeometry,type Object3D} from 'three'
import {MeshBVH,CENTER} from 'three-mesh-bvh'
import {V} from '../math'

// The wood of whole groves, for the lens alone: one shape for every kind of
// tree and a transform for every tree. He walks round their trunks as ever.
// What only the lens minds beside wood: cloth on a pole, a beam overhead.
export interface Hung{x:number;z:number;radius:number;bottom:number;top:number;air:true}
export interface Stock{wood:BufferGeometry;list:readonly {mat:Matrix4}[]}
interface Tree{bvh:MeshBVH;back:Matrix4;ball:Sphere}
// Twigs thinner than this pass by the lens, as grass does.
const thin=.062
export class Boughs{
   private readonly trees:Tree[]=[]
   readonly hung:Hung[]=[]
   private readonly ray=new Ray()
   private readonly a=new V();private readonly b=new V();private readonly from=new V()
   private readonly lateral=new V();private readonly vertical=new V()
   private readonly close:Tree[]=[]
   /** Every tree that `plantStand` has planted under these roots, and whatever
    * else there has been hung out for the lens to go round. */
   constructor(...roots:Object3D[]){
      const known=new Map<BufferGeometry,MeshBVH>()
      for(const root of roots)root.traverse(o=>{
         if(o.userData.hung)this.hung.push(...o.userData.hung as Hung[])
         for(const {wood,list} of (o.userData.stock??[]) as Stock[]){
            let bvh=known.get(wood)
            if(!bvh)known.set(wood,bvh=new MeshBVH(wood,{strategy:CENTER,indirect:true}))
            const ball=bvh.getBoundingBox(new Box3()).getBoundingSphere(new Sphere())
            for(const {mat} of list)this.trees.push({bvh,back:mat.clone().invert(),ball:ball.clone().applyMatrix4(mat)})
         }
      })
   }
   get count(){return this.trees.length}
   private first(from:V,unit:V,span:number){
      const {a,b,ray}=this
      let f=1
      for(const {bvh,back} of this.close){
         a.copy(from).applyMatrix4(back);b.copy(from).addScaledVector(unit,span).applyMatrix4(back)
         const l=b.sub(a).length()
         ray.set(a,b.divideScalar(l))
         const hit=bvh.raycastFirst(ray,DoubleSide,.0005/span*l,f*l)
         if(hit)f=Math.min(f,hit.distance/l)
      }
      return f*span
   }
   private gather(from:V,unit:V,span:number){
      const {close,a}=this
      close.length=0
      for(const t of this.trees){
         const d=a.subVectors(t.ball.center,from),r=t.ball.radius+.1
         if(d.lengthSq()>(span+r)**2)continue
         const on=Math.max(0,Math.min(span,d.dot(unit)))
         if(d.addScaledVector(unit,-on).lengthSq()<r*r)close.push(t)
      }
      return close.length
   }
   /** How far a boom of this length gets before there is a bough across it. */
   arm(origin:V,unit:V,span:number){
      if(!this.gather(origin,unit,span))return span
      const mid=this.first(origin,unit,span)
      if(mid>=span)return span
      // Is it as thick as an arm? Then a ray on either side of it meets it, too.
      const {lateral,vertical,from}=this
      lateral.set(-unit.z,0,unit.x);if(lateral.lengthSq()<1e-5)lateral.set(1,0,0);lateral.normalize();vertical.crossVectors(unit,lateral)
      const both=(side:V)=>Math.abs(this.first(from.copy(origin).addScaledVector(side,thin),unit,span)-mid)<.6&&Math.abs(this.first(from.copy(origin).addScaledVector(side,-thin),unit,span)-mid)<.6
      return both(lateral)||both(vertical)?Math.max(0,mid-.24):span
   }
}
