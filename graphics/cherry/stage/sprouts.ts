import * as T from 'three'
import {TAU,V,fbm,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Glow} from '../render/glow'
import {blossom,leaf,strew} from './awakening'
import {about,brackets,brittle,core,floorY,gaps,gapOf,ground,reachOf,scales,shelf,shelfOf,shelves,sill,through,turn,vent,wayOf,within} from './heartwood'
import {brink} from './timber'
import {aside} from '../../src/render/shy'
import {amber,mushroom,rose,sow,sprigs,teal,type Hue} from './undergrowth'

// What grows in the Hollow Trunk. The mushrooms have come up with the damp
// from the hall below. The blossoms are the tree's own: they sleep in the
// walls, and break out wherever the wind gets to.
interface Tuft{at:V;size:number;hue:Hue;count:number;wide:number}
const low=(deg:number,r:number,size:number,hue:Hue,count=6,wide=.8):Tuft=>{const [x,n]=about(deg,r,floorY);return {at:new V(x,ground(x,n),-n),size,hue,count,wide}}
const up_=(id:string,deg:number,r:number,size:number,hue:Hue,count=5,wide=.5):Tuft=>{const o=shelfOf.get(id)!,[x,n]=about(deg,r,o.y);return {at:new V(x,shelf(o,x,n),-n),size,hue,count,wide}}
export const clumps:Tuft[]=[
   low(28,9.2,1.05,teal,8,1),low(352,9.4,.8,teal,6),low(338,9.6,.55,rose,5),low(88,8.8,1.15,teal,8,1.1),low(120,9.3,.7,rose,6),low(146,9.2,1.3,teal,9,1.2),low(172,9.6,.8,teal,6),low(200,9.4,1.1,teal,7,1),low(228,9.2,.7,rose,6),low(250,8.4,.9,teal,7),low(276,7.6,.6,teal,5,.6),
   low(292,8.6,.5,rose,5,.5),
   up_('first',52,6.7,.6,teal),up_('first',90,8,.75,amber),up_('niche',126,8.3,.5,rose,4,.35),up_('perch',283,6.7,.5,amber,4,.3),up_('sillWest',346,6.6,.6,amber),up_('sillWest',308,6.5,.5,rose,4,.4),up_('sillEast',20,6.9,.6,amber),up_('sillEast',57,6.6,.55,rose),
   up_('loft',98,7,.7,amber),up_('loft',146,7.3,.6,rose),up_('loft',204,6.8,.7,amber),up_('loft',255,6.9,.6,amber)
]
export const clumpGlows:Glow[]=clumps.map(o=>({at:o.at.clone().setY(o.at.y+.5+o.size*.55),reach:3.2+2.2*o.size,power:(o.hue===teal?3.6:2.8)*o.size,ink:o.hue.ink}))

