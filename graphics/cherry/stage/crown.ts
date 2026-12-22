import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth,up} from '../../src/math'
import type {Puff} from '../render/blossom'
import {turnOf} from './bole'
import {aloft} from './heartwood'

// The crown of the great tree: its ten boughs, the blossom they carry, and
// the rooms the wind has kept open in it. Everybody asks here, whoever draws
// it, stands on it or flies into it.
export type Limb=[x:number,y:number,n:number,r:number][]
export const limbs:Limb[]=[
   [[-3.4,81,-.6,4.6],[-11.5,87,-3.5,3.3],[-22,90.8,-7.4,2.5],[-34,92.4,-9.4,1.9],[-46,95.4,-8.6,1.15],[-57,99.4,-6,.45]],
   [[3.8,79.5,-.8,4.7],[12.2,84.4,-4,3.4],[23.4,87.6,-7,2.55],[35.4,89.6,-8.8,1.9],[46.6,93.4,-8,1.15],[57,97.8,-5.6,.45]],
   [[-2.6,86,.6,5],[-7.4,96.6,1.8,3.6],[-13.6,104.6,4.4,2.6],[-22,111.4,7.8,1.6],[-32,117.4,11,.5]],
   [[2.8,86,.8,4.8],[7.8,96.4,1.4,3.5],[15.6,104.8,3.2,2.4],[25.4,111,6,1.5],[36,115.8,9,.5]],
   // This one lies low, like a road that leads away from the deck.
   [[.2,84,-2.4,4.1],[1.5,91.6,-10.4,3.1],[.4,95.6,-21.6,2.3],[-4.6,99,-33.6,1.5],[-9,103.4,-45,.45]],
   [[1.6,84,3.4,4.6],[5.6,92.4,13,3.2],[10.6,97.4,26,2.3],[13,101.6,40,1.4],[14.6,106,53,.45]],
   [[-3,84.6,3,4.2],[-12.6,91.6,13,2.9],[-24,96.4,24.4,2.05],[-34,101,35.4,1.2],[-43,105.6,45,.4]],
   [[4,84,2,4.2],[16,91,10.6,2.9],[29,95.6,20.4,2],[40.6,100.6,30,1.15],[50,105.4,38,.4]],
   [[2.4,88,-2,3.4],[9.4,97.6,-9.6,2.5],[19.6,103.4,-19,1.75],[30.4,106.4,-28.4,1.05],[39,109.6,-36,.35]],
   [[-2,88,-2,3.3],[-11.4,97.8,-10.4,2.4],[-22,103,-20,1.7],[-32.4,106,-28.6,1],[-41,109,-36,.35]]
]
// Every bough forks the way old cherries do: outwards, upwards, and never
// in a straight line.
export const spine=(l:Limb)=>new T.CatmullRomCurve3(l.map(([x,y,n])=>new V(x,y,-n)),false,'centripetal')
export const girth=(l:Limb,t:number)=>{const f=t*(l.length-1),i=Math.min(l.length-2,Math.floor(f));return mix(l[i][3],l[i+1][3],f-i)}
export const forks:Limb[]=(()=>{
   const r=rng(6077),list:Limb[]=[]
   const grow=(l:Limb,from:number,to:number,count:number,long:number,thick:number,spread:number,turn:number)=>{
      const curve=spine(l)
      for(let k=0;k<count;k++){
         const t=mix(from,to,count>1?k/(count-1):.5)+r(-.03,.03),s=(k+turn)%2?1:-1,p=curve.getPoint(t),way=curve.getTangent(t),q=girth(l,t)*thick*r(.9,1.1)
         const d=way.clone().applyAxisAngle(up,s*spread*r(.75,1.2));d.y=Math.max(0,d.y)*.4+r(.10,.40);d.normalize()
         const side=new V(-d.z,0,d.x).multiplyScalar(s),reach=long*r(.85,1.2)*(1-.35*t),at=(f:number,w:number,h:number)=>p.clone().addScaledVector(d,reach*f).addScaledVector(side,-reach*w).add(new V(0,reach*h,0))
         list.push([p.clone().addScaledVector(way,-q*.8),at(.24,-.035,-.02).addScaledVector(way,q*.5),at(.52,.085,-.035),at(.78,.07,.06),at(1,-.05,.20)].map((v,i)=>[v.x,v.y,-v.z,q*[1.12,.80,.56,.33,.035][i]]))
      }
   }
   limbs.forEach((l,i)=>grow(l,.34,.80,4,15,.60,.80,i))
   list.slice().forEach((l,i)=>grow(l,.46,.78,2,6.4,.62,.75,i))
   return list
})()
// How far somebody is inside the crown: 0 under the open sky, 1 between the
// boughs. The hole over the deck belongs to the sky.
export const inBlossom=(p:V)=>smooth(1.06,.84,Math.hypot(p.x*.0185,(p.y-101)*.040,p.z*.0192))*smooth(.5,5,Math.hypot(p.x-aloft.x,p.z+aloft.n)-wellAt(Math.max(p.y,101))+4)
// The wind that comes up through the trunk has kept a hole open in the
// blossom over it: how wide, by height.
export const wellAt=(y:number)=>mix(9.5,4.9,smooth(101,115,y))+2.4*smooth(126,139,y)
export const inWell=(p:V,slack:number)=>p.y>100&&Math.hypot(p.x-aloft.x,p.z+aloft.n)<wellAt(p.y)+slack
export function puffs(){
   const r=rng(4242),list:Puff[]=[]
   const put=(x:number,y:number,n:number,rad:number,h:number,light:number,hue=0)=>list.push({at:new V(x,y,-n),r:rad,h,light,hue})
   put(0,126,2,19.5,11.5,1.08)
   const hoop=(count:number,reach:number,y:number,rad:number,h:number,light:number,turn:number,skip?:(a:number)=>boolean)=>{
      for(let i=0;i<count;i++){
         const a=turn+i*TAU/count+r(-.1,.1)
         if(skip?.(a))continue
         const q=reach*r(.93,1.06),x=Math.cos(a)*q
         // Coral on the side the sun rises over, cooler rose on the other.
         put(x,y+r(-1.6,1.6),Math.sin(a)*q*.95,rad*r(.88,1.12),h*r(.9,1.12),light*r(.95,1.03),.16*x/60+r(-.06,.06))
      }
   }
   const facing=(a:number,w:number)=>Math.abs(turnOf(a+Math.PI/2))<w
   hoop(7,22,120,16.5,10,1.05,.3)
   hoop(11,42,110.5,15,9.4,1,.1)
   hoop(15,56.5,99.5,12.6,8.6,.95,.24,a=>facing(a,.1))
   hoop(13,59,89.5,9.8,7.2,.86,.05,a=>facing(a,.62))
   hoop(7,50,82.5,7.4,5.4,.78,.62,a=>facing(a,.8))
   // A dim inner storey, seen between the limbs from below.
   hoop(9,33,108.5,13.5,8,.62,.5)
   hoop(4,15,114,13,7,.6,.8)
   return list
}


