import * as T from 'three'
import type {View} from './world'
import {cellsOf,clusters} from './clusters'

// Where the card may not choose for itself (`byHand` in `device.ts`), script does it, by the very same rules as `world.ts`:
// which of many plants are in the picture, near enough and large enough, and which of its shapes a thing shows from here.
// Large meshes come in tiles that never change, for Safari looks through the corners of every part that is new to it.

/** So many of a kind, in this shape: where their places begin in `Hands.seats`, sixteen numbers each. */
export interface Pick{g:T.BufferGeometry;from:number;count:number;
   /** Where they lie on the card, and in which roll. */
   at:number;roll:number}
/** A large mesh in tiles: its corners in another order, and for every tile where it begins, how many corners it has, and its
 * box as the world has it: the middle and half the size. */
interface Tiles{index:T.BufferAttribute;at:Uint32Array;boxes:Float32Array;matrix:T.Matrix4;version:number;spans:number[]}
/** Which corners to draw, begin and number in turn. */
export interface Cut{index:T.BufferAttribute;spans:readonly number[]}
/** Corners in a tile, more or less, and how many a mesh has to have before it is worth it. */
const tile=24000,worth=48000
interface Known{balls:Float32Array;version:number;count:number;matrix:T.Matrix4}
interface Marks{moves?:boolean;into?:unknown;follow?:boolean;stand?:boolean;loose?:boolean;distant?:T.BufferGeometry;viewDistance?:number;relativeRadius?:number;plainShade?:boolean;noMirror?:boolean;levels?:{geometry:T.BufferGeometry;from:number}[]}
const m=new T.Matrix4(),ball=new T.Sphere(),box=new T.Box3()