// Not over an opening, nor where one stands or climbs.
const taken=(x:number,y:number,n:number)=>{
   const d=wayOf(x,n,y),r=reachOf(x,n,y)
   if(gaps.some(o=>Math.abs(y-o.y)<o.tall+1&&Math.abs(turn(o.deg,d))<20&&through(o,d,y)<1.35))return true
   for(const o of shelves)if(y>o.y-.1&&y<o.y+.12&&within(o,x,n)>-.2)return true
   for(const [a,q,h] of [...brackets,...brittle]){const [bx,bn]=about(a,q,h);if(Math.hypot(x-bx,n-bn)<1.7&&y>h-.8&&y<h+2.2)return true}
   for(const o of [scales.near,scales.far]){const [bx,bn]=about(o.deg,o.r,66);if(Math.hypot(x-bx,n-bn)<1.6&&y>61&&y<73)return true}
   return y<floorY+.5||r<3.2
}
// The wind opens them from below: late counts metres that it must have passed.
export function flowering(u:Fields,wood:readonly [T.Mesh,number,[number,number],number][]){
   const b=new Draft(),r=rng(8814),p=new V(),q=new V()
   for(const [m,tries,size,least] of wood)strew(b,m,tries,size,least,r,(x,y,n)=>!taken(x,y,n))
   // Sprays that let themselves down from the edge of every ledge.
   for(const o of shelves){
      if(o.boards)continue
      brink(o,.5).forEach(([x,n],i)=>{
         if(noise(i*.37+o.y,o.a0)<.52||reachOf(x,n,o.y)>core(wayOf(x,n,o.y),o.y)-.3)return
         if(gaps.some(g=>Math.abs(o.y-sill(g))<.4&&Math.abs(turn(g.deg,wayOf(x,n,o.y)))<13))return
         const long=r(.5,1.9),late=r(0,1.4),count=Math.round(long/.11)
         for(let k=0;k<count;k++){
            const f=k/count,out=q.set(r(-1,1),r(-.5,.5),r(-1,1)).normalize().clone()
            p.set(x+.10*Math.sin(f*5+i),o.y-.06-f*long,-n+.10*Math.cos(f*4+i)).addScaledVector(out,.09*(1-f*.6))
            blossom(b,p.clone(),out,mix(.115,.06,f)*r(.8,1.15),r,late+f*1.2,.12*f)
            if(k%5===1)leaf(b,p.clone(),out,new V(out.x,-.6,out.z).normalize(),.14,r,late+f,.12*f)
         }
      })
   }
   const paint=celPaint(u,aside+'ao=1.;wrap=.42;spice=.3;rim=.2;add=base*vec3(.20,.12,.095)*mix(.5,1.,day);',{},/*glsl*/`
      float open=clamp((breath.x+.8-A.y-uv.x)/2.6,0.,1.);
      open=open*open*(3.-2.*open);
      open*=(1.+.55*sin(3.14159*open))*smoothstep(.5,1.7,distance(A,cameraPosition));
      P=A+(P-A)*open+uv.y*vec3(sin(t*1.7+A.x*.6+A.z*.4),0.,cos(t*1.5+A.z*.7-A.x*.2))*(.3+breath.y);`)
   paint.vertexShader='uniform vec2 breath;\n'+paint.vertexShader
   const m=b.mesh(paint,'Blossoms in the wood')
   m.userData.noShade=m.userData.noClip=true
   return m
}
export function sprouts(u:Fields){
   const root=new T.Group(),r=rng(4410),glow=new Draft(),kinds=sprigs(r),cells:T.Matrix4[][]=kinds.map(()=>[]),o=new T.Object3D(),door=gapOf.get('rootDoor')!
   root.name='Sprouts'
   for(const q of clumps)for(let i=0;i<q.count;i++){
      const a=i*2.39996+q.at.x,d=i?q.wide*Math.sqrt(i/q.count):0,x=q.at.x+Math.cos(a)*d,z=q.at.z+Math.sin(a)*d,size=q.size*mix(1,.34,i/q.count)*r(.8,1.15)
      const flat=shelves.find(s=>Math.abs(s.y-q.at.y)<.3),y=flat?shelf(flat,x,-z):ground(x,-z)
      if(!Number.isFinite(y)||flat&&within(flat,x,-z)<.2||reachOf(x,-z,q.at.y)>core(wayOf(x,-z,q.at.y),q.at.y+.3)-.12)continue
      mushroom(glow,new V(x,y,z),size,new V(Math.cos(a)*r(.05,.3),0,Math.sin(a)*r(.05,.3)),q.hue,r)
   }
   const plant=(x:number,n:number,y:number,scale:number,kind:number)=>{o.position.set(x,y-.01,-n);o.rotation.set(r(-.1,.1),r(0,TAU),r(-.1,.1));o.scale.set(scale,scale*r(.8,1.25),scale);o.updateMatrix();cells[kind].push(o.matrix.clone())}
   for(let i=0;i<1500;i++){
      const d=r(0,360),far=core(d,floorY+.4),q=mix(vent.r+1.6,far-.15,Math.sqrt(r())),[x,n]=about(d,q,floorY),bed=.5+fbm(x*.42+5,n*.42,2),wall=smooth(1.7,.4,far-q)
      // The way to the door stays free, and so does everyone's step.
      if(Math.abs(turn(door.deg,d))*Math.PI/180*q<1.3||r()>.75*wall+.55*smooth(.56,.75,bed))continue
      plant(x,n,ground(x,n),r(.7,1.25),r()<.05+.2*wall?3+Math.floor(r(0,1.99)):Math.floor(r(0,2.99)))
   }
   for(const l of shelves){
      if(l.boards)continue
      const span=((l.a1-l.a0)%360+360)%360,free=(d:number)=>!gaps.some(g=>Math.abs(l.y-sill(g))<.4&&Math.abs(turn(g.deg,d))<14)
      for(let i=0;i<span*2.4;i++){
         const d=l.a0+r(.5,span-.5),q=core(d,l.y+.3)-r(.05,1.9)**1.5,[x,n]=about(d,q,l.y)
         if(within(l,x,n)<.3||!free(d))continue
         plant(x,n,shelf(l,x,n),r(.7,1.2),r()<.14?3+Math.floor(r(0,1.99)):Math.floor(r(0,2.99)))
      }
      for(const [x,n] of brink(l,.42)){const k=reachOf(x,n,l.y),d=wayOf(x,n,l.y);if(r()<.55&&k<core(d,l.y)-.3&&free(d)){const [a,b]=about(d,k+r(.05,.4),l.y);plant(a,b,l.y-.08,r(.6,.95),Math.floor(r(0,2.99)))}}
   }
   root.add(glow.mesh(celPaint(u,aside+'add=C*A.y*(.92+.2*sin(t*.8+A.z*6.3))*.95;rim=.2;spice=.2;'),'Caps in the trunk'))
   sow(u,root,kinds,cells,'Sprouts ')
   for(const m of root.children)m.userData.noClip=m.userData.noShade=true
   return root
}