// ------------------------------------------------- the backs of the boughs
// A bough as somebody sees it who walks on it: a line in plan, and over it
// the round of the bark, cut upright.
export interface Spot{x:number;n:number;s:number;d:number;side:number;axis:number;r:number;lean:number;way:[number,number]}
export class Bough{
   readonly length:number
   private at:{x:number;n:number;y:number;r:number;lean:number;s:number}[]=[]
   readonly box:[number,number,number,number]
   constructor(readonly limb:Limb,steps=72){
      const c=spine(limb),p=new V(),w=new V()
      let s=0
      for(let i=0;i<=steps;i++){
         const t=i/steps;c.getPoint(t,p);c.getTangent(t,w)
         const last=this.at[i-1];if(last)s+=Math.hypot(p.x-last.x,-p.z-last.n)
         this.at.push({x:p.x,n:-p.z,y:p.y,r:girth(limb,t)*1.02,lean:1/Math.max(.35,Math.hypot(w.x,w.z)),s})
      }
      this.length=s
      const xs=this.at.map(o=>o.x),ns=this.at.map(o=>o.n),q=Math.max(...this.at.map(o=>o.r))
      this.box=[Math.min(...xs)-q,Math.max(...xs)+q,Math.min(...ns)-q,Math.max(...ns)+q]
   }
   // The nearest place on the line.
   near(x:number,n:number):Spot{
      const {at}=this
      let best=Infinity,j=1,f=0
      for(let i=1;i<at.length;i++){
         const a=at[i-1],b=at[i],dx=b.x-a.x,dn=b.n-a.n,g=clamp(((x-a.x)*dx+(n-a.n)*dn)/(dx*dx+dn*dn)),d=(x-a.x-dx*g)**2+(n-a.n-dn*g)**2
         if(d<best){best=d;j=i;f=g}
      }
      return this.spot(j,f,x,n,Math.sqrt(best))
   }
   private spot(j:number,f:number,x?:number,n?:number,d=0):Spot{
      const a=this.at[j-1],b=this.at[j],l=Math.hypot(b.x-a.x,b.n-a.n),way:[number,number]=[(b.x-a.x)/l,(b.n-a.n)/l],px=mix(a.x,b.x,f),pn=mix(a.n,b.n,f)
      return {x:px,n:pn,s:mix(a.s,b.s,f),d,side:x===undefined?0:Math.sign((x-px)*way[1]-(n!-pn)*way[0])*d,axis:mix(a.y,b.y,f),r:mix(a.r,b.r,f),lean:mix(a.lean,b.lean,f),way}
   }
   at_(s:number):Spot{
      const {at}=this,q=clamp(s,0,this.length)
      let j=1
      while(j<at.length-1&&at[j].s<q)j++
      return this.spot(j,clamp((q-at[j-1].s)/(at[j].s-at[j-1].s)))
   }
   // The bark over a point beside the line. Too steep to stand on further
   // out than three quarters of the way to the edge.
   top(o:Spot,d=o.d){return o.axis+Math.sqrt(Math.max(0,o.r*o.r-d*d))*o.lean}
   on(s:number,side=0):V{const o=this.at_(s);return new V(o.x+o.way[1]*side,this.top(o,Math.abs(side)),-(o.n-o.way[0]*side))}
}
export const hold=.77
export const boughs=limbs.map(l=>new Bough(l))
// By where they lead.
export const south=boughs[4],southEast=boughs[8],east=boughs[1],high=boughs[3],northEast=boughs[7],southWest=boughs[9]

