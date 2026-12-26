import * as T from 'three'
import {V,TAU,clamp,mix,rng} from '../../src/math'
import type {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {Kit,type Stuffs} from './kit'
import {floorY,hall,portico} from './plan'
import {at,brass,cream,ink} from './smith'

// The biggest gate of the factory, at the east end of the hall. Everything that
// was ever made here left through it, and so it is tied up like a present: one
// ribbon round both doors, and half of the bow on each.
export const gate={...portico,y:floorY,ring:.92}
// How far out and in the shut doors reach, hinges and ribbon and all.
export const leaves=[hall.x1-.28,hall.x1+.1] as const
const teal=0x2f7f78,deep=0x215c58,red=0xc8442f,rose=0xe2694a,rock=0xc9b792
// `u` metres north of its middle, `q` metres out of the wall towards the hall.
const on=(u:number,y:number,q:number)=>at(hall.x1-q,gate.n+u,y)
const arch=(u:number)=>gate.spring+Math.sqrt(Math.max(0,gate.half**2-u*u))
// Along the arch, from the floor in the south to the floor in the north, `out`
// metres outside of the opening. `f` runs from 0 to 1.
const leg=gate.spring-gate.y,bow=Math.PI*gate.half,whole=2*leg+bow
const path=(f:number,out:number,q:number)=>{
   const s=f*whole,r=gate.half+out
   if(s<leg)return on(-r,gate.y+s,q)
   if(s>leg+bow)return on(r,gate.y+whole-s,q)
   const g=(s-leg)/bow*Math.PI;return on(-Math.cos(g)*r,gate.spring+Math.sin(g)*r,q)
}
// Soft stones, one beside the other, each a little prouder than its joints.
function stones(d:Draft,out:number,wide:number,proud:number,many:number,tone:number,dice:()=>number){
   const profile:[number,number][]=[[0,0],[.02,.55],[.10,.86],[.30,1],[.70,1],[.90,.86],[.98,.55],[1,0]]
   for(let i=0;i<many;i++){
      const a=i/many,b=(i+1)/many,c=ink(tone).multiplyScalar(mix(.88,1.10,dice())),k=d.count,rows=5,lift=mix(.94,1.06,dice())
      for(let j=0;j<=rows;j++){
         const t=j/rows,edge=Math.min(1,Math.min(t,1-t)*7+.72),f=mix(a+.0012,b-.0012,t)
         for(const [r,q] of profile)d.point(path(f,out+wide*(.5+(r-.5)*mix(.965,1,edge)),proud*q*edge*lift),c,f*whole,r*wide,mix(.55,1,edge)*(q<.3?.6:1),d.piece,0)
      }
      d.join(k,profile.length-1,rows)
   }
}
const moulding=(d:Draft,out:number,q:number,r:number,tone:number,sides=9)=>sweep(d,Array.from({length:33},(_,i)=>hoop(path(i/32,out,q),r)),ink(tone),{sides,divisions:80,length:1})
export function frameOf(k:Kit){
   const {brick,brass:b,enamel}=k,r=rng(911),{y}=gate
   stones(brick,0,gate.ring,.62,23,rock,r);moulding(b,-.03,.50,.085,brass);moulding(brick,gate.ring+.05,.16,.13,0xb7a47e)
   for(const s of [-1,1]){
      // Feet that have been kicked by every cart for a hundred years.
      brick.lathe(hall.x1-.34,gate.n+s*(gate.half+.46),[[.80,y],[.82,y+.14],[.74,y+.30],[.70,y+.40],[.74,y+.52],[.60,y+.62],[0,y+.66]],0xbfae8c,22)
      // A lamp on a curled arm, left and right.
      const u=s*(gate.half+gate.ring+.42),h=gate.spring+.5
      sweep(k.iron,[on(u,h-.9,.02),on(u,h-.72,.34),on(u,h-.25,.62),on(u,h+.18,.60),on(u,h+.30,.40),on(u,h+.16,.32)].map((p,i)=>hoop(p,.052-.005*i)),ink(0x4b3a30),{sides:7,divisions:22,length:1})
      const c=on(u,h-.42,.62);b.lathe(c.x,-c.z,[[.05,c.y+.30],[.20,c.y+.22],[.30,c.y+.08],[.27,c.y+.06]],brass,18);oval(k.bulb,c.clone().setY(c.y-.02),.17,.21,.17,0xffd79a,{segments:16,steps:8,mask:()=>[1,1,0]})
   }
   // The keystone, and on it what this house is known for.
   const top=gate.spring+gate.half+gate.ring*.5,c=on(0,top,.52)
   oval(brick,c,.42,1.02,.88,rock,{segments:26,steps:12});oval(enamel,on(0,top,.80),.20,.76,.74,teal,{segments:24,steps:10})
   sweep(enamel,[-1,-.6,-.2,.2,.6,1].map(f=>{const g=f*1.05;return hoop(on(Math.sin(g)*.54,top+.24-Math.cos(g)*.46,1.0),.035+.135*Math.cos(f*1.32))}),ink(0xf0c232),{sides:10,divisions:20,length:1})
   // Where the carts turn, the floor is worn pale in half a circle.
   for(const [a,e,t] of [[5.0,5.5,0xb09a70],[2.6,2.85,0xb09a70]] as const){const n=30,q=brick.count,tone=ink(t);for(let i=0;i<=n;i++){const g=i/n*Math.PI;for(const v of [a,e])brick.point(at(hall.x1-.3-Math.sin(g)*v,gate.n-Math.cos(g)*v,y+.012),tone,g*v,v,1,0,0)}brick.join(q,1,n)}
}
// One door, with its hinge at the origin. `s` is 1 for the northern one. Along
// `v` one gets from the hinge to the middle.
export function doorOf(k:Kit,s:1|-1){
   const {enamel,iron,brass:b}=k,{half,y}=gate,p=(v:number,h:number,q:number)=>at(-q,-s*v,h),flip=s>0,many=5,wide=half/many,r=rng(s>0?93:94)
   for(let i=0;i<many;i++){
      // A board, rounded at both edges and cut along the arch.
      const a=i*wide,e=a+wide-.012,tone=ink(i%2?teal:0x34877f).multiplyScalar(r(.92,1.08)),n=enamel.count,cols=[[a,.10],[a+.02,.17],[a+.075,.205],[(a+e)/2,.215],[e-.075,.205],[e-.02,.17],[e,.10]],rows=12
      for(let j=0;j<=rows;j++)for(const [v,q] of cols){const top=arch(half-clamp(v,.03,half))-.01,f=j/rows;enamel.point(p(v,mix(y+.05,top,f),q),tone,v,f*(top-y),q<.15?.45:mix(.62,1,clamp(f*5)),0,0)}
      enamel.join(n,cols.length-1,rows,flip)
   }
   // The back of it: the same boards, darker, and two ledges that hold them.
   for(let i=0;i<many;i++){
      const a=i*wide,e=a+wide-.012,tone=ink(i%2?deep:0x2a6b65).multiplyScalar(r(.92,1.08)),n=enamel.count,cols=[[a,.02],[a+.02,-.05],[a+.075,-.08],[(a+e)/2,-.09],[e-.075,-.08],[e-.02,-.05],[e,.02]],rows=8
      for(let j=0;j<=rows;j++)for(const [v,q] of cols){const top=arch(half-clamp(v,.03,half))-.01,f=j/rows;enamel.point(p(v,mix(y+.05,top,f),q),tone,v,f*(top-y),q>0?.45:mix(.62,1,clamp(f*5)),0,0)}
      enamel.join(n,cols.length-1,rows,!flip)
   }
   for(const h of [y+.62,y+2.1,y+3.5])sweep(iron,[.10,1.1,2.1,3.1,half-.10].map(v=>hoop(p(v,h,-.13),.05,.13)),ink(0x4b3a30),{sides:8,divisions:10,length:1})
   // A brass edge round the top, and a kicking plate that has seen a lot.
   sweep(b,Array.from({length:19},(_,i)=>{const g=i/18*Math.PI/2;return hoop(p(half-Math.cos(g)*(half-.16),gate.spring+Math.sin(g)*(half-.16),.23),.055)}),ink(brass),{sides:7,divisions:40,length:1})
   sweep(b,[hoop(p(.12,y+.08,.235),.05),hoop(p(.12,gate.spring,.235),.05)],ink(brass),{sides:7,divisions:4,length:1})
   // The edges in the middle touch, or daylight would flicker between the doors.
   sweep(b,[hoop(p(half-.07,y+.08,.235),.074),hoop(p(half-.07,arch(.07)-.16,.235),.074)],ink(brass),{sides:7,divisions:6,length:1})
   for(const h of [.22,.62])sweep(iron,[hoop(p(.16,y+h,.225),.045),hoop(p(half-.1,y+h,.225),.045)],ink(0x5d4636),{sides:7,divisions:3,length:1})
   // Hinges that grew like a vine: a long arm, a curl at its end, and two leaves.
   for(const h of [1.75,5.55]){
      const h0=y+h,arm=[p(.0,h0,.24),p(.7,h0+.05,.27),p(1.5,h0-.03,.27),p(2.15,h0+.05,.26),p(2.62,h0+.28,.26),p(2.60,h0+.62,.26),p(2.30,h0+.68,.26),p(2.18,h0+.46,.26),p(2.36,h0+.38,.26)]
      sweep(iron,arm.map((q,i)=>hoop(q,.12-.010*i,.12-.011*i)),ink(0x4a3a31),{sides:8,divisions:52,length:1})
      for(const u of [-1,1])sweep(iron,[p(.75,h0,.25),p(1.05,h0+u*.30,.26),p(1.42,h0+u*.44,.26),p(1.70,h0+u*.36,.26)].map((q,i)=>hoop(q,[.05,.12,.10,.02][i],.05)),ink(0x4a3a31),{sides:8,divisions:18,length:1})
      for(const v of [.32,1.15,1.85])oval(b,p(v,h0+.02,.35),.05,.07,.07,brass,{segments:12,steps:6})
      b.drum(p(.0,h0-.34,.14),p(.0,h0+.34,.14),.15,brass,{sides:14})
   }
   // A round window each, for whoever is curious.
   {
      const v=half-1.72,h=gate.spring+1.72,c=p(v,h,.22),line=Array.from({length:25},(_,i)=>{const g=i/24*TAU;return hoop(p(v+Math.cos(g)*.66,h+Math.sin(g)*.66,.25),.09)})
      sweep(b,line,ink(brass),{sides:9,divisions:48,length:1});for(let i=0;i<8;i++){const g=(i+.5)/8*TAU;oval(iron,p(v+Math.cos(g)*.66,h+Math.sin(g)*.66,.34),.03,.045,.045,0x5d4636,{segments:9,steps:5})}
      const n=k.pane.count,tone=ink(0xf2b45a);k.pane.point(c,tone,0,0,.37,.2,0);for(let i=0;i<=24;i++){const g=i/24*TAU;k.pane.point(p(v+Math.cos(g)*.62,h+Math.sin(g)*.62,.22),tone,Math.cos(g),Math.sin(g),.37,.2,0)}
      for(let i=0;i<24;i++)flip?k.pane.triangle(n,n+2+i,n+1+i):k.pane.triangle(n,n+1+i,n+2+i)
      for(const g of [0,Math.PI/2])sweep(b,[hoop(p(v-Math.cos(g)*.62,h-Math.sin(g)*.62,.25),.035),hoop(p(v+Math.cos(g)*.62,h+Math.sin(g)*.62,.25),.035)],ink(brass),{sides:6,divisions:2,length:1})
   }
   // The ribbon: one half of the band, one loop, one tail, and half of the knot.
   {
      const h0=y+3.0,silk=ink(red),light=ink(rose),flat=(line:[number,number,number,number][],c:T.Color,w0=.26)=>{
         // A strip of silk through points (v, height, out, width).
         const n=enamel.count,m=line.length-1,q=m*5,curve=new T.CatmullRomCurve3(line.map(o=>new V(o[0],o[1],o[2])),false,'centripetal'),a=new V(),d=new V()
         for(let j=0;j<=q;j++){const f=j/q;curve.getPoint(f,a);curve.getTangent(f,d);const l=Math.hypot(d.x,d.y)||1,i=Math.min(m-1,Math.floor(f*m)),w=mix(line[i][3],line[i+1][3],f*m-i)*w0/.26;for(let u=-2;u<=2;u++)enamel.point(p(a.x-d.y/l*w*u/2,a.y+d.x/l*w*u/2,a.z+.035*(1-u*u/4)),c,u*w,f*3,mix(.72,1,1-Math.abs(u)/2.6),0,0)}
         enamel.join(n,4,q,s<0)
      }
      flat([[.02,h0,.24,.30],[half*.5,h0+.02,.27,.30],[half+.0,h0,.30,.30]],silk)
      const m=half
      flat([[m-.08,h0-.05,.40,.12],[m-.55,h0-.55,.46,.24],[m-.98,h0-1.35,.40,.30],[m-1.10,h0-2.05,.32,.34]],silk)
      flat([[m-.05,h0+.02,.40,.10],[m-.60,h0+.55,.72,.30],[m-1.35,h0+.78,.86,.36],[m-1.78,h0+.42,.80,.34],[m-1.50,h0+.02,.66,.30],[m-.75,h0-.10,.50,.20],[m-.05,h0-.02,.42,.10]],light)
      oval(enamel,p(m-.17,h0,.50),.24,.27,.21,red,{segments:18,steps:9})
   }
   // A handle, bent like everything in this house.
   sweep(b,[p(half-.42,y+1.35,.22),p(half-.46,y+1.42,.44),p(half-.56,y+1.85,.52),p(half-.46,y+2.28,.44),p(half-.42,y+2.35,.22)].map((q,i)=>hoop(q,[.05,.07,.09,.07,.05][i])),ink(0xe9b04a),{sides:9,divisions:22,length:1})
}
// What still waits to be sent: round boxes, soft sacks, and a rolled up carpet.
export const waiting=[{x:110.4,n:-3.1,r:.95},{x:109.5,n:-4.7,r:.7},{x:110.6,n:11.9,r:.9}] as const
export function parcelsOf(k:Kit){
   const {enamel,wood}=k,y=floorY
   const tin=(x:number,n:number,y0:number,r:number,h:number,c:number,lid:number,tie:number)=>{
      enamel.lathe(x,n,[[r*.96,y0],[r,y0+.03],[r,y0+h*.72],[r*1.06,y0+h*.72],[r*1.07,y0+h*.96],[r*1.0,y0+h],[0,y0+h+.015]],ink(c),26,f=>f>y0+h*.71?lid:c)
      for(const g of [.4,.4+Math.PI/2]){const s=(v:number,q:number)=>at(x+Math.sin(g)*v,n+Math.cos(g)*v,q);sweep(enamel,[s(-r*1.03,y0+.02),s(-r*1.09,y0+h*.8),s(-r*.9,y0+h+.03),s(0,y0+h+.05),s(r*.9,y0+h+.03),s(r*1.09,y0+h*.8),s(r*1.03,y0+.02)].map(o=>hoop(o,.035,.06)),ink(tie),{sides:6,divisions:30,length:1})}
      for(const s of [-1,1])sweep(enamel,[[0,.05],[.16,.24],[.36,.26],[.38,.10],[.18,.04],[0,.05]].map(([v,q])=>hoop(at(x+Math.sin(.9)*v*s*r,n+Math.cos(.9)*v*s*r,y0+h+q*r+.02),.035,.05)),ink(tie),{sides:6,divisions:22,length:1})
   }
   const sack=(x:number,n:number,m:number)=>{enamel.lathe(x,n,[[0,y],[.38*m,y+.02],[.52*m,y+.16*m],[.53*m,y+.44*m],[.42*m,y+.72*m],[.22*m,y+.90*m],[.15*m,y+.96*m],[.18*m,y+1.02*m],[.29*m,y+1.15*m],[.24*m,y+1.17*m],[.1*m,y+1.02*m]],0xb79a6c,20);wood.lash(at(x,n,y+.95*m),.14*m,.02,2.4)}
   tin(110.5,-3.0,y,.82,.78,0xe6d3a4,0xc8503a,0x2f7f78);tin(110.42,-3.05,y+.80,.58,.62,0x7fb0a4,0xf1dfb4,0xc8503a);tin(110.5,-2.98,y+1.44,.36,.42,0xe9b04a,0xb5452f,cream)
   sack(109.5,-4.7,1.15);tin(110.7,11.9,y,.74,.66,0x5f86a8,0xf1dfb4,0xe9b04a);tin(110.66,11.86,y+.68,.50,.50,0xe0785a,0xf4e2c4,0x2f7f78);sack(111,13.4,.95)
   // Somebody has put a plant there, so that it looks nice.
   const t=k.pot(at(109.7,10.7,y),.40,0x3f6f8a);for(let i=0;i<9;i++)k.leaf(t,i/9*TAU+.3,1.1+.35*(i%3),1.35+.4*(i%2),.24,i%2?0x5f8f45:0x7fa54c,{rows:8,droop:.9,torn:.6})
}
export class GreatGate{
   readonly root=new T.Group()
   readonly doors:T.Group[]
   constructor(m:Stuffs){
      const make=(seed:number,name:string,draw:(k:Kit)=>void,to=new T.Group())=>{const k=new Kit(seed,name);draw(k);return k.build(m,to)}
      this.root.name='The big gate';this.root.add(make(2501,'the gate',frameOf),make(2511,'what waits',parcelsOf))
      this.doors=([1,-1] as const).map(s=>{const g=make(2520+s,'a door',k=>doorOf(k,s));g.position.copy(on(s*gate.half,0,0));return g})
   }
}
