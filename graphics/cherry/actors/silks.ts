import * as T from 'three'
import {V,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Silk} from '../game/silks'
import {blossom} from '../render/props'

// The caterpillars of the crown. Plump as a dumpling and green as the first
// leaf, with a blossom for a hat. Each hangs on a thread by its tail, curled
// like a comma, and looks at the world the right way up.
const leaf=0x9fbf57,lime=0xd3dd86,moss=0x6f8d43,cream=0xfff0d4,coral=0xe5735f,ink=0x2c2230
// From the tail, where the thread is, down the back and round to the chin.
const bend:[y:number,z:number,r:number][]=[[.50,-.02,.085],[.40,-.12,.135],[.24,-.20,.180],[.05,-.23,.205],[-.14,-.18,.215],[-.27,-.03,.205],[-.27,.15,.190]]
const head=new V(0,-.10,.27)
function body(){
   const b=new Draft(),r=rng(77),c=new T.Color(),white=new T.Color(0xfffbe6)
   bend.forEach(([y,z,q],i)=>{
      const at=new V(0,y,z),pale=i%2===0
      oval(b,at,q*1.04,q,q*1.02,pale?lime:leaf,{segments:24,steps:12,pigment:(k,_a,h)=>k.set(pale?lime:leaf).lerp(new T.Color(moss),.34*smooth(.2,-1,h/q)),mask:()=>[1,.2,.2]})
      // Coral spots down either side, and soft hair on the back.
      for(const s of [-1,1])if(i&&i<6)oval(b,at.clone().add(new V(s*q*.90,.02,-.02)),.030,.046,.046,coral,{segments:10,steps:5})
      const [y0,z0]=bend[Math.max(0,i-1)],[y1,z1]=bend[Math.min(6,i+1)],way=new V(0,y1-y0,z1-z0).normalize(),back=new V(0,-way.z,way.y)
      for(let j=0;j<13;j++){
         const a=r(-1.25,1.25),n=back.clone().multiplyScalar(Math.cos(a)).add(new V(Math.sin(a),0,0)).addScaledVector(way,r(-.45,.45)).normalize(),p=at.clone().addScaledVector(n,q*.97),side=new V().crossVectors(n,way).normalize().multiplyScalar(.011),k=b.count
         c.set(leaf).lerp(white,r(.35,.95))
         b.point(p.clone().sub(side),c,0,0,1,0,0,n);b.point(p.clone().add(side),c,1,0,1,0,0,n);b.point(p.clone().addScaledVector(n,r(.08,.17)).add(new V(0,-.03,0)),c,.5,1,1,.5,0,n);b.triangle(k,k+1,k+2)
      }
      // Feet on the inside of the curl.
      if(i>1)for(const s of [-1,1])oval(b,at.clone().addScaledVector(back,-q*.90).add(new V(s*q*.42,0,0)),.040,.040,.040,i>4?0xb9604f:moss,{segments:9,steps:6})
   })
   // A round face with a lot of eye in it.
   oval(b,head,.235,.215,.205,lime,{segments:28,steps:14,pigment:(k,_a,h)=>k.set(lime).lerp(new T.Color(cream),.55*smooth(-.16,.12,h))})
   for(const s of [-1,1]){
      oval(b,head.clone().add(new V(.098*s,.030,.155)),.072,.088,.050,0xffffff,{segments:18,steps:9});oval(b,head.clone().add(new V(.088*s,.020,.187)),.046,.060,.028,ink,{segments:14,steps:8});oval(b,head.clone().add(new V(.074*s,.048,.211)),.014,.018,.008,0xffffff,{segments:7,steps:4})
      oval(b,head.clone().add(new V(.158*s,-.062,.135)),.040,.026,.022,0xf09a88,{segments:10,steps:5})
      piping(b,[head.clone().add(new V(.045*s,.126,.166)),head.clone().add(new V(.105*s,.150,.150)),head.clone().add(new V(.158*s,.120,.128))],.011,moss,5,3)
      sweep(b,[ring(head.clone().add(new V(.10*s,.17,.03)),.016),ring(head.clone().add(new V(.16*s,.27,.05)),.012),ring(head.clone().add(new V(.22*s,.30,.10)),.010)],new T.Color(moss),{sides:6,divisions:8});oval(b,head.clone().add(new V(.225*s,.30,.105)),.026,.026,.026,coral,{segments:8,steps:5})
   }
   piping(b,Array.from({length:7},(_,i)=>{const f=(i/6-.5)*2;return head.clone().add(new V(.036*f,-.070-.016*(1-f*f),.198-.01*f*f))}),.0085,ink,5,1)
   blossom(b,head.clone().add(new V(.03,.205,.035)),new V(1,-.12,0).normalize(),new V(0,-.25,-1).normalize().multiplyScalar(-1),.155,0xffc6c8,0xffe29a)
   return b
}
export class Silks{
   readonly root=new T.Group()
   private bodies:T.InstancedMesh
   private threads:T.InstancedMesh
   private pose=new T.Object3D()
   private tilt=new T.Quaternion()
   private turn=new T.Quaternion()
   private axis=new V()
   private tail=new V()
   private up=new V(0,1,0)
   constructor(u:Fields,readonly actors:readonly Silk[]){
      const n=Math.max(1,actors.length),line=new Draft(),white=new T.Color(0xfff6ea)
      this.root.name='Silk swingers'
      sweep(line,[ring(new V(0,0,0),.011),ring(new V(0,1,0),.011)],white,{sides:5,divisions:12})
      this.bodies=new T.InstancedMesh(body().geometry(),celPaint(u,'rim=.26;wrap=.30;spice=.3;add=base*.10*day;'),n);this.bodies.name='Silk swingers'
      this.threads=new T.InstancedMesh(line.geometry(),celPaint(u,'rim=.3;wrap=.5;add=base*(.16+.22*day);'),n);this.threads.name='Silk threads'
      for(const m of [this.bodies,this.threads]){m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.userData.noClip=true;this.root.add(m)}
      this.threads.userData.noShade=true
   }
   render(t:number,eye:V){
      const {pose,bodies,threads,tilt,turn,axis,tail,up}=this
      let k=0,m=0
      this.actors.forEach((o,i)=>{
         if(o.hit>.95||eye.distanceToSquared(o.p)>58*58)return
         const loose=o.hit>=0||o.mood==='tossed',gone=o.hit>=0?smooth(.25,.9,o.hit):0,out=o.mood==='curl'?0:1
         // It swings about its anchor, and turns to look at whoever it is.
         axis.crossVectors(up,o.across).normalize()
         tilt.setFromAxisAngle(axis,loose?t*7:-o.angle*1.0);turn.setFromAxisAngle(up,o.yaw+(o.mood==='swing'?.18*Math.sin(t*2.1+i):.12*Math.sin(t*.9+i)))
         pose.quaternion.multiplyQuaternions(tilt,turn)
         const breath=.02*Math.sin(t*3.1+i*2),stretch=o.mood==='drop'?.10*Math.sin(Math.min(1,o.clock)*Math.PI):0,size=1.06*(1-gone)
         pose.scale.set(size*(1-breath-stretch*.5),size*(1+breath+stretch),size*(1-breath-stretch*.5));pose.position.copy(o.p)
         pose.updateMatrix();bodies.setMatrixAt(k++,pose.matrix)
         // The thread breaks where it is cut. The upper half stays and floats.
         tail.set(0,.54,-.02).applyMatrix4(pose.matrix)
         if(loose)return
         const a=o.anchor;axis.subVectors(a,tail);const l=axis.length()
         pose.position.copy(tail);pose.quaternion.setFromUnitVectors(up,axis.normalize());pose.scale.set(mix(1,1.3,out),l,mix(1,1.3,out));pose.updateMatrix();threads.setMatrixAt(m++,pose.matrix)
      })
      bodies.count=k;threads.count=m;bodies.instanceMatrix.needsUpdate=threads.instanceMatrix.needsUpdate=true
      this.root.visible=k>0
   }
}
