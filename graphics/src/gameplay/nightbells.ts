import * as T from 'three'
import {oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {blade} from '../art/petals'
import {celPaint} from '../cast/paint'
import {V,TAU,clamp,damp,mix,smooth} from '../math'
import type {Fields} from '../render/field'
import {shaded} from '../render/shadowplay'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Part} from './parts'
import type {Player} from './player'

// Flowers that open in the dark. A fire keeps them shut; whoever steps between
// the two with his shadow on them sees them open, one after the other, and once
// awake they stay so. The nearer the flame one stands, the bigger one is.
export interface Bell{id:string;at:V;
   /** Which way the wall looks it grows on. */
   out:V;size?:number}
interface Host{readonly hero:Player;t:number;dirty:boolean;readonly journal:{flags:Set<string>};cue(kind:Sfx,at:V,tone?:number):void}
// How long it wants to be in the dark. It closes far more slowly than it opens,
// so that a shadow that jumps gets there as well, leap by leap.
const leaves=7,seconds=.62,shutting=.42
export class NightBells<P extends Placed=Placed> implements Part<P>{
   readonly root=new T.Group()
   /** From 0 to 1: how far each has opened. */
   readonly open:number[]
   private readonly held:number[]
   private readonly petals:T.InstancedMesh
   private readonly hearts:T.InstancedMesh
   private readonly pose=new T.Object3D()
   private readonly frames:T.Matrix4[]
   private readonly m=new T.Matrix4()
   private was=-1
   constructor(u:Fields,readonly r:Host,readonly light:V,readonly bells:readonly Bell[],readonly o:{all?():void;tones?:readonly number[]}={}){
      this.open=bells.map(b=>this.has(b)?1:0);this.held=bells.map(()=>0)
      const petal=new Draft(),heart=new Draft(),dim=new T.Color(0x4a4f9e),pale=new T.Color(0xcfe4ff)
      blade(petal,new V(),new V(0,1,0),new V(0,0,-.16),new V(.27,0,0),dim,pale,{rows:9,cols:4,taper:.62,crease:.12,curl:-.10})
      oval(heart,new V(0,.05,0),.17,.13,.17,0xffe9a8,{segments:28,steps:12});oval(heart,new V(0,-.07,0),.20,.17,.20,0x3f7a4a,{segments:28,steps:14})
      // Five sepals round it, turned out at the tips: they hold the bud, and lie under the open flower.
      for(let k=0;k<5;k++){const a=TAU*(k+.3)/5,d=new V(Math.sin(a),0,Math.cos(a));blade(heart,d.clone().multiplyScalar(.13).setY(-.05),d.clone().multiplyScalar(.36).setY(.10),d.clone().multiplyScalar(.10).setY(.06),new V(d.z,0,-d.x).multiplyScalar(.115),new T.Color(0x35694a),new T.Color(0x74ad62),{rows:9,cols:4,taper:.7,crease:.10})}
      const glow=(g:string)=>{const m=celPaint(u,g);m.vertexShader=m.vertexShader.replace('C=color;','C=color;\n#ifdef USE_INSTANCING_COLOR\n C*=instanceColor;\n#endif\n');return m}
      const copies=(b:Draft,paint:T.Material,many:number,name:string)=>{const m=new T.InstancedMesh(b.geometry(),paint,many);m.name=name;m.frustumCulled=false;m.userData.loose=true;m.userData.noClip=true;for(let i=0;i<many;i++)m.setColorAt(i,new T.Color(1,1,1));return m}
      this.petals=copies(petal,glow('add=C*C*.62*A.x;rim=.3;wrap=.2;'),bells.length*leaves,'Night bells');this.hearts=copies(heart,glow('add=C*.35;rim=.3;'),bells.length,'Hearts of the night bells')
      this.root.name='Night bells';this.root.add(this.petals,this.hearts)
      this.frames=bells.map(b=>new T.Matrix4().compose(b.at,new T.Quaternion().setFromUnitVectors(new V(0,1,0),b.out.clone().normalize()),new V(1,1,1).multiplyScalar(b.size??.42)))
      this.draw(0)
   }
   get node(){return this.root}
   private has(b:Bell){return this.r.journal.flags.has(b.id)}
   get done(){return this.bells.every(b=>this.has(b))}
   /** Is it in his shadow now? */
   dark(b:Bell){return shaded(this.light,this.r.hero.p,b.at,.30)}
   reset(){this.bells.forEach((b,i)=>{this.held[i]=0;this.open[i]=this.has(b)?1:0})}
   step(dt:number){
      const {r,bells,held}=this
      bells.forEach((b,i)=>{
         if(!this.has(b)){
            const on=this.dark(b)
            held[i]=clamp(held[i]+(on?dt:-dt*shutting)/seconds)
            if(held[i]>=1){
               r.journal.flags.add(b.id);r.dirty=true
               r.cue('checkpoint',b.at,this.o.tones?.[i]);if(this.done)this.o.all?.()
            }
         }
         this.open[i]=damp(this.open[i],this.has(b)?1:held[i]*.42,this.has(b)?4:9,dt)
      })
   }
   draw(t:number){
      if(t===this.was)return
      this.was=t;const {pose,m,bells,open,petals,hearts,frames}=this,c=new T.Color()
      bells.forEach((b,i)=>{
         const f=open[i],full=this.has(b),beat=full?.92+.10*Math.sin(t*1.8+i*2):.32+f*.8
         for(let k=0;k<leaves;k++){
            // Shut they stand upright round the heart, open they lie back.
            pose.position.set(0,0,0);pose.rotation.set(0,TAU*k/leaves+i,0,'YXZ');pose.translateZ(.10);pose.rotation.x=mix(-.16,1.02+.05*Math.sin(t*1.3+k),smooth(0,1,f));pose.scale.set(mix(.62,1,f),mix(.86,1,f),1);pose.updateMatrix()
            petals.setMatrixAt(i*leaves+k,m.multiplyMatrices(frames[i],pose.matrix));petals.setColorAt(i*leaves+k,c.setScalar(beat))
         }
         hearts.setMatrixAt(i,frames[i]);hearts.setColorAt(i,c.setScalar(.6+f*.9))
      })
      petals.instanceMatrix.needsUpdate=hearts.instanceMatrix.needsUpdate=true;petals.instanceColor!.needsUpdate=hearts.instanceColor!.needsUpdate=true
   }
}
