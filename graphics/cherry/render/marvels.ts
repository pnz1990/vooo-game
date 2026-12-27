import * as T from 'three'
import {V,TAU,clamp,damp,mix,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {Splash} from '../../src/render/splash'
import {GlowWorm,Pears} from '../actors/worm'
import {Moths} from '../actors/moths'
import {swing} from '../game/depths'
import type {Run} from '../game/run'
import {buds,fall,flower,foot,level,limbOf,pods,shore,spot,stump,taproot} from '../stage/hollows'
import {lobed,shelfHall,type Growth} from '../stage/shelves'
import {dewdrop,fernBridge,omen,ray,size,type Drop} from './dew'
import type {Heaven} from './heaven'
import {great,lotus,small} from '../../src/environment/lotus'
import {lit} from '../../src/render/glow'
import type {Realm} from './realm'

// The marvels of the Root Hollows: whatever turns, unrolls, swims, opens or
// flutters down there, and the light that each of them carries along.

// Bracket fungus. It grows out of the taproot in shelves as wide as a step.
export function shelves(u:Fields){
   const b=new Draft(),r=rng(451),glow={value:.5}
   const grow=(at:V,w:number,deep:number,seed:number)=>fungus(b,{at,out:new V(at.x,0,at.z).normalize(),reach:Math.hypot(at.x,at.z)-taproot(at.y)+.5,w,seed},deep)
   for(const g of shelfHall)fungus(b,g,.62)
   // Smaller ones tie the three of them into one growth.
   for(const [d,out,y,w] of [[52,4.7,35.1,.5],[72,4.8,35.35,.62],[73,4.75,37.2,.46],[94,4.9,35.5,.7],[95,4.8,37.45,.52],[116,4.75,35.3,.5],[64,4.7,34.3,.42],[88,4.6,34.4,.5],[108,4.65,34.55,.44],[84,4.7,38.1,.34],[119,4.7,37.1,.36]] as const)grow(spot(d+r(-2,2),out,y),w,w*.5,r(0,9))
   return b.mesh(fungusPaint(u,glow),'Bracket fungus')
}
export const fungusPaint=(u:Fields,glow:{value:number},wake='woken',first='')=>lit(u,glow,first+`vec3 g=brush(patchUV*vec2(.9,1.4));base*=.9+.24*g.r;rim=.2;wrap=.2;add=C*A.y*heat*mix(1.,.55,${wake});`)
// One shelf, with its back to the wood. `reach` is how far that is behind it.
export interface Caps{core:number;band:number;old:number;edge:number;gill:number;pit:number}
const tealy:Caps={core:0xb06a44,band:0xe3a76c,old:0x7d4a48,edge:0xfff0d2,gill:0x9fe0cf,pit:0x4f8f8d}
export function fungus(b:Draft,g:Growth,deep:number,hue=tealy){
   const {at,out,seed}=g,side=new V(out.z,0,-out.x),seg=40,rows=9,p=new V(),c=new T.Color(),edge=(a:number)=>lobed(g,a)
   const put=(a:number,f:number,y:number,tint:T.Color,ao:number,shine:number)=>{
      const e=edge(a)*f
      b.point(p.copy(at).addScaledVector(out,Math.cos(a)*e).addScaledVector(side,Math.sin(a)*e).setY(at.y+y),tint,f*3,a,ao,shine,seed%1)
   }
   const top=b.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const f=j/rows,a=(i%seg)/seg*TAU-Math.PI,ring=f*7+.5*Math.sin(a*3+seed)
      c.set(hue.core).lerp(new T.Color(hue.band),.5+.5*Math.sin(ring*2.6)).lerp(new T.Color(hue.old),.55*smooth(.5,1,Math.sin(ring*1.3+1))).lerp(new T.Color(hue.edge),smooth(.84,.95,f))
      put(a,f,-.02-.075*f**3+.03*(1-f)*Math.sin(a*2+seed),c,mix(.86,1,f),.75*smooth(.86,.97,f))
   }
   b.join(top,seg,rows,true)
   // Gills underneath, and they are what glows.
   const low=b.count
   for(let j=0;j<=5;j++)for(let i=0;i<=seg*2;i++){
      const f=1-j/5,a=(i%(seg*2))/(seg*2)*TAU-Math.PI,rib=i%2,back=.5-.5*Math.cos(a)
      c.set(rib?hue.gill:hue.pit).lerp(new T.Color(hue.edge),smooth(.8,1,f)*.7)
      put(a,f,-.10-deep*(1-f)*(.35+.65*back)-(rib?.0:.035)*Math.min(1,(1-f)*4),c,mix(.5,.9,f),(rib?.9:.4)*smooth(0,.4,f))
   }
   b.join(low,seg*2,5)
}

