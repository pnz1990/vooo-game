import * as T from 'three'
import {loft} from '../art/loft'
import {Draft} from '../art/mesh'
import type {Vooo} from '../cast/vooo'
import {V,clamp,smooth} from '../math'
import {socket} from '../motion/arms'
import type {Fires} from '../gameplay/fire'
import type {Fields} from './field'
import type {Mood} from './mood'
import type {Shades} from './shadow'
import {ember,embers,taper} from './torch'

// Every flame on an island: in the bowls, in his hand, and on a pebble that
// has gone through one of them. The four nearest light up what is around them.
interface Studio{readonly u:Fields;readonly scene:T.Scene;readonly room:{hero:Vooo};readonly shades:Shades;readonly mood?:Mood}
interface Told{readonly hero:{footsteps:number;pace:number;spin:number;p:V};t:number;readonly trail:{ember:number;prize?:unknown;readonly sling:{readonly shots:readonly {p:V;from:V;to:V;age:number;span:number;spent:number}[]}}}
/** The bowl itself, of beaten bronze on three feet. Its flame is at `rim` metres. */
export const rim=.62
export function fireBowl(b:Draft,at:V,size=1,tone=0x8a6a4c){
   loft(b,[[.0,.30,.30],[.05,.32,.32],[.09,.16,.16],[.22,.11,.11],[.30,.16,.16],[.36,.34,.34],[.48,.50,.50],[.60,.56,.56],[.64,.56,.56],[.645,.49,.49],[.54,.42,.42],[.50,0,0]].map(r=>r.map(v=>v*size) as [number,number,number]),tone,
      {origin:at,segments:26,steps:3,pigment:(c,a,y)=>{c.multiplyScalar(.86+.12*Math.sin(a*10)*Number(y>.36*size&&y<.58*size));if(y>.58*size)c.lerp(new T.Color(0xe0b45c),.55)}})
}
export class Flames{
   readonly root=new T.Group()
   private readonly fire:T.InstancedMesh
   private readonly spark:T.InstancedMesh
   private readonly shaft:T.Mesh
   private readonly tip=new V()
   private readonly m=new T.Object3D()
   constructor(readonly g:Studio,readonly run:Told,readonly fires:Fires){
      const {u}=g,many=fires.bowls.length+4+40*fires.running.length,copy=(m:T.Mesh)=>{const paint=m.material as T.ShaderMaterial,o=new T.InstancedMesh(m.geometry,paint,many);o.name=m.name;o.userData.noShade=o.userData.loose=true;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);return o}
      this.fire=copy(ember(u,true));this.spark=copy(embers(u,true));this.shaft=taper(u);this.shaft.visible=false
      g.room.hero.node.add(this.shaft);g.shades.register(this.shaft,2)
      this.root.name='Flames';this.root.add(this.fire,this.spark)
   }
   /** `seen` leaves out the fires that are somewhere else just now. */
   render(t:number,eye:V,seen?:(at:V)=>boolean){
      const {run,fires,shaft,tip,m,g}=this,wave=Math.sin(7*t)+.541*Math.sin(10.6*t+1.9),lights:{at:V;power:number;d:number}[]=[];let n=0
      const put=(at:V,size:number,power:number,hot=1)=>{
         const d=at.distanceToSquared(eye);if(d>80*80||n>=this.fire.instanceMatrix.count||size<=.01)return
         m.position.copy(at);m.rotation.set(0,at.x*3+at.z,0);m.scale.set(size,size*(1+.05*wave),size);m.updateMatrix();this.fire.setMatrixAt(n,m.matrix)
         m.scale.setScalar(size*hot);m.updateMatrix();this.spark.setMatrixAt(n,m.matrix);n++
         lights.push({at:at.clone(),power:power*(1+.07*wave),d})
      }
      for(const o of fires.bowls){
         if(!fires.burns(o)||seen&&!seen(o.at))continue
         const age=run.t-(fires.since.get(o.id)??-99),s=(o.size??1)*2.3
         put(o.at,s*(age<1.2?.3+.7*smooth(0,.4,age)+.5*Math.sin(clamp(age/1.1)*Math.PI):1),4.4*(o.size??1))
      }
      for(const f of fires.running)for(const {at,size} of f())if(!seen||seen(at))put(at,size,size*1.5)
      const hot=run.trail.prize?0:clamp(run.trail.ember*1.4),h=run.hero
      shaft.visible=hot>0
      if(hot>0){
         socket(g.room.hero.rig,0,shaft.position)
         const sway=.063*Math.sin(h.footsteps*3.81)*smooth(.3,4,h.pace)
         shaft.rotation.set(.176-.026*h.pace+.016*wave+sway,0,.239+.024*wave+clamp(h.spin*.016,-.12,.12),'YXZ')
         shaft.scale.setScalar(.59+.41*hot);shaft.updateWorldMatrix(true,false)
         shaft.localToWorld(tip.set(0,.421+.009*wave,0))
         // The last seconds one can see that it is going out.
         put(tip,.82*hot*(run.trail.ember<4?.72+.2*Math.sin(t*17):1),2.6*hot)
      }
      for(const s of run.trail.sling.shots){
         if(s.age<0||s.spent>=0)continue
         const k=fires.through(s.from,s.to)
         if(k>=0&&s.age/s.span>=k)put(s.p,.62,1.6)
      }
      this.fire.count=this.spark.count=n;this.fire.visible=this.spark.visible=n>0
      this.fire.instanceMatrix.needsUpdate=this.spark.instanceMatrix.needsUpdate=true
      const bank=g.mood?.fires
      if(bank){lights.sort((p,q)=>p.d-q.d);bank.forEach((v,i)=>{const l=lights[i];if(l&&l.d<60*60)v.set(l.at.x,l.at.y+.1,l.at.z,l.power*smooth(60*60,40*40,l.d));else v.w=0})}
   }
}
