import * as T from 'three'
import {rng} from '../math'

// A wood without an end that passes below. One piece of it is laid out and
// comes round again and again; close by stand the trees with all their leaves,
// further off plainer ones, in the distance the plainest, and nothing is drawn
// that nobody sees.
export interface Kind{near:T.BufferGeometry;far:T.BufferGeometry;
   /** For where a tree is no wider than a thumbnail. Without it the wood ends where `far` ends. */
   last?:T.BufferGeometry
   /** The trunk. It is only drawn if `bark` is given and somebody looks from below. */
   wood?:T.BufferGeometry}
export interface DriftStyle{
   kinds:readonly Kind[];paint:T.Material;cutout?:T.Material;bark?:T.Material
   /** How long one piece is, how far to each side it goes, and how far apart the trees stand. */
   long:number;wide:number;gap:number
   ground(x:number,z:number):number
   ink(r:ReturnType<typeof rng>,c:T.Color):void
   size?:readonly [number,number]
   /** Up to where the trees with all their leaves go, the plainer ones, and the plainest. */
   near?:number;far?:number;last?:number
   /** No tree here. `x` is where it stands now. */
   bare?(x:number,z:number):boolean
}
interface Tree{x:number;z:number;kind:number;ink:T.Color;m:T.Matrix4}
/** All that is drawn of one sort: a mesh for each kind of tree, and how many of them there are just now. */
interface Rank{meshes:T.InstancedMesh[];many:number[]}
export class Drift{
   readonly root=new T.Group()
   private readonly trees:Tree[]=[]
   private readonly ranks:Rank[]
   private readonly stems?:Rank
   private readonly frustum=new T.Frustum()
   private readonly m=new T.Matrix4()
   private readonly ball=new T.Sphere()
   private readonly reach:readonly number[]
   constructor(readonly o:DriftStyle){
      const r=rng(4471),{long,wide,gap,kinds}=o,pose=new T.Object3D()
      for(let z=-wide;z<=wide;z+=gap)for(let x=0;x<long;x+=gap){
         const t={x:(x+r(-.42,.42)*gap+long)%long,z:z+r(-.42,.42)*gap,kind:Math.floor(r()*kinds.length*.999),ink:new T.Color(),m:new T.Matrix4()},turn=r(0,6.28),size=r(...(o.size??[.85,1.25])),tall=r(.85,1.25)
         o.ink(r,t.ink);pose.position.set(0,0,0);pose.rotation.set(0,turn,0);pose.scale.set(size,size*tall,size);pose.updateMatrix();t.m.copy(pose.matrix);this.trees.push(t)
      }
      const last=kinds.every(k=>k.last)?[o.last??285]:[],reach=this.reach=[o.near??52,o.far??170,...last]
      // A view takes in less than half of what stands around; a few more, so that nothing is missing where they stand close.
      const make=(name:string,g:(k:Kind)=>T.BufferGeometry,paint:T.Material,from:number,to:number,tint:boolean,first:number):Rank=>{
         const many=Math.ceil((to*to-from*from)*Math.PI/gap/gap/kinds.length*.6)+24
         return {many:kinds.map(()=>0),meshes:kinds.map((k,i)=>{
            const m=new T.InstancedMesh(g(k),paint,many);m.name=`${name} ${i}`;m.frustumCulled=false;m.count=0;m.visible=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
            if(tint){m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(many*3),3);m.instanceColor.setUsage(T.DynamicDrawUsage);if(o.cutout)m.customDepthMaterial=o.cutout}
            // Whatever is near is drawn first, and what it hides costs nothing.
            m.renderOrder=first;m.userData.loose=m.userData.noClip=m.userData.noShade=m.userData.noMirror=true;this.root.add(m);return m})}
      }
      this.ranks=[make('Drifting crowns',k=>k.near,o.paint,0,reach[0],true,0),make('Distant crowns',k=>k.far,o.paint,reach[0],reach[1],true,1)]
      if(last.length)this.ranks.push(make('Crowns at the foot of the mountains',k=>k.last!,o.paint,reach[1],reach[2],true,2))
      if(o.bark)this.stems=make('Trunks below',k=>k.wood!,o.bark,0,reach[1],false,0)
      this.root.name='The wood below'
   }
   /** `gone` metres have passed so far, towards -x. */
   render(camera:T.PerspectiveCamera,gone:number,below=false){
      const {o,trees,ranks,stems,frustum,m,ball,reach}=this,{long}=o,{x:ex,y:ey,z:ez}=camera.position,e=camera.matrixWorld.elements,all=reach.at(-1)!,[near,far]=reach.map(v=>v*v),end=all*all,
         tan=Math.tan(camera.fov*Math.PI/360),wideX=tan*camera.aspect*1.06,deepY=o.ground(ex,ez)+8-ey
      frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      for(const q of ranks)q.many.fill(0)
      stems?.many.fill(0)
      const shift=((gone%long)+long)%long,from=Math.floor((ex-all+shift)/long),to=Math.floor((ex+all+shift)/long)
      for(let k=from;k<=to;k++)for(const t of trees){
         const x=t.x+k*long-shift,z=t.z,dx=x-ex,dz=z-ez,d=dx*dx+dz*dz;if(d>end)continue
         // Most of them are behind him or far off to one side, and that is told in no time.
         const depth=-(e[8]*dx+e[9]*deepY+e[10]*dz);if(depth<-30||Math.abs(e[0]*dx+e[1]*deepY+e[2]*dz)>Math.max(0,depth)*wideX+34)continue
         if(o.bare?.(x,z))continue
         const y=o.ground(x,z);ball.center.set(x,y+11,z);ball.radius=11
         if(!frustum.intersectsSphere(ball))continue
         const rank=ranks[d+(ey-y)**2*.25<near?0:d<far||ranks.length<3?1:2],mesh=rank.meshes[t.kind],i=rank.many[t.kind];if(i>=mesh.instanceMatrix.count)continue
         rank.many[t.kind]++;const a=mesh.instanceMatrix.array as Float32Array;a.set(t.m.elements,i*16);a[i*16+12]=x;a[i*16+13]=y;a[i*16+14]=z;t.ink.toArray(mesh.instanceColor!.array,i*3)
         if(below&&stems&&rank!==ranks[2]){const w=stems.many[t.kind],q=stems.meshes[t.kind];if(w<q.instanceMatrix.count){(q.instanceMatrix.array as Float32Array).set(a.subarray(i*16,i*16+16),w*16);stems.many[t.kind]++}}
      }
      for(const {meshes,many} of stems?[...ranks,stems]:ranks)meshes.forEach((q,i)=>{
         q.count=many[i];q.visible=many[i]>0;if(!q.visible)return
         for(const [b,size] of [[q.instanceMatrix,16],[q.instanceColor,3]] as const)if(b){b.clearUpdateRanges();b.addUpdateRange(0,many[i]*size);b.needsUpdate=true}
      })
   }
}
