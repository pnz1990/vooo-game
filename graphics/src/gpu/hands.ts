import * as T from 'three'
import type {View} from './world'

// Where the card may not choose for itself (`byHand` in `device.ts`), script does it, by the very same rules as `world.ts`:
// which of many plants are in the picture, near enough and large enough, and which of its shapes a thing shows from here.
// Whole meshes are left whole. Safari looks through every list of corners once for each part of it that is drawn.

/** So many of a kind, in this shape: where their places begin in `Hands.seats`, sixteen numbers each. */
export interface Pick{g:T.BufferGeometry;from:number;count:number;
   /** Where they lie on the card, and in which roll. */
   at:number;roll:number}
interface Known{balls:Float32Array;version:number;count:number;matrix:T.Matrix4}
interface Marks{stand?:boolean;loose?:boolean;distant?:T.BufferGeometry;viewDistance?:number;relativeRadius?:number;plainShade?:boolean;noMirror?:boolean;levels?:{geometry:T.BufferGeometry;from:number}[]}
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
