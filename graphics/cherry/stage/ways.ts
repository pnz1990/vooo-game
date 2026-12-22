import * as T from 'three'
import {V,TAU,clamp,mix,rng,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {STILL,type Shades} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {bark,cliff} from '../render/ground'
import {deckOf,rails,terrace,type Deck,rises} from './isles'
import {pillar} from './crag'

const planks=[0x9d744f,0x8b6343,0xae855c,0x94694a],log=0x7c573c,hemp=0xd0ad7c
export const at=(x:number,y:number,n:number)=>new V(x,y,-n)
type Dice=ReturnType<typeof rng>

// A dressed stone: a box with soft arrises, each face its own tone.
export function block(b:Draft,p:V,x:V,z:V,w:number,h:number,d:number,r:Dice,moss=.3,tint=1){
   const id=r(),e=Math.min(.07,h*.3),corner=(i:number,j:number,k:number,s=0)=>p.clone().addScaledVector(x,i*(w/2-s)).addScaledVector(z,k*(d/2-s)).add(new V(0,j,0)),c=new T.Color()
   const face=(q:V[],shade:number,ao:[number,number])=>{const k=b.count;q.forEach((v,i)=>b.point(v,c.setScalar(shade*tint),i===0||i===3?-1:1,i<2?1:0,i<2?ao[0]:ao[1],id,moss));b.quad(k,k+1,k+2,k+3)}
   const sway=()=>r(.94,1.06)
   const loop:[number,number][]=[[-1,1],[1,1],[1,-1],[-1,-1]]
   for(let i=0;i<4;i++){
      const [a,k]=loop[i],[m,n]=loop[(i+1)%4],shade=r(.86,1.08)
      face([corner(a,-h,k),corner(m,-h,n),corner(m,-e,n),corner(a,-e,k)],shade,[.62,.95])
      face([corner(a,-e,k),corner(m,-e,n),corner(m,0,n,e),corner(a,0,k,e)],shade*1.2,[.95,1])
   }
   face([corner(-1,0,1,e),corner(1,0,1,e),corner(1,0,-1,e),corner(-1,0,-1,e)],1.12*sway(),[1,1])
}
function post(b:Draft,p:V,tall:number,thick:number,r:Dice){
   loft(b,[[-1.1,thick,thick],[tall*.5,thick*1.04,thick],[tall-.1,thick*.97,thick*.97],[tall-.02,thick*.86,thick*.86],[tall,0,0]],new T.Color(log).multiplyScalar(r(.9,1.12)),
      {segments:9,steps:1,origin:p,deform:(v,a,y)=>{v.x+=.012*Math.sin(a*3+y*4)},pigment:(c,_a,y)=>{if(y>tall-.03)c.multiplyScalar(1.35)}})
}
function lashing(b:Draft,p:V,thick:number,turns=3){
   piping(b,Array.from({length:turns*9+1},(_,j)=>{const a=j*TAU/9;return new V(Math.cos(a)*thick,j*.0052,Math.sin(a)*thick).add(p)}),.024,hemp,4,1)
}
function ropeBridge(wood:Carpenter,logs:Draft,cord:Draft,d:Deck,r:Dice){
   const {road,half}=d,L=road.length,n=Math.round(L/.36),spot=(s:number,k:number,h:number)=>{const p=road.at(clamp(s,0,L),k);p.y+=h;return p}
   for(let i=0;i<=n;i++){
      const s=(i+.5)*L/(n+1),a=spot(s,-half-r(-.04,.1),-.04+r(-.012,.012)),b=spot(s,half+r(-.04,.1),-.04+r(-.012,.012))
      wood.beam(a,b,.07,.29*r(.92,1.06),planks[Math.floor(r(0,4))],r(-.05,.05),1)
   }
   const steps=Math.max(14,Math.round(L/.7))
   for(const k of [-1,1]){
      const w=half+.13
      sweep(cord,Array.from({length:steps+1},(_,i)=>ring(spot(i/steps*L,k*half*.78,-.13),.055)),new T.Color(0xa98253),{sides:5,divisions:steps})
      const hand=(f:number,h:number,sag:number)=>spot(f*L,k*w,h-sag*4*f*(1-f))
      for(const [h,sag,t] of [[1.08,.22,.036],[.56,.1,.026]])sweep(cord,Array.from({length:steps+1},(_,i)=>ring(hand(i/steps,h,sag),t)),new T.Color(hemp),{sides:5,divisions:steps})
      const ties=Math.max(5,Math.round(L/1.15))
      for(let i=1;i<ties;i++){const f=i/ties;piping(cord,[spot(f*L,k*w,-.1),hand(f,1.08,.22)],.018,hemp,4,1)}
      for(const s of [.02,L-.02]){
         const p=spot(s,k*(w+.05),0)
         post(logs,p,1.5,.145,r)
         lashing(cord,p.clone().setY(p.y+1),.17);lashing(cord,p.clone().setY(p.y+.5),.17,2)
      }
   }
}
// Two old roots, twisted together underneath a bridge, with a few creepers.
function braid(b:Draft,green:Draft,a:V,c:V,sag:number,thick:number,r:Dice){
   const L=a.distanceTo(c),n=Math.max(10,Math.round(L/1.1)),side=c.clone().sub(a).cross(up).normalize(),tint=new T.Color(0x8d6547)
   const mid=(f:number)=>a.clone().lerp(c,f).add(new V(0,-sag*4*f*(1-f),0))
   for(let k=0;k<3;k++){
      const ph=k*2.1+r(-.4,.4),w=thick*(1-.2*k),line=[]
      for(let i=0;i<=n;i++){
         const f=i/n,q=mid(f),g=f*L*.42+ph,s=Math.sin(Math.PI*f)**.5
         line.push(ring(q.addScaledVector(side,Math.sin(g)*thick*1.7*s).add(new V(0,Math.cos(g)*thick*1.3*s,0)),w*mix(1.35,.78,s)))
      }
      sweep(b,line,tint,{sides:7,divisions:n*2,ribs:(q,v)=>1+.14*Math.sin(3*q+v*17),offset:r(0,3)})
   }
   for(let i=0;i<L*.7;i++){
      const f=r(.08,.92),p=mid(f).addScaledVector(side,r(-.2,.2)),long=r(.4,1.9),k=[p.clone(),p.clone().add(new V(r(-.12,.12),-long*.5,r(-.12,.12))),p.clone().add(new V(r(-.2,.2),-long,r(-.2,.2)))]
      piping(green,k,.022,0x7f8a48,4,2)
      for(let j=1;j<long*7;j++){
         const q=k[0].clone().lerp(k[2],j/(long*7)),d=new V(r(-1,1),r(-.8,.1),r(-1,1)).normalize().multiplyScalar(r(.07,.15)),e=green.count,c1=new T.Color(r()<.5?0x7c8f45:0xa0a852),w=new V(-d.z,0,d.x).multiplyScalar(.42)
         green.point(q,c1,0,0,1,.02);green.point(q.clone().addScaledVector(d,.5).add(w),c1,0,0,1,.02);green.point(q.clone().add(d),c1,0,0,1,.02);green.point(q.clone().addScaledVector(d,.5).sub(w),c1,0,0,1,.02);green.quad(e,e+1,e+2,e+3)
      }
   }
}
function stairway(b:Draft,d:Deck,rise:number,r:Dice){
   const {road,half}=d,L=road.length,a=road.at(0),c=road.at(L),n=Math.round(Math.abs(c.y-a.y)/rise)
   for(let i=0;i<=n;i++){
      const s=(i+.5)*L/(n+1),p=road.at(s),q=road.at(Math.min(L,s+.2)),f=q.clone().sub(road.at(Math.max(0,s-.2))).setY(0).normalize(),x=new V(-f.z,0,f.x)
      p.y+=.03
      block(b,p,x,f,half*2*r(.96,1.06),.62,L/(n+1)*1.32,r,.5,r(.92,1.06))
   }
}
function rootWay(wood:Carpenter,limb:Draft,d:Deck,r:Dice){
   const {road,half}=d,L=road.length,tint=new T.Color(0x99704f)
   const run=(side:(f:number)=>number,h:(f:number)=>number,thick:(f:number)=>number,from=-.07,to=1.06)=>{
      const line=[],n=20
      for(let i=0;i<=n;i++){
         const f=mix(from,to,i/n),s=clamp(f)*L,p=road.at(s,side(f)),t=road.at(Math.min(L,s+.3)).sub(road.at(Math.max(0,s-.3))).setY(0).normalize()
         p.addScaledVector(t,(f-clamp(f))*L)
         p.y+=h(f)-(f<0?-f*22:0)-(f>1?(f-1)*26:0)
         line.push(ring(p,thick(f)))
      }
      sweep(limb,line,tint,{sides:14,divisions:62,cavity:.68,offset:r(0,3),ribs:(q,v)=>1+.1*Math.sin(3*q+v*11)+.06*Math.sin(7*q-v*19)})
   }
   run(f=>-half-.42-.3*Math.sin(f*6.2),f=>.02+.24*Math.sin(f*4.4+.6),f=>.56-.16*f)
   run(f=>half+.46+.28*Math.sin(f*5.4+1),f=>-.02+.26*Math.sin(f*5+2.2),f=>.64-.18*f)
   run(f=>.5*Math.sin(f*7),f=>-1.02+.16*Math.sin(f*8),f=>.74-.2*f)
   run(f=>-half*.6+.9*Math.sin(f*9+1),f=>-1.5-.3*Math.cos(f*6),()=>.34,-.04,1.03)
   run(f=>half*1.6+.6*Math.sin(f*8),f=>-.9-.5*Math.sin(f*4),()=>.3,-.03,.8)
   const n=Math.round(L/.44)
   for(let i=0;i<=n;i++){
      const s=(i+.5)*L/(n+1),a=road.at(s,-half-.1),b=road.at(s,half+.1)
      a.y-=.045;b.y-=.045
      wood.beam(a,b,.085,.33*r(.9,1.06),planks[Math.floor(r(0,4))],r(-.06,.06),1)
   }
}
function woodStair(wood:Carpenter,logs:Draft,cord:Draft,d:Deck,r:Dice){
   const {road,half}=d,L=road.length,n=Math.round((road.at(L).y-road.at(0).y)/rises.stair![0])
   for(let i=0;i<=n;i++){
      const s=(i+.5)*L/(n+1),a=road.at(s,-half),b=road.at(s,half)
      a.y+=.04;b.y+=.04
      wood.beam(a,b,.08,.4,planks[Math.floor(r(0,4))],r(-.02,.02),1)
   }
   for(const k of [-1,1])for(let i=0;i<8;i++){
      const a=road.at(L*i/8,k*(half+.04)),b=road.at(L*(i+1)/8,k*(half+.04));a.y-=.17;b.y-=.17
      wood.beam(a,b,.3,.09,log,0,1)
   }
   const poles=5,top:V[][]=[[],[]]
   for(let i=0;i<=poles;i++)[-1,1].forEach((k,j)=>{
      const p=road.at(L*mix(.03,.97,i/poles),k*(half+.16))
      post(logs,p,1.16,.08,r);lashing(cord,p.clone().setY(p.y+.94),.095,2)
      top[j].push(p.clone().setY(p.y+1))
   })
   for(const line of top)for(let i=0;i<line.length-1;i++){
      const a=line[i],b=line[i+1],m=a.clone().lerp(b,.5);m.y-=.16
      sweep(cord,[ring(a,.03),ring(m,.03),ring(b,.03)],new T.Color(hemp),{sides:5,divisions:6})
   }
}
function platform(wood:Carpenter,logs:Draft,cord:Draft,cloths:Draft,r:Dice){
   const {x,n,y,w,d}=terrace,boards=Math.round(w*2/.4)
   for(let i=0;i<boards;i++){
      const px=x-w+(i+.5)*w*2/boards
      wood.beam(at(px,y-.045,n-d-r(0,.12)),at(px,y-.045,n+d),.09,w*2/boards*.95,planks[Math.floor(r(0,4))],r(-.012,.012),1)
   }
   for(const e of [-d+.25,-d*.35,d*.35,d-.3])wood.beam(at(x-w-.15,y-.28,n+e),at(x+w+.15,y-.28,n+e),.34,.28,0x6f4d37,0,1)
   for(const e of [-w+.3,-w*.34,w*.34,w-.3]){
      wood.beam(at(x+e,y-.6,n-d+.1),at(x+e,y-.6,n+d+1.4),.3,.26,0x6f4d37,0,1)
      const foot=at(x+e*1.02,y-4.6-.6*Math.abs(e)/w,n-d+.5)
      wood.beam(foot,at(x+e,y-.3,n-d+.4),.3,.3,log,0,1)
      wood.beam(at(x+e*.98,y-6.4,n+d+.8),foot.clone().setY(y-1.2),.22,.24,0x6f4d37)
      wood.lash(foot.clone().setY(y-1.35),.23,.03,4)
   }
   for(const [a,b] of [[-w+.3,-w*.34],[-w*.34,w*.34],[w*.34,w-.3]]){
      wood.beam(at(x+a,y-3.9,n-d+.42),at(x+b,y-1.1,n-d+.42),.14,.16,0x6f4d37,0,1)
      wood.beam(at(x+b,y-3.9,n-d+.36),at(x+a,y-1.1,n-d+.36),.14,.16,0x6f4d37,0,1)
      wood.beam(at(x+a,y-2.5,n-d+.4),at(x+b,y-2.5,n-d+.4),.18,.18,log,0,1)
   }
   const runs=rails.map(line=>line.map(([a,b])=>at(a,y,b)))
   for(const line of runs)line.forEach((p,i)=>{
      post(logs,p,1.32,.115,r);lashing(cord,p.clone().setY(p.y+1.02),.135,3)
      const q=line[i+1]
      if(!q)return
      for(const [h,sag,t] of [[1.08,.2,.036],[.56,.12,.028]]){
         const a=p.clone().setY(y+h),b=q.clone().setY(y+h),m=a.clone().lerp(b,.5);m.y-=sag
         sweep(cord,[ring(a,t),ring(m,t),ring(b,t)],new T.Color(hemp),{sides:5,divisions:8})
      }
      // Little prayer cloths, tied on by whoever came this way before.
      for(let j=0;j<2;j++)if(r()<.7){
         const f=r(.25,.75),a=p.clone().lerp(q,f).setY(y+1.06-.2*4*f*(1-f)),l=r(.32,.5),e=q.clone().sub(p).setY(0).normalize().multiplyScalar(.1),k=cloths.count,c=new T.Color([0xc9543f,0xf2d9b6,0xd98a94][Math.floor(r(0,3))])
         cloths.point(a.clone().sub(e),c,-1,0,1,0,r());cloths.point(a.clone().add(e),c,1,0,1,0,r());cloths.point(a.clone().add(e).add(new V(0,-l,0)),c,1,1,1,.3,r());cloths.point(a.clone().sub(e).add(new V(0,-l*.86,0)),c,-1,1,1,.3,r());cloths.quad(k,k+1,k+2,k+3)
      }
   })
}
// Floating stones with a flat top, for feet, and a broken point below.
export function floe(b:Draft,p:V,wide:number,deep:number,r:Dice){
   pillar(b,p,p.y,p.y-deep,wide,new V(),r,.5,r(),1.05)
   for(let i=0;i<4;i++){const a=i*1.7+r(-.4,.4),k=wide*.52;pillar(b,p.clone().add(new V(Math.cos(a)*k,0,Math.sin(a)*k)),p.y-deep*r(.16,.3),p.y-deep*r(.7,1.1),wide*r(.36,.5),new V(-Math.cos(a)*.2,0,-Math.sin(a)*.2),r,0,r(),.9)}
}
export function ways(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(3307),wood=new Carpenter(909),logs=new Draft(),cord=new Draft(),limb=new Draft(),green=new Draft(),stone=new Draft(),cloths=new Draft()
   root.name='Ways'
   ropeBridge(wood,logs,cord,deckOf.get('lampBridge')!,r);ropeBridge(wood,logs,cord,deckOf.get('plankBridge')!,r)
   stairway(stone,deckOf.get('meadowSteps')!,rises.steps![0],r)
   rootWay(wood,limb,deckOf.get('rootBridge')!,r)
   woodStair(wood,logs,cord,deckOf.get('deckStair')!,r)
   platform(wood,logs,cord,cloths,r)
   braid(limb,green,at(-48.6,32.6,-77.6),at(-29.6,31.4,-78.8),3.1,.34,r)
   braid(limb,green,at(12.6,28.6,-91.4),at(24.6,29.4,-86.2),2.6,.3,r)
   braid(limb,green,at(-38.6,56.4,-17.4),at(-29,41.6,-9),2.2,.5,r)
   braid(limb,green,at(45.4,57.6,-20),at(31.4,41.8,-8.4),2.4,.46,r)
   braid(limb,green,at(-79,63.4,-20.8),at(-57.6,57.4,-20.4),3.4,.36,r)
   root.add(wood.mesh(joinery(u),'Planks'),logs.mesh(joinery(u),'Logs'),cord.mesh(celPaint(u,'vec3 twist=brush(patchUV*vec2(3.,2.2));base*=.86+.6*twist.r;rim=.13;'),'Ropes'),
      limb.mesh(bark(u),'Living roots'),green.mesh(celPaint(u,'rim=.13;wrap=.2;add=base*.1*day;',{},'P.xz+=A.y*vec2(sin(t*1.7+P.x),cos(t*1.4+P.z))*.6*wind;'),'Creepers'),stone.mesh(cliff(u),'Stone steps'),
      cloths.mesh(celPaint(u,'wrap=.3;rim=.2;',{},'float ph=t*2.6+P.x*2.+A.z*7.;P+=vec3(sin(ph)*.4,0.,cos(ph*.9)*.4)*A.y*(.3+wind);'),'Prayer cloths'))
   // Ropes, creepers and cloth never stop a body. Planks and steps are walked
   // on through the same courses that laid them.
   for(const m of root.children)m.userData.noClip=true
   shades?.register(root,STILL)
   return root
}
