import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Scales as Balance} from '../game/climb'
import type {Slab} from '../game/places'
import {scales,seat} from '../stage/heartwood'
import {sheer,shy} from '../../src/render/shy'
import {honey} from '../../src/render/heartwood'

// Two leaves on one vine, and the honey that decides between them.
const hub=1.62,honeyed=0xf0a83c
function pan(u:Fields,seed:number){
   const root=new T.Group(),leaf=new Draft(),cord=new Draft(),r=rng(seed),w=scales.w,c=new T.Color(),rows=8,cols=44
   const edge=(a:number)=>w*(1.04+.045*Math.sin(a*7+seed)+.03*Math.sin(a*13)-.20*Math.exp(-((a-Math.PI)**2)*9)+.24*Math.exp(-(Math.sin(a/2)**2)*60))
   const lift=(f:number,a:number)=>.02-.10*(1-f)*(1-f)+.20*smooth(.72,1,f)*(1+.35*Math.sin(a*5+seed))
   for(const [side,drop] of [[1,0],[-1,.05]] as const){
      const k=leaf.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const f=j/rows,a=(i%cols)*TAU/cols,q=edge(a)*f,vein=Math.abs(((a/TAU*9)%1)-.5)*2
         c.set(side>0?0x6f8f4a:0x9aa765).lerp(new T.Color(0xb7bd6d),smooth(.72,1,vein)*.75).lerp(new T.Color(0xd9a05c),smooth(.84,1,f)*.6).lerp(new T.Color(0x47683f),.4*(1-f))
         leaf.point(new V(Math.sin(a)*q,lift(f,a)-drop*(1-f*.8),Math.cos(a)*q),c,a,f,mix(.72,1,f),.4,.2)
      }
      leaf.join(k,cols,rows,side>0)
   }
   for(let i=0;i<3;i++){
      const a=i*TAU/3+.5+seed,q=edge(a)*.93,p=new V(Math.sin(a)*q,lift(.93,a),Math.cos(a)*q)
      piping(cord,[p.clone().add(new V(0,-.12,0)),p,p.clone().multiplyScalar(.5).setY(mix(p.y,hub,.55)),new V(0,hub,0)],.028,0x8b7348,6,4)
      for(let k=0;k<2;k++){const f=r(.25,.7),q2=p.clone().multiplyScalar(1-f).setY(mix(p.y,hub,f)),d=new V(r(-1,1),r(-.2,.4),r(-1,1)).normalize().multiplyScalar(.17);loft(leaf,[[0,0,0],[.35,.3,.05],[.7,.22,.04],[1,0,0]].map(([y,x,z])=>[y*.19,x*.19,z*.19] as [number,number,number]),0x8fae5c,{segments:7,steps:1,origin:q2,rotation:new T.Quaternion().setFromUnitVectors(up,d.normalize())})}
   }
   piping(cord,[new V(0,hub-.05,0),new V(0,hub+.12,0)],.07,0x7a6440,7,1)
   root.add(leaf.mesh(celPaint(u,sheer+'vec3 g=brush(patchUV*vec2(.8,.6));base*=.88+.35*g.r;wrap=.34;rim=.24;spice=.4;'),'Leaf pan'),cord.mesh(celPaint(u,shy+'rim=.14;wrap=.2;'),'Pan cords'))
   return root
}
export class Balances{
   readonly root=new T.Group()
   private near:T.Group
   private far:T.Group
   private ropes:T.Mesh[]=[]
   private drop:T.Mesh
   private pool:T.Mesh
   private strand:T.Mesh
   constructor(u:Fields,readonly model:Balance){
      this.root.name='Leaf scales'
      this.near=pan(u,1);this.far=pan(u,4)
      const vine=new Draft(),paint=celPaint(u,'base*=.86+.28*sin(P.y*9.+atan(N.x,N.z)*2.);rim=.14;wrap=.2;')
      sweep(vine,[ring(new V(0,0,0),.05),ring(new V(0,.5,0),.045),ring(new V(0,1,0),.05)],new T.Color(0x7d7a45),{sides:7,divisions:4})
      for(let i=0;i<2;i++){const m=vine.mesh(paint,'Scale vine');m.frustumCulled=false;this.ropes.push(m)}
      // Over the beam, from pulley to pulley.
      const a=seat(scales.far.deg,scales.far.r,scales.beam+.27),b=seat(scales.near.deg,scales.near.r,scales.beam+.27),over=new Draft()
      piping(over,Array.from({length:9},(_,i)=>a.clone().lerp(b,i/8).add(new V(0,-.18*Math.sin(i/8*Math.PI),0))),.048,0x7d7a45,7,2)
      const gold=honey(u),d=new Draft(),pool=new Draft(),s=new Draft(),at=model.at
      loft(d,[[-.42,0,0],[-.38,.16,.16],[-.24,.30,.30],[-.05,.33,.33],[.14,.23,.23],[.34,.08,.08],[.5,.03,.03]],honeyed,{segments:18,steps:3})
      loft(pool,[[0,.74,.74],[.05,.72,.72],[.09,.5,.5],[.10,0,0]],honeyed,{segments:24,steps:2,deform:(p,a)=>{p.x*=1+.07*Math.sin(a*4);p.z*=1+.08*Math.sin(a*3+1)}})
      const line=[];for(let i=0;i<=8;i++){const f=i/8;line.push(ring(new V(at.x+.05*Math.sin(i*1.4)*(1-f),mix(73.4,at.y+.42,f),at.z+.04*Math.cos(i*1.1)*(1-f)),mix(.13,.035,smooth(0,.7,f))*(1+.25*Math.sin(i*2.1))))}
      sweep(s,line,new T.Color(honeyed),{sides:8,divisions:26})
      this.drop=d.mesh(gold,'Drop of honey');this.pool=pool.mesh(gold,'Honey in the leaf');this.strand=s.mesh(gold,'Honey strand')
      this.far.add(this.pool);this.pool.position.y=-.05
      this.root.add(this.near,this.far,...this.ropes,over.mesh(paint,'Vine over the beam'),this.drop,this.strand)
   }
   render(t:number){
      const {model:m}=this,set=(node:T.Group,s:Slab,rope:T.Mesh,k:number)=>{
         const sway=.02*Math.sin(t*1.3+k),v=clamp(s.dy*60,-1,1)
         node.position.set(s.x,s.y,-s.n);node.rotation.set(sway-.02*v,.2*Math.sin(t*.4+k*2),sway*.8)
         rope.position.set(s.x,s.y+hub+.1,-s.n);rope.scale.set(1,Math.max(.1,scales.beam-.2-(s.y+hub+.1)),1)
      }
      set(this.near,m.near,this.ropes[0],0);set(this.far,m.far,this.ropes[1],2)
      const falls=m.fall>=0,y=m.at.y-(falls?10*m.fall*m.fall:0),big=falls?1:smooth(0,1,m.drop)
      this.drop.position.set(m.at.x,y-.1*big+.03*Math.sin(t*2.1)*Number(!falls),m.at.z)
      this.drop.visible=big>.04
      this.drop.scale.set(big*(falls?.86:1+.05*Math.sin(t*2.1)),big*(falls?1.35:1-.05*Math.sin(t*2.1)),big*(falls?.86:1))
      this.pool.visible=m.load>.02;this.pool.scale.set(Math.sqrt(m.load),mix(.5,1.5,m.load),Math.sqrt(m.load))
   }
   get shine(){return this.drop.position}
}