// Caps that keep themselves shut in the dark.
class Shy{
   readonly root=new T.Group()
   private caps:T.InstancedMesh
   private glow={value:0}
   private seats:{at:V;q:T.Quaternion;s:number;late:number}[]=[]
   constructor(u:Fields){
      const stems=new Draft(),cap=new Draft(),r=rng(909),out=spot(171.5,1,0).setY(0).normalize().negate(),side=new V(out.z,0,-out.x),wall=spot(171.5,21.6,37.5)
      loft(cap,[[-.12,.6,.6],[-.1,.98,.98],[.08,1,1],[.3,.82,.82],[.5,.5,.5],[.6,.2,.2],[.62,0,0]],0xffffff,{segments:24,steps:3,
         pigment:(c,a,y)=>{c.set(0xd9729a).lerp(new T.Color(0xffd9c8),smooth(.35,-.12,y)).lerp(new T.Color(0xfff4e0),Math.sin(a*5+y*9)>.72&&y>.02&&y<.5?.8:0)},mask:(_a,y)=>[1,.25+.75*smooth(.25,-.1,y),0]})
      loft(cap,[[-.12,.6,.6],[-.04,.5,.5],[.1,.16,.16],[.12,0,0]],0x9a5f8a,{segments:24,steps:2,reverse:true,mask:()=>[.6,1.2,0]})
      for(let i=0;i<9;i++){
         const a=i*2.4,d=.32*Math.sqrt(i),root=wall.clone().addScaledVector(side,Math.cos(a)*d*1.25).add(new V(0,Math.sin(a)*d,0)),s=mix(.46,.2,i/9)*r(.9,1.1)
         const tip=root.clone().addScaledVector(out,.75+s+r(0,.3)).addScaledVector(side,Math.cos(a)*d*.55).add(new V(0,.34+.3*Math.sin(a)*d,0)),n=stems.count
         loft(stems,[[0,.1,.1],[.4,.055,.055],[1,.045,.045]].map(([y,w,e])=>[y,w*(s*2.2),e*(s*2.2)] as [number,number,number]),0xe9cfc0,{segments:9,steps:7})
         for(let k=n;k<stems.count;k++){const f=stems.p[3*k+1],x=stems.p[3*k],z=stems.p[3*k+2],q=root.clone().lerp(tip,f).add(new V(0,-.24*Math.sin(f*Math.PI),0));stems.p[3*k]=q.x+x;stems.p[3*k+1]=q.y+z*.8;stems.p[3*k+2]=q.z+z*.4}
         this.seats.push({at:tip,q:new T.Quaternion().setFromUnitVectors(up,new V(out.x*.45+side.x*Math.cos(a)*d*.4,1,out.z*.45+side.z*Math.cos(a)*d*.4).normalize()),s,late:r(0,.35)})
      }
      this.caps=new T.InstancedMesh(cap.geometry(),lit(u,this.glow,'rim=.26;wrap=.26;spice=.4;add=C*A.y*heat;'),9)
      this.caps.name='Shy caps';this.caps.frustumCulled=false
      this.root.add(stems.mesh(celPaint(u,'rim=.2;wrap=.2;'),'Shy stems'),this.caps)
      this.root.name='Shy mushrooms'
   }
   render(open:number,t:number){
      this.glow.value=.08+.95*open
      this.seats.forEach((o,i)=>{
         const f=smooth(o.late,o.late+.62,open),w=o.s*(mix(.42,1.12,f)+.12*Math.sin(f*Math.PI)*Math.sin(f*7))
         pose.position.copy(o.at);pose.quaternion.copy(o.q);pose.scale.set(w,o.s*mix(1.45,.82,f)*(1+.02*Math.sin(t*1.7+i)),w);pose.updateMatrix()
         this.caps.setMatrixAt(i,pose.matrix)
      })
      this.caps.instanceMatrix.needsUpdate=true
   }
}
const pose=new T.Object3D()

