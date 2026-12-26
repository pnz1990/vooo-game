import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {deckOf} from '../stage/isles'
import type {Slab} from '../game/places'
import type {Run} from '../game/run'

// One heap of cloud, flat enough on top for feet. Where two billows meet
// the light does not reach, and that is most of what makes it a cloud.
function heap(seed:number){
   const b=new Draft(),r=rng(seed),balls:[V,V,number,number][]=[]
   const ball=(p:V,x:number,y:number,z:number,segments:number,steps:number)=>{const k=b.count;oval(b,p,x,y,z,0xffffff,{segments,steps,from:7});balls.push([p,new V(x,y,z),k,b.count])}
   ball(new V(0,-.42,0),1,.46,1,22,12)
   for(let i=0;i<7;i++){
      const a=i*TAU/7+r(-.3,.3),s=r(.38,.56)
      ball(new V(Math.cos(a)*.78,-.36+r(-.12,.06),Math.sin(a)*.78),s,s*.7,s,16,9)
   }
   for(let i=0;i<3;i++){const a=i*2.2+r(0,1);ball(new V(Math.cos(a)*.36,-.72,Math.sin(a)*.36),r(.4,.55),r(.26,.36),r(.4,.55),12,7)}
   const p=new V()
   balls.forEach(([,,from,to],i)=>{
      for(let k=from;k<to;k++){
         let ao=1
         balls.forEach(([c,s],j)=>{if(j!==i){const d=p.set(b.p[3*k],b.p[3*k+1],b.p[3*k+2]).sub(c).divide(s).length();ao*=mix(.42,1,smooth(.92,1.42,d))}})
         b.mask[3*k]=ao
      }
   })
   return b.geometry()
}
// Cream where the sun looks, lavender below, and a glow at the edges as if
// the light went a little way in. Most of the light in a cloud comes from
// inside, so a shadow that falls across it stays faint.
const fleece=/*glsl*/`
   float over=smoothstep(-.7,.8,n.y),face=dot(n,normalize(cameraPosition-P)),sunny=smoothstep(-.35,.75,dot(n,keyLight));
   vec4 fluff=texture(randomField,P.xz*.11+P.y*.07+vec2(t*.004,0.));
   float deep=1.-A.x,tone=sat(.62*over+.42*sunny-.62*deep+.36*(fluff.g-.5));
   base=dye(mix(vec3(.735,.625,.755),mix(vec3(.90,.785,.80),vec3(.985,.935,.875),smoothstep(.45,.95,tone)),smoothstep(.05,.62,tone)));
   base*=mix(vec3(.24,.26,.50),mix(vec3(1.),vec3(1.10,.83,.70),gold),day);
   wrap=.42;rim=.16;ao=1.;softShadow=.55;
   add=base*mix(vec3(.02,.03,.08),vec3(.22,.15,.12),day)*(1.-smoothstep(.0,.5,face));
   diffuseOnly=.74;
`
interface Puff{at:V;size:number;tall:number;turn:number;when:number;home:boolean}
export class Clouds{
   readonly root=new T.Group()
   private bridge:T.InstancedMesh
   private steps:T.InstancedMesh
   private fall:T.InstancedMesh
   private puffs:Puff[]=[]
   private slabs:Slab[]
   private pose=new T.Object3D()
   private settled=-1
   constructor(u:Fields,run:Run){
      this.root.name='Clouds'
      const mat=celPaint(u,fleece),r=rng(6060),{road,half}=deckOf.get('cloudWay')!,L=road.length
      // Every cloud lands on its own note, from the mill to the pond.
      const n=Math.round(L/.82)
      for(let i=0;i<=n;i++){
         const s=i/n*L,k=(i%2?1:-1)*half*r(.2,.42),at=road.at(s,k)
         this.puffs.push({at:at.setY(at.y+r(.0,.05)),size:r(1.02,1.3),tall:r(.9,1.2),turn:r(0,TAU),when:.25+1.5*i/n,home:true})
         if(i%2)for(const e of [-1,1]){const q=road.at(s+r(-.3,.3),e*(half+r(-.05,.3)));this.puffs.push({at:q.setY(q.y+r(.02,.16)),size:r(.5,.74),tall:r(.9,1.3),turn:r(0,TAU),when:.42+1.5*i/n,home:false})}
      }
      this.bridge=new T.InstancedMesh(heap(5),mat,this.puffs.length)
      this.slabs=run.book.slabs.filter(s=>s.kind==='cloud')
      this.steps=new T.InstancedMesh(heap(9),mat,Math.max(1,this.slabs.length*4))
      this.fall=new T.InstancedMesh(heap(13),mat,15)
      for(const [m,name] of [[this.bridge,'Cloud bridge'],[this.steps,'Cloud steps'],[this.fall,'Soft landing']] as const){
         m.name=name;m.frustumCulled=false;m.count=0;m.userData.noClip=true
         m.instanceMatrix.setUsage(T.DynamicDrawUsage)
         this.root.add(m)
      }
      this.fall.userData.noShade=true
   }
   private put(m:T.InstancedMesh,x:number,y:number,z:number,w:number,h:number,turn:number){
      if(w<.02)return
      const {pose}=this
      pose.position.set(x,y,z);pose.rotation.set(0,turn,0);pose.scale.set(w,h,w);pose.updateMatrix()
      m.setMatrixAt(m.count++,pose.matrix)
   }
   render(run:Run,t:number){
      const heard=run.trail.opened.get('cloudBell'),age=heard===undefined?-1:run.t-heard
      this.bridge.visible=this.steps.visible=age>=0
      if(age>=0){
         // Once they have come they only breathe.
         const calm=age>3.2
         if(!calm||this.settled<0||t-this.settled>.05){
            this.settled=calm?t:-1
            this.bridge.count=0
            for(const [i,p] of this.puffs.entries()){
               const f=calm?1:pop((age-p.when)/.5),bob=.018*Math.sin(t*1.1+i*1.7)
               this.put(this.bridge,p.at.x,p.at.y+bob-(1-f)*1.4,p.at.z,p.size*f,p.tall*f,p.turn)
            }
            this.steps.count=0
            for(const [j,s] of this.slabs.entries()){
               const f=calm?1:pop((age-1.5-.35*j)/.55),bob=.02*Math.sin(t*.9+j*2.4)
               this.put(this.steps,s.x,s.y+.05+bob,-s.n,s.w*1.02*f,1.1*f,j)
               for(let i=0;i<3;i++){const a=i*2.1+j;this.put(this.steps,s.x+Math.cos(a)*s.w*.86,s.y+.1+bob,-s.n+Math.sin(a)*s.w*.86,s.w*.5*f,.9*f,a)}
            }
            this.bridge.instanceMatrix.needsUpdate=this.steps.instanceMatrix.needsUpdate=true
         }
      }
      const drop=run.spill
      this.fall.visible=!!drop
      if(!drop)return
      // A small cloud opens like a hand, closes, and is gone.
      this.fall.count=0
      const open=pop(drop.age/.3),shut=smooth(.98,.62,drop.age),{at}=drop
      for(let i=0;i<15;i++){
         const lap=i<9?0:1,a=i*TAU/(lap?6:9)+lap*.4,far=(lap?.55:1.25)*mix(.35,1,open),s=(lap?.72:.86)*open*(.75+.25*shut)
         this.put(this.fall,at.x+Math.cos(a)*far,at.y+(lap?-.25:.22)+.1*Math.sin(i*3)-.5*(1-shut),at.z+Math.sin(a)*far,s,s*1.15,a)
      }
      this.fall.instanceMatrix.needsUpdate=true
   }
}
// Quick up, a little too far, and back.
function pop(f:number){
   const x=clamp(f)
   return x<=0?0:x>=1?1:1+2.2*(x-1)**3+1.2*(x-1)**2
}
