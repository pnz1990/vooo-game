import * as T from 'three'
import {rng} from '../math'

// A wood without an end that passes below. One piece of it is laid out and
// comes round again and again; close by stand the trees with all their leaves,
// further off plainer ones, and nothing is drawn that nobody sees.
export interface Kind{near:T.BufferGeometry;far:T.BufferGeometry;
   /** The trunk. It is only drawn if `bark` is given and somebody looks from below. */
   wood?:T.BufferGeometry}
export interface DriftStyle{
   kinds:readonly Kind[];paint:T.Material;cutout?:T.Material;bark?:T.Material
   /** How long one piece is, how far to each side it goes, and how far apart the trees stand. */
   long:number;wide:number;gap:number
   ground(x:number,z:number):number
   ink(r:ReturnType<typeof rng>,c:T.Color):void
   size?:readonly [number,number]
   /** Up to where the trees with all their leaves go. */
   near?:number
   /** No tree here. `x` is where it stands now. */
   bare?(x:number,z:number):boolean
}
interface Tree{x:number;z:number;y:number;kind:number;turn:number;size:number;tall:number;ink:T.Color;m:T.Matrix4}
export class Drift{
   readonly root=new T.Group()
   private readonly trees:Tree[]=[]
   private readonly near:T.InstancedMesh[]
   private readonly far:T.InstancedMesh[]
   private readonly stems:T.InstancedMesh[]=[]
   private readonly frustum=new T.Frustum()
   private readonly m=new T.Matrix4()
   private readonly ball=new T.Sphere()
   constructor(readonly o:DriftStyle){
      const r=rng(4471),{long,wide,gap,kinds}=o,pose=new T.Object3D()
      for(let z=-wide;z<=wide;z+=gap)for(let x=0;x<long;x+=gap){
         const t={x:(x+r(-.42,.42)*gap+long)%long,z:z+r(-.42,.42)*gap,y:0,kind:Math.floor(r()*kinds.length*.999),turn:r(0,6.28),size:r(...(o.size??[.85,1.25])),tall:r(.85,1.25),ink:new T.Color(),m:new T.Matrix4()}
         o.ink(r,t.ink);pose.position.set(0,0,0);pose.rotation.set(0,t.turn,0);pose.scale.set(t.size,t.size*t.tall,t.size);pose.updateMatrix();t.m.copy(pose.matrix);this.trees.push(t)
      }
      const many=this.trees.length*4,make=(g:T.BufferGeometry,name:string)=>{
         const m=new T.InstancedMesh(g,o.paint,many);m.name=name;m.frustumCulled=false;m.count=0;m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(many*3),3)
         if(o.cutout)m.customDepthMaterial=o.cutout
         m.userData.loose=m.userData.noClip=m.userData.noShade=m.userData.noMirror=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceColor.setUsage(T.DynamicDrawUsage);this.root.add(m);return m}
      this.near=kinds.map((k,i)=>make(k.near,'Drifting crowns '+i));this.far=kinds.map((k,i)=>make(k.far,'Distant crowns '+i));
      if(o.bark)this.stems=kinds.map((k,i)=>{const m=new T.InstancedMesh(k.wood!,o.bark!,many);m.name='Trunks below '+i;m.count=0;m.frustumCulled=false;m.userData.loose=m.userData.noClip=m.userData.noShade=m.userData.noMirror=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(m);return m})
      this.root.name='The wood below'
   }
   /** `gone` metres have passed so far, towards -x. */
   render(camera:T.PerspectiveCamera,gone:number,below=false,reach=170){
      const {o,trees,near,far,frustum,m,ball}=this,{long}=o,{x:ex,y:ey,z:ez}=camera.position,close=(o.near??52)**2,all=reach*reach
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const {stems}=this,n=near.map(()=>0),f=far.map(()=>0),w=stems.map(()=>0),shift=((gone%long)+long)%long,from=Math.floor((ex-reach+shift)/long),to=Math.floor((ex+reach+shift)/long)
      for(let k=from;k<=to;k++)for(const t of trees){
         const x=t.x+k*long-shift,z=t.z,dx=x-ex,dz=z-ez,d=dx*dx+dz*dz;if(d>all||o.bare?.(x,z))continue
         const y=o.ground(x,z);ball.center.set(x,y+11,z);ball.radius=11
         if(!frustum.intersectsSphere(ball))continue
         const list=d+(ey-y)**2*.25<close?near:far,c=list===near?n:f,i=c[t.kind]++;if(i>=list[t.kind].instanceMatrix.count){c[t.kind]--;continue}
         t.m.toArray(list[t.kind].instanceMatrix.array as unknown as number[],i*16);const a=list[t.kind].instanceMatrix.array;a[i*16+12]=x;a[i*16+13]=y;a[i*16+14]=z;t.ink.toArray(list[t.kind].instanceColor!.array as unknown as number[],i*3)
         if(below&&stems.length&&w[t.kind]<stems[t.kind].instanceMatrix.count){const b=stems[t.kind].instanceMatrix.array;for(let e=0;e<16;e++)b[w[t.kind]*16+e]=a[i*16+e];w[t.kind]++}
      }
      stems.forEach((q,i)=>{q.count=w[i];q.visible=w[i]>0;q.instanceMatrix.needsUpdate=true})
      for(const [l,c] of [[near,n],[far,f]] as const)l.forEach((q,i)=>{q.count=c[i];q.visible=c[i]>0;q.instanceMatrix.clearUpdateRanges();q.instanceMatrix.addUpdateRange(0,c[i]*16);q.instanceColor!.clearUpdateRanges();q.instanceColor!.addUpdateRange(0,c[i]*3);q.instanceMatrix.needsUpdate=q.instanceColor!.needsUpdate=true})
   }
}
