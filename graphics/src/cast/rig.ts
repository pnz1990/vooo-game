import * as T from 'three'
import type {Draft} from '../art/mesh'
import {V,clamp} from '../math'

export type Influence=readonly [T.Bone,T.Bone?,number?]
type Weights=(x:number,y:number,z:number,i:number)=>Influence

export class Rig {
 readonly bones:T.Bone[]=[]
 readonly rest=new Map<T.Bone,V>()
 readonly meshes:T.SkinnedMesh[]=[]
 readonly node=new T.Group()
 readonly root=this.joint('Hips',new V(0,.573,0))
 readonly waist=this.joint('Waist',new V(0,.708,0),this.root)
 readonly chest=this.joint('Ribcage',new V(0,.871,.0),this.waist)
 readonly head=this.joint('Head',new V(0,1.032,0),this.chest)
 readonly limbs=[this.limb(-1),this.limb(1)]
 readonly skeleton:T.Skeleton
 // Both hands on something heavy, 0 to 1: what he wears on his arm slides up it.
 heave=0
 constructor(){
    this.node.add(this.root)
    this.node.updateMatrixWorld()
    this.skeleton=new T.Skeleton(this.bones)
    this.node.name='Vooo'
 }
 private joint(name:string,position:V,parent?:T.Bone){
    const b=new T.Bone()
    b.name=name
    this.bones.push(b);this.rest.set(b,position)
    b.position.copy(position)
    if(parent){
       parent.add(b)
       b.position.sub(this.rest.get(parent)!)
    }
    return b
 }
 private limb(sign:number){
    const side=sign===1?'Left':'Right'
    const hip=this.joint(side+' hip',new V(sign*.081,.566,0),this.root)
    const knee=this.joint(side+' knee',new V(sign*.081,.321,.0),hip)
    const ankle=this.joint(side+' ankle',new V(sign*.081,.083,.0),knee)
    const shoulder=this.joint(side+' shoulder',new V(sign*.139,.921,0),this.chest)
    const elbow=this.joint(side+' elbow',new V(sign*.139,.73,0),shoulder)
    const hand=this.joint(side+' wrist',new V(sign*.139,.569,0),elbow)
    return {sign,hip,knee,ankle,shoulder,elbow,hand}
 }
 skin(b:Draft,material:T.Material,name:string,weights:Weights){
   const geo=b.geometry()
   const joints=new Uint16Array(b.count*4)
   const blend=new Float32Array(b.count*4)
   for(let i=0;i<b.count;i++){
     const [a,secondary,f=0]=weights(b.p[i*3],b.p[i*3+1],b.p[3*i+2],i)
     const j=4*i
     joints[j]=this.bones.indexOf(a)
     joints[j+1]=secondary?this.bones.indexOf(secondary):0
     blend[j]=1-clamp(f)
     blend[j+1]=clamp(f)
   }
   geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
   geo.setAttribute('skinWeight',new T.Float32BufferAttribute(blend,4))
   const mesh=new T.SkinnedMesh(geo,material)
   mesh.bind(this.skeleton,new T.Matrix4())
   mesh.name=name
   mesh.frustumCulled=false
   this.meshes.push(mesh)
   this.node.add(mesh)
   return mesh
 }
}
export type Limb=Rig['limbs'][number]