// ---------------------------------------------------------------- the rooms
// Where the wind keeps the crown open: round bars from one point to another,
// as wide as they say at either end. x, n, y, r.
export type Bar=[x0:number,n0:number,y0:number,r0:number,x1:number,n1:number,y1:number,r1:number]
export const rooms:Bar[]=[
   // Along the southern bough, and the gulf with the first pillar of wind.
   [.7,-5,99.5,4.4,.5,-16,101,5.6],[.5,-16,101,5.6,-6.8,-41,105,7.6],
   [-6,-37,105,6.6,7.5,-27.8,107,6.6],
   [7.5,-27.8,82,6.4,7.5,-27.8,119,5.6],
   [7.5,-27.8,109.5,6,20,-19.4,109.2,5],
   // A tunnel of blossom along the south-eastern one, and the window at its end.
   [13.5,-13.6,105.5,3.8,20,-19.3,108.4,4.4],[20,-19.3,108.4,4.4,33,-31,111,5],
   [33,-31,110.6,5,47,-41.5,107,7.4],[47,-41.5,107,7.4,62,-46,104,9],
   // Round the shoulder of the crown the wind road has worn a groove, and it
   // comes back in over the low eastern bough.
   [62,-46.5,104.4,7,71,-36,102.6,5],[71,-36,102.6,5,74.6,-25,100.8,5],[74.6,-25,100.8,5,70,-12.4,99.2,5],[70,-12.4,99.2,5,62,-7.6,98.4,5.6],[62,-7.6,98.4,5.6,47,-8,98,6.4],
   [47,-8,97.4,6.4,26,-6,93.8,5.6],[26,-6,93.8,5.6,19.4,-5.8,92.6,4.7],
   // The gulf in the north-east, with the second pillar in it.
   [28,-7,95,8,21,12,99,7.4],[29,-.5,72,5,29,-.5,101,5],
   // The north-eastern bough, the third pillar, and the lookout over it.
   [20.4,13.8,98.7,5,26.4,18.4,101.2,5.4],[22.8,12.3,95,5,22.8,12.3,119,4.4],[22.8,12.3,115,4.6,26,6,115.8,4.4],[19,4,112,3.6,26,6,115.8,4.4],
   // Down from the lookout to the door: under the parasol first, and then not.
   [26,6,115,4.4,26.9,17.4,111,5],[26.9,17.4,111,5,26.6,18.2,101.6,4.7],
   // West of it all, for whoever is curious.
   [5,-27,108,5.4,-10,-20,107.4,4.8],[-10,-20,107.4,4.8,-17,-16,106.4,4.6],[-15,-13.4,105.4,3.6,-27,-24.2,108.6,4.2],
   // On top of the world, with room for a lens at his back.
   [35.4,17,125.4,5.6,62,33,133,17],[35.4,17,125.4,5.6,27.4,12.8,127.4,4.4]
]
const p3=(o:Bar,x:number,n:number,y:number)=>{
   const dx=o[4]-o[0],dn=o[5]-o[1],dy=o[6]-o[2],f=clamp(((x-o[0])*dx+(n-o[1])*dn+(y-o[2])*dy)/(dx*dx+dn*dn+dy*dy))
   return Math.hypot(x-o[0]-dx*f,n-o[1]-dn*f,y-o[2]-dy*f)-mix(o[3],o[7],f)
}
// Metres to the wall of the nearest room. Below zero is open air.
export function airy(x:number,n:number,y:number){
   let d=Infinity
   if(y<78||y>146)return d
   for(const o of rooms){
      // Too far away to matter.
      if(Math.min(o[0],o[4])-x>d+16||x-Math.max(o[0],o[4])>d+16)continue
      d=Math.min(d,p3(o,x,n,y))
   }
   // Round the dancers' deck the hedge stands as high as a house. The wind
   // only has the hole over it.
   if(y>94)d=Math.min(d,y<107?Math.max(Math.abs(x-aloft.x)-aloft.w-.2,Math.abs(n-aloft.n)-aloft.d-.2):Math.hypot(x-aloft.x,n-aloft.n)-4.4)
   return d
}
// ------------------------------------------------------ blossom for shoulders
// Weeping branches hang from the ceiling between one room and the next. Tall
// lumps for whoever flies into them, and curtains for the eye.
export type Lump=[x:number,n:number,y:number,r:number,h:number]
export const weeping:Lump[]=[
   // Round the dancers' deck, as high as the ceiling.
   [8.2,-5.6,101,3.3,9.5],[8.4,-.6,101,3.3,9.5],[8.2,4.8,101,3.4,9.5],[4.4,9.4,101,3.6,9.5],[-1.4,10,101,3.6,9.5],[-6.4,7.6,101,3.6,9.5],[-7.6,2.4,101,3.4,9.5],[-7.6,-2.6,101,3.3,9.5],[-7.4,-6.8,101,3,9.5],
   // Between the south-eastern bough and the eastern one, from the trunk to
   // the shoulder of the crown.
   [11.8,-8.4,99.6,4.7,10.4],[16.8,-8,102.6,4.5,8.4],[20.6,-11.4,102,4.4,9],[24.6,-15,98.5,4.7,13.5],[29,-18.8,97.5,4.9,14.5],[33.8,-22.6,97.5,5,14.5],[38.8,-26.4,97.5,5.2,14.5],[44.4,-29.6,97,5.5,14.5],[50.4,-32.4,97,5.6,14.5],[56.6,-34.6,96,5.4,14],[62,-35,95,4.6,13],[12.4,-12.8,92.5,4,8],[17.4,-13.6,93,4.1,8.4],[65.6,-30.4,94,4.3,11.5],[66,-24.4,92.6,4,9],
   // Between the northern bough and the one with the knot. The west is free.
   [10.8,13.6,98,3.5,9.5],[13.2,18.8,98.5,4,11.5],[17,24.6,98.5,4.6,12.5],[21.4,30.6,98.5,5,13],[26,36.8,98,5.2,13],[30.6,43,97,5.2,13],[34.4,48.6,96,4.8,12],
   // Over the root of the high bough, and over the one in the north-east.
   // The eastern one grows out of a heap of blossom, or anybody could drop from
   // the southern bough onto its root and walk out along it.
   [12.4,-4.2,89.4,4.7,5.6],
   [11.6,2.4,105.4,4.6,5.4],[15.6,3.4,108.6,4.2,4.8],[13.8,8,94.6,4.1,5.4]
]
let lumps:{x:number;n:number;y:number;r:number;h:number}[]|undefined
export const lump=()=>lumps??=[...puffs().map(o=>({x:o.at.x,n:-o.at.z,y:o.at.y,r:o.r*.94,h:o.h*.94})),...[...weeping,...hull()].map(([x,n,y,r,h])=>({x,n,y,r,h}))]
// The stair through the roof goes in a coat of its own. Whoever lays it says so.
let hull:()=>Lump[]=()=>[]
export const coat=(list:()=>Lump[])=>{hull=list}
// How far it is to solid blossom, and below zero how deep one is in it.
export function thicket(x:number,n:number,y:number){
   if(y<78||y>142)return 9
   const d=clump(x,n,y)
   return d>=9?d:Math.max(d,-airy(x,n,y))
}
// The same before the wind has kept anything open.
export function clump(x:number,n:number,y:number){
   let d=9
   for(const o of lump()){
      const dx=x-o.x,dn=n-o.n,dy=y-o.y,flat=dx*dx+dn*dn
      if(flat>(o.r+9)**2||Math.abs(dy)>o.h+9)continue
      const a=flat/(o.r*o.r)+dy*dy/(o.h*o.h),b=flat/o.r**4+dy*dy/o.h**4,k=Math.sqrt(a)
      d=Math.min(d,b<1e-9?-Math.min(o.r,o.h):k*(k-1)/Math.sqrt(b))
   }
   return d
}