// Petals that the flower lets go of: out between the roots, up round the
// taproot like a stair, and down again along the walls.
function whirl(u:Fields){
   const b=new Draft(),r=rng(1213),phase={value:0},power={value:0},c=new T.Color(),tones=[0xf6a6b4,0xffd3cf,0xffe9de,0xe9839c]
   for(let i=0;i<560;i++){
      const first=b.count,s=.055+.06*r()**2,seed=[r(),r(),r()],turned=new T.Quaternion().setFromEuler(new T.Euler(r(0,6),r(0,6),r(0,6)))
      petal(b,new V(0,-s,0),new V(0,s,0),new V(s*.62,0,0),tones[i%4],new V(0,0,s*.35))
      for(let k=first;k<b.count;k++){const q=new V(b.p[3*k],b.p[3*k+1],b.p[3*k+2]).applyQuaternion(turned);b.p[3*k]=q.x;b.p[3*k+1]=q.y;b.p[3*k+2]=q.z;for(let j=0;j<3;j++)b.mask[3*k+j]=seed[j]}
   }
   void c
   const paint=celPaint(u,'ao=1.;rim=.1;wrap=.5;spice=0.;add=base*.16;',{phase,power},/*glsl*/`
      {
         float q=fract(phase+A.x),way=A.y*6.2832+q*8.4+A.z*1.3;
         float r1=smoothstep(0.,.13,q),r2=smoothstep(.13,.5,q),r3=smoothstep(.46,1.,q);
         float r=.4+(5.2+1.5*A.z)*r1+3.1*r2+(3.+4.*A.y)*r3;
         float y=28.4+1.9*r1+(7.2+1.6*A.z)*r2-(10.6+A.z)*r3;
         vec3 at=vec3(sin(way)*r,y+.3*sin(phase*60.+A.y*40.)*r3,cos(way)*r);
         float a=phase*(70.+60.*A.z)+A.y*40.,s=sin(a),k=cos(a);
         vec3 l=transformed;l=vec3(l.x*k-l.z*s,l.y,l.x*s+l.z*k);l=vec3(l.x,l.y*k-l.z*s,l.y*s+l.z*k);
         vec3 m=objectNormal;m=vec3(m.x*k-m.z*s,m.y,m.x*s+m.z*k);N=normalize(vec3(m.x,m.y*k-m.z*s,m.y*s+m.z*k));
         float grow=smoothstep(0.,.05,q)*smoothstep(1.,.93,q)*step(A.z,power*1.02)*smoothstep(.8,2.6,distance(at,cameraPosition));
         P=at+l*grow;
      }`)
   paint.vertexShader='uniform float phase,power;\n'+paint.vertexShader
   paint.fragmentShader='uniform float phase,power;\n'+paint.fragmentShader
   const m=b.mesh(paint,'Whirl of petals')
   m.frustumCulled=false
   return {mesh:m,phase,power}
}