export class Hands{
   seats=new Float32Array(16*4096)
   tints=new Float32Array(3*4096)
   private used=0
   private readonly known=new WeakMap<T.InstancedMesh,Known>()
   private view!:View
   private readonly eye=new T.Vector3()
   private readonly planes=new Float64Array(24)
   begin(view:View,camera:T.Camera,frustum:T.Frustum){
      this.view=view;this.used=0;this.eye.setFromMatrixPosition(camera.matrixWorld)
      frustum.planes.forEach(({normal:n,constant},i)=>{this.planes.set([n.x,n.y,n.z,constant+Math.max(0,n.y*view.raised)],i*4)})
   }
   /** Is this one of those that stand still in great numbers? */
   many(o:T.Mesh){const d=o.userData as Marks;return (o as T.InstancedMesh).isInstancedMesh===true&&d.stand===true&&!d.loose&&!!o.geometry.index}
   /** The shape a mesh shows from here, if it has several. */
   shape(o:T.Mesh):T.BufferGeometry{
      const {levels}=o.userData as Marks,g=o.geometry
      if(!levels?.length)return g
      const {view}=this
      if(!g.boundingBox)g.computeBoundingBox()
      const away=view.threshold===0?view.wide?55:0:box.copy(g.boundingBox!).applyMatrix4(o.matrixWorld).distanceToPoint(this.eye)
      let now=g
      for(const l of levels)if(away>=l.from)now=l.geometry
      return now
   }
   private readonly tiled=new WeakMap<T.Mesh,Tiles|null>()
   /** Large, standing still, and where its corners lie is known. Cut up when it is asked for the first time. */
   tiles(o:T.Mesh):Tiles|null{
      const had=this.tiled.get(o);if(had!==undefined)return had
      const d=o.userData as Marks,g=o.geometry,{index}=g,cells=index&&index.count>=worth?cellsOf(o):undefined;let t:Tiles|null=null
      if(index&&cells&&!d.levels&&!d.moves&&!d.loose&&!d.into&&!d.follow&&!(o as T.InstancedMesh).isInstancedMesh&&!(o as unknown as T.SkinnedMesh).isSkinnedMesh&&o.frustumCulled&&!g.drawRange.start&&g.drawRange.count>=index.count&&!Array.isArray(o.material)&&!o.material.transparent){
         o.updateWorldMatrix(true,false)
         const c=clusters(g,cells,o.matrixWorld),number=new Uint32Array(c.boxes.buffer),at:number[]=[],boxes:number[]=[];let n=0,low=[0,0,0],high=[0,0,0]
         const close=()=>{if(n){at.push(n);for(let k=0;k<3;k++)boxes.push((low[k]+high[k])/2);for(let k=0;k<3;k++)boxes.push((high[k]-low[k])/2)}}
         for(let i=0;i<c.boxes.length;i+=8){
            if(!n||n>=tile){close();at.push(number[i+3]);n=0;low=[Infinity,Infinity,Infinity];high=[-Infinity,-Infinity,-Infinity]}
            for(let k=0;k<3;k++){low[k]=Math.min(low[k],c.boxes[i+k]-c.boxes[i+4+k]);high[k]=Math.max(high[k],c.boxes[i+k]+c.boxes[i+4+k])}
            n+=number[i+7]
         }
         close()
         t={index:new T.BufferAttribute(c.index,1),at:Uint32Array.from(at),boxes:Float32Array.from(boxes),matrix:o.matrixWorld.clone(),version:index.version,spans:[]}
      }
      this.tiled.set(o,t);return t
   }
   /** What of a large mesh is in the picture. Nothing if it is to be drawn whole, or has moved. */
   cut(o:T.Mesh):Cut|undefined{
      const t=this.tiles(o)
      if(!t||!t.matrix.equals(o.matrixWorld)||o.geometry.index!.version!==t.version)return
      const {boxes:b}=t,p=this.planes,spans:number[]=[]
      next:for(let i=0,j=0;i<t.at.length;i+=2,j+=6){
         for(let k=0;k<24;k+=4)if(p[k]*b[j]+p[k+1]*b[j+1]+p[k+2]*b[j+2]+Math.abs(p[k])*b[j+3]+Math.abs(p[k+1])*b[j+4]+Math.abs(p[k+2])*b[j+5]+p[k+3]<0)continue next
         spans.push(t.at[i],t.at[i+1])
      }
      return {index:t.index,spans}
   }
   private ballsOf(o:T.InstancedMesh):Known{
      const {version}=o.instanceMatrix,k=this.known.get(o)
      if(k&&k.version===version&&k.count===o.count&&k.matrix.equals(o.matrixWorld))return k
      const g=o.geometry,balls=new Float32Array(o.count*4),from=o.instanceMatrix.array
      if(!g.boundingSphere)g.computeBoundingSphere()
      for(let i=0;i<o.count;i++){
         ball.copy(g.boundingSphere!).applyMatrix4(m.fromArray(from,i*16)).applyMatrix4(o.matrixWorld)
         balls[i*4]=ball.center.x;balls[i*4+1]=ball.center.y;balls[i*4+2]=ball.center.z;balls[i*4+3]=ball.radius
      }
      const now={balls,version,count:o.count,matrix:o.matrixWorld.clone()};this.known.set(o,now);return now
   }
   pick(o:T.InstancedMesh):Pick[]{
      const {view,planes:p}=this,d=o.userData as Marks,{clip,threshold}=view,sun=threshold===0
      if(clip&&d.noMirror)return []
      const {balls}=this.ballsOf(o),{x,y,z}=this.eye,w=clip?.736:1,far=Math.min(1e9,d.viewDistance??1e9)*w,far2=far*far
      const {distant}=d,lod=d.relativeRadius?d.relativeRadius**2:0,cut=sun?0:lod||threshold
      // The sun sees one shape of a kind, everybody else the simple one from far away.
      const plain=sun&&lod>0&&(view.wide||d.plainShade===true),wide=this.used+o.count
      if(wide*16>this.seats.length){
         const a=new Float32Array(wide*2*16),b=new Float32Array(wide*2*3);a.set(this.seats);b.set(this.tints);this.seats=a;this.tints=b
      }
      const from=o.instanceMatrix.array,tint=o.instanceColor?.array,{seats,tints}=this,out:Pick[]=[]
      for(const simple of distant?sun?[plain]:[false,true]:[false]){
         const first=this.used;let n=first
         next:for(let i=0,b=0;i<o.count;i++,b+=4){
            const bx=balls[b],by=balls[b+1],bz=balls[b+2],r=balls[b+3],d2=(bx-x)**2+(by-y)**2+(bz-z)**2
            if(!sun&&d2>=far2||clip&&clip*by<-r)continue
            if(distant&&!sun&&(r*r<cut*d2)!==simple)continue
            for(let k=0;k<24;k+=4)if(p[k]*bx+p[k+1]*by+p[k+2]*bz+p[k+3]<-r)continue next
            // Small plants shrink towards their root before they are gone.
            let s=1
            if(!sun){const f=(far2-d2)/(.36*far2);if(f<1)s=f*f*(3-2*f)}
            const at=n*16,q=i*16
            for(let j=0;j<12;j++)seats[at+j]=from[q+j]*s
            seats[at+12]=from[q+12];seats[at+13]=from[q+13];seats[at+14]=from[q+14];seats[at+15]=from[q+15]
            if(tint){tints[n*3]=tint[i*3];tints[n*3+1]=tint[i*3+1];tints[n*3+2]=tint[i*3+2]}
            n++
         }
         this.used=n
         if(n>first)out.push({g:simple?distant!:o.geometry,from:first,count:n-first,at:0,roll:-1})
      }
      return out
   }
   get total(){return this.used}
}
