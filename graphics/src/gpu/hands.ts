import * as T from 'three'
import type {View} from './world'
import {cellsOf,clusters} from './clusters'

// Where the card may not choose for itself (`byHand` in `device.ts`), script does it, by the very same rules as `world.ts`:
// which of many plants are in the picture, near enough and large enough, and which of its shapes a thing shows from here.
// Large meshes come in tiles that never change, for Safari looks through the corners of every part that is new to it.

/** So many of a kind, in this shape: where the list of them begins in `Hands.picks`. */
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
/** Neighbours are asked together: `order` says who stands beside whom, and every `flock` of them has a ball round all. */
interface Known{balls:Float32Array;order:Uint32Array;flocks:Float32Array;version:number;count:number;matrix:T.Matrix4}
const flock=24
interface Marks{moves?:boolean;into?:unknown;follow?:boolean;stand?:boolean;loose?:boolean;distant?:T.BufferGeometry;viewDistance?:number;relativeRadius?:number;plainShade?:boolean;noMirror?:boolean;levels?:{geometry:T.BufferGeometry;from:number}[]}
const m=new T.Matrix4(),ball=new T.Sphere(),box=new T.Box3()

/** Puts neighbours side by side, by halving the widest side again and again, and lays a ball round every few of them. */
export function flocksOf(balls:Float32Array){
   const n=balls.length/4,order=Uint32Array.from({length:n},(_,i)=>i)
   const halve=(from:number,to:number)=>{
      if(to-from<=flock)return
      const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
      for(let i=from;i<to;i++)for(let k=0;k<3;k++){const v=balls[order[i]*4+k];if(v<low[k])low[k]=v;if(v>high[k])high[k]=v}
      const size=low.map((l,k)=>high[k]-l),k=size.indexOf(Math.max(...size)),middle=from+Math.ceil((to-from)/2/flock)*flock
      order.subarray(from,to).sort((a,b)=>balls[a*4+k]-balls[b*4+k]||a-b)
      halve(from,middle);halve(middle,to)
   }
   halve(0,n)
   const flocks=new Float32Array(Math.ceil(n/flock)*5)
   for(let f=0;f*flock<n;f++){
      const end=Math.min(n,(f+1)*flock),low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];let r=0,least=Infinity
      for(let i=f*flock;i<end;i++){const b=order[i]*4;for(let k=0;k<3;k++){low[k]=Math.min(low[k],balls[b+k]);high[k]=Math.max(high[k],balls[b+k])}}
      const mid=low.map((l,k)=>(l+high[k])/2)
      for(let i=f*flock;i<end;i++){const b=order[i]*4;r=Math.max(r,Math.hypot(balls[b]-mid[0],balls[b+1]-mid[1],balls[b+2]-mid[2])+balls[b+3]);least=Math.min(least,balls[b+3])}
      flocks.set([...mid,r*1.0001+1e-4,least],f*5)
   }
   return {order,flocks}
}

export class Hands{
   /** Which of its kind each of the chosen is, and in the highest eight bits how much of it is left. */
   picks=new Uint32Array(4096)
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
         // Keep the original index order. Only a gap in this mesh needs another draw.
         const n=spans.length,first=t.at[i],length=t.at[i+1]
         if(n&&spans[n-2]+spans[n-1]===first)spans[n-1]+=length
         else spans.push(first,length)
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
      const {order,flocks}=flocksOf(balls),now={balls,order,flocks,version,count:o.count,matrix:o.matrixWorld.clone()};this.known.set(o,now);return now
   }
   pick(o:T.InstancedMesh):Pick[]{
      const {view,planes:p}=this,d=o.userData as Marks,{clip,threshold}=view,sun=threshold===0
      if(clip&&d.noMirror)return []
      const {balls,order,flocks}=this.ballsOf(o),{x,y,z}=this.eye,w=clip?.736:1,far=Math.min(1e9,d.viewDistance??1e9)*w,far2=far*far
      const {distant}=d,lod=d.relativeRadius?d.relativeRadius**2:0,cut=sun?0:lod||threshold
      // The sun sees one shape of a kind, everybody else the simple one from far away.
      const plain=sun&&lod>0&&(view.wide||d.plainShade===true),split=distant&&!sun
      // Each flock is visited once. Keep distant picks in the spare part of the
      // same buffer, then close the gap without disturbing either draw's order.
      const first=this.used,spare=first+o.count,room=split?spare+o.count:spare
      if(room>this.picks.length){const a=new Uint32Array(room*2);a.set(this.picks);this.picks=a}
      const {picks}=this,out:Pick[]=[]
      let n=first,last=spare
      flocks:for(let f=0,e=0;f*flock<o.count;f++,e+=5){
         // First all of a flock at once: is none of them in the picture, or are all of them well inside?
         const fx=flocks[e],fy=flocks[e+1],fz=flocks[e+2],fr=flocks[e+3];let whole=true
         if(!sun){if(Math.sqrt((fx-x)**2+(fy-y)**2+(fz-z)**2)-fr>far||clip&&clip*fy<-fr)continue}
         for(let k=0;k<24;k+=4){const s=p[k]*fx+p[k+1]*fy+p[k+2]*fz+p[k+3];if(s<-fr)continue flocks;if(s<fr)whole=false}
         next:for(let u=f*flock,end=Math.min(o.count,u+flock);u<end;u++){
            const i=order[u],b=i*4,bx=balls[b],by=balls[b+1],bz=balls[b+2],r=balls[b+3],d2=(bx-x)**2+(by-y)**2+(bz-z)**2
            if(!sun&&d2>=far2||clip&&clip*by<-r)continue
            if(!whole)for(let k=0;k<24;k+=4)if(p[k]*bx+p[k+1]*by+p[k+2]*bz+p[k+3]<-r)continue next
            // Small plants shrink towards their root before they are gone.
            let left=255
            if(!sun){const f=(far2-d2)/(.36*far2);if(f<1)left=Math.round(255*f*f*(3-2*f))}
            const pick=(i|left<<24)>>>0
            if(split&&r*r<cut*d2)picks[last++]=pick
            else picks[n++]=pick
         }
      }
      if(n>first)out.push({g:plain&&distant?distant:o.geometry,from:first,count:n-first,at:0,roll:-1})
      if(distant&&last>spare){
         picks.copyWithin(n,spare,last)
         out.push({g:distant,from:n,count:last-spare,at:0,roll:-1})
         n+=last-spare
      }
      this.used=n
      return out
   }
   get total(){return this.used}
}