const a0=new V(),b0=new V()
export class Marvels{
   readonly root=new T.Group()
   readonly worm:GlowWorm
   readonly moths:Moths
   private pears:Pears
   private drops:Drop[]
   private rays:ReturnType<typeof ray>[]
   private omens:ReturnType<typeof omen>[]
   private fern:ReturnType<typeof fernBridge>
   private bloom:T.Group
   private buds:[id:'sealLight'|'sealGlow',node:T.Group][]
   private shy:Shy
   private whirl:ReturnType<typeof whirl>
   private splash:Splash
   private lustre=[0,0]
   private rush=0
   private rose=0
   constructor(readonly g:Heaven,readonly run:Run,readonly realm:Realm){
      const {u}=g,{depths}=run.trail,way=limbOf.get('fern')!.road
      this.root.name='Marvels'
      this.drops=depths.glass.map((o,i)=>{const d=dewdrop(u,o.o.at.y-o.o.foot,31+i);d.root.position.copy(o.o.at);return d})
      this.rays=depths.glass.map(()=>ray(u));this.omens=depths.glass.map(()=>omen(u))
      this.fern=fernBridge(u,way.at(0),way.at(way.length),.62)
      this.bloom=lotus(u,great,{seed:5})
      this.bloom.position.set(flower.x,flower.y-.12,-flower.n);this.bloom.name='The great flower'
      // One grows out of the wall and leans towards the light, the other
      // stands on the stump.
      const light=lotus(u,small(0xb0632e,0xf0a45a,0xfff0c4),{seed:12,heart:0xffe08a,stamens:18}),glow=lotus(u,small(0x2a7672,0x5fb9a2,0xbfe6c4),{seed:19,heart:0xe9ffb0,glow:0xc9ffe0,stamens:18})
      const lean=spot(158.5,1,0).setY(0).normalize().negate()
      light.position.copy(buds.sealLight).addScaledVector(lean,-.28).y-=.35;light.quaternion.setFromUnitVectors(up,lean.clone().multiplyScalar(.95).setY(1).normalize());light.scale.setScalar(1.22)
      glow.position.set(buds.sealGlow.x,stump.y-.04,buds.sealGlow.z);glow.scale.setScalar(1.3)
      this.buds=[['sealLight',light],['sealGlow',glow]]
      this.shy=new Shy(u)
      this.worm=new GlowWorm(u,depths.worm)
      this.pears=new Pears(u,depths)
      this.moths=new Moths(u,run.moths)
      this.whirl=whirl(u)
      this.splash=new Splash(u,[0xfff4f2,0xf6bfc9,0xb46a92,0xffe9ea])
      const fungus=shelves(u)
      this.root.add(...this.drops.map(d=>d.root),...this.rays.map(o=>o.root),...this.omens.map(o=>o.mesh),this.fern.mesh,this.bloom,light,glow,this.shy.root,this.worm.root,this.pears.root,this.moths.root,this.whirl.mesh,fungus)
      this.root.traverse(o=>{o.userData.noClip=true})
      for(const o of [this.fern.mesh,this.whirl.mesh,this.shy.root,this.bloom,light,glow])o.traverse(m=>{m.userData.noShade=true})
      realm.hall.add(this.root)
      g.scene.add(this.splash.root)
   }
   render(t:number,dt:number){
      const {run,g,realm}=this,{depths}=run.trail,{glass,worm}=depths,bank=g.petal,eye=g.camera.position
      realm.breath.blow('spiral',this.rose>.5?1:0)
      this.splash.draw(run.spill)
      bank.woken.value=depths.wake
      realm.bloom.visible=depths.wake>.001
      if(!realm.hall.visible)return
      // Dew: it hangs on to its shape, and shivers when it has been hit.
      glass.forEach((o,i)=>{
         const d=this.drops[i],q=o.age<1.3?Math.exp(-o.age*3.4)*Math.sin(o.age*21):0,breath=.012*Math.sin(t*1.9+i*2)
         d.collar.rotation.y=o.yaw
         d.body.scale.set(1+.13*q+breath,1-.17*q-breath,1+.13*q+breath)
         d.glow.value=damp(d.glow.value,i?o.glow:1,8,dt)
         a0.subVectors(o.to,o.o.at).normalize();d.outward.value.copy(a0)
         if(i)d.inward.value.subVectors(glass[0].o.at,o.o.at).normalize()
         else d.inward.value.copy(spot(84,15.4,43)).sub(o.o.at).normalize()
         const ray=this.rays[i],on=i?o.glow:1,target=on*(o.age<swing?.45:1)*(run.journal.flags.has('sealLight')&&depths.wake>.5?.55:1)
         this.lustre[i]=damp(this.lustre[i],target,9,dt)
         ray.root.visible=this.lustre[i]>.02
         ray.from.value.copy(o.o.at).addScaledVector(a0,size*.9);ray.to.value.copy(o.to);ray.power.value=this.lustre[i]*(.92+.08*Math.sin(t*2.3+i))
         const next=this.omens[i],a=depths.next(o)
         next.power.value=damp(next.power.value,a?1:0,a?5:12,dt);next.mesh.visible=next.power.value>.02
         if(a){next.from.value.copy(o.o.at).addScaledVector(b0.subVectors(a,o.o.at).normalize(),size*1.1);next.to.value.copy(a)}
      })
      const clear=realm.water.userData.clear.value as T.Vector4,onFall=glass[1].glow>.6&&glass[1].target==='fall'?1:0
      a0.copy(spot(fall.deg,fall.r-1,level+2.2));clear.set(a0.x,a0.y,a0.z,damp(clear.w,onFall,2.6,dt))
      this.fern.open.value=smooth(0,1,depths.fern)
      ;(this.bloom.userData.set as (n:number)=>void)(depths.open.bloom)
      this.bloom.userData.heat.value=.16+.06*Math.sin(t*1.1)+.30*depths.wake
      this.bloom.rotation.y=.35*smooth(0,1,depths.open.bloom)
      // It breathes by swelling, shut or open: its thirty petals are far too
      // many to be shaped anew for that.
      const swell=mix(.012,.016,depths.open.bloom)*Math.sin(t*mix(1.1,.8,depths.wake))
      this.bloom.scale.set(1+swell,1-.5*swell*depths.open.bloom+swell*(1-depths.open.bloom),1+swell)
      for(const [id,node] of this.buds){
         const open=depths.open[id]
         ;(node.userData.set as (n:number)=>void)(open)
         // Once the hall is bright they need no light of their own.
         node.userData.heat.value=(.34+.16*Math.sin(t*2+(id==='sealLight'?0:2))+(id==='sealLight'?depths.charge*.6:0)+.34*open)*(1-.62*depths.wake)
      }
      this.shy.render(depths.caps,t)
      // The whirl runs fast while the flower opens, and then takes its time.
      const scene=depths.scene?.id==='bloom'?depths.scene.age:9
      this.rush=damp(this.rush,scene>.9&&scene<5?.15:0,1.6,dt)
      this.rose=damp(this.rose,depths.wake>.02?1:0,.7,dt)
      this.whirl.phase.value+=dt*(.034+this.rush);this.whirl.power.value=this.rose;this.whirl.mesh.visible=this.rose>.01
      this.worm.render(t,dt,run.hero.p)
      this.pears.render(t,dt)
      this.moths.update(t,eye)
      const wake=realm.water.userData.wake.value as T.Vector4,swims=smooth(shore-.5,shore+1.5,worm.s)*smooth(foot+3.4,foot+.5,worm.s)
      wake.set(worm.joints[2].x,worm.joints[2].z,swims*clamp(.16+Math.abs(worm.v)*.5),0)
      // Five lights that move. The nearest moth gets the last of them.
      const spark=bank.spark.value as T.Vector4[],ink=bank.sparkInk.value as V[],put=(i:number,p:V,power:number,r:number,gr:number,b:number)=>{spark[i].set(p.x,p.y,p.z,power);ink[i].set(r,gr,b)}
      // And soft shadows, of the worm and of whoever is close.
      const blot=bank.blot.value as T.Vector4[]
      for(let i=0;i<4;i++){const j=worm.joints[1+i*2];blot[i].set(j.x,j.y-.45,j.z,.92-.06*i)}
      let n=4
      for(const e of run.enemies)if(n<6&&e.hit<0&&e.p.y<45&&e.p.distanceToSquared(run.hero.p)<100)blot[n++].set(e.p.x,e.p.y+e.lift+.3,e.p.z,.55)
      while(n<6)blot[n++].w=0
      const w=worm.joints[2],next=worm.ripe<pods.length?pods[worm.ripe]:undefined
      put(0,a0.set(w.x,w.y-.1,w.z),.5+1.9*this.worm.heat.value,.48,1,.78)
      put(1,next?a0.copy(next.at):a0.copy(buds.sealGlow).setY(buds.sealGlow.y+.9),next?1.5+.4*Math.sin(t*4.2):2.2*depths.open.sealGlow*(1-.72*depths.wake),1,.62,.26)
      const second=glass[1].glow
      put(2,glass[0].o.at,1.5,1,.94,.78)
      if(second>.05)put(3,a0.copy(glass[1].o.at),1.5*second,1,.94,.78)
      else put(3,a0.copy(glass[0].to),1.9*this.lustre[0]*Number(glass[0].target!==''),1,.90,.68)
      let near=20*20,moth=undefined as undefined|V
      for(const m of run.moths){const d=m.p.distanceToSquared(run.hero.p);if(m.hit<0&&d<near){near=d;moth=m.p}}
      const end=b0.copy(glass[1].to)
      if(second>.5&&glass[1].target)put(4,end,2.1*this.lustre[1],1,.90,.68)
      else if(moth)put(4,moth,.8,.86,.66,1)
      else spark[4].w=0
   }
}
