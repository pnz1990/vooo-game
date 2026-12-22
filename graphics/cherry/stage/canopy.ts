import {CatmullRomCurve3} from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {airy,boughs,coat,east,forks,high,hold,limbs,northEast,south,southEast,southWest,spine,type Bough,type Limb} from './crown'
import {aloft} from './heartwood'
import {cap,heart,isleOf,lay} from './isles'

// The Canopy. Out over the southern bough, up with the wind, along the
// south-eastern one and out into the open sky, back in over the eastern
// bough, across on the backs of bumblebees, past the Watcher's Door, and out
// on top of the world. x is east, n north, y up, as everywhere.
export {south,southEast,east,high,northEast,southWest}

// ---------------------------------------------------------- the first steps
// Down a gangway from the dancers' deck to where the bough is broad enough.
const foot=south.near(1.4,-14.2)
export const gangway={x:aloft.x,n:aloft.n-aloft.d+.05,y:aloft.y-.02,to:{x:foot.x,n:foot.n,y:south.top(foot,0)+.03},half:.95,sag:.42}
const plank=(x:number,n:number)=>{
   const {to}=gangway,dx=to.x-gangway.x,dn=to.n-gangway.n,l=Math.hypot(dx,dn),f=((x-gangway.x)*dx+(n-gangway.n)*dn)/(l*l),d=Math.abs((x-gangway.x)*dn-(n-gangway.n)*dx)/l
   return f<0||f>1||d>gangway.half?-Infinity:mix(gangway.y,to.y,f)-gangway.sag*Math.sin(f*Math.PI)
}
lay({id:'gangway',x0:aloft.x-1.4,x1:foot.x+1.4,n0:foot.n-.1,n1:gangway.n+.05,low:94.5,high:aloft.y+.4,height:plank})

// Where a bough leaves the bole it is still part of it.
const born=(b:Bough)=>{let s=0;while(s<b.length){const o=b.at_(s);if(Math.hypot(o.x,o.n)>11.7||Math.abs(o.x-aloft.x)>aloft.w+1.3&&Math.hypot(o.x,o.n)>9.6)break;s+=.25}return s}
const thin=(b:Bough)=>{let s=b.length;while(s>0&&b.at_(s).r<.46)s-=.25;return s}
// Boards make a thin bough as broad as a path, from one station to another.
export interface Boarded{bough:Bough;from:number;to:number;half:number}
export const boarded:Boarded[]=[
   {bough:south,from:south.near(-3.2,-30.4).s,to:south.near(-5.9,-36.6).s,half:1.25},
   {bough:southEast,from:southEast.near(24.6,-23.4).s,to:southEast.near(32,-29.9).s,half:1.15},
   {bough:east,from:east.near(39.4,-8.8).s,to:east.near(46.2,-8).s,half:1.25}
]
export const halfAt=(b:Bough,s:number)=>{const k=boarded.find(o=>o.bough===b&&s>=o.from&&s<=o.to);return Math.max(b.at_(s).r*hold,k?.half??0)}
// ----------------------------------------------------- the knot and its door
const u:[number,number]=(()=>{const o=northEast.near(31.5,22.4);return o.way})()
const heartOf=northEast.near(31.5,22.4)
export const knot={x:heartOf.x,n:heartOf.n,y:100.6,r:4.7,h:4.7,floor:97.55,way:u,room:3.15,door:{half:1.05,tall:2.55}}
// A frame of reference in it: how far along the bough, and how far to the right.
export const inKnot=(along:number,side:number,y:number)=>new V(knot.x+u[0]*along+u[1]*side,y,-(knot.n+u[1]*along-u[0]*side))
export const knotSpot=(x:number,n:number)=>{const dx=x-knot.x,dn=n-knot.n;return {along:dx*u[0]+dn*u[1],side:dx*u[1]-dn*u[0]}}
export const gateAt=-3.75
// Inside it there is no bough any more, only a room.
export const swallowed=(x:number,n:number)=>{const {along,side}=knotSpot(x,n);return Math.hypot(along,side)<knot.room+.12||along<0&&along>-knot.r&&Math.abs(side)<knot.door.half+.15}

export const walk=boughs.map(b=>({from:b===east?b.near(16,-5.1).s:b===northEast?b.near(16.6,11).s:b===southEast?b.near(12.6,-12.7).s:b===high?b.near(18.6,4).s:born(b),to:thin(b)}))
boughs.forEach((b,i)=>{
   const [x0,x1,n0,n1]=b.box,{from,to}=walk[i],ys=[from,to].map(s=>b.top(b.at_(s),0))
   lay({id:'bough'+i,x0,x1,n0,n1,low:Math.min(...ys)-3.4,high:Math.max(...ys)+.4,height(x,n){
      const o=b.near(x,n)
      if(o.s<from||o.s>to||b===northEast&&swallowed(x,n))return -Infinity
      const k=boarded.find(q=>q.bough===b&&o.s>=q.from&&o.s<=q.to)
      if(k&&o.d<k.half)return b.top(o,0)+.05
      return o.d<o.r*hold?b.top(o):-Infinity
   }})
})

// ---------------------------------------------------------------- platforms
// One of them is a pad of moss that leans the way its bough does.
export interface Stand{id:string;x:number;n:number;y:number;r:number;leans?:Bough}
export const levelOf=(o:Stand,x:number,n:number)=>{if(!o.leans)return o.y;const q=o.leans.near(x,n);return o.leans.top(q,0)-.3}
const on=(id:string,b:Bough,x:number,n:number,r:number,up=.1,side=0):Stand=>{const o=b.near(x,n);return {id,x:o.x+o.way[1]*side,n:o.n-o.way[0]*side,y:b.top(o,0)+up,r}}
export const stands:Stand[]=[
   on('perch',south,-6.6,-38.4,2.45,.12),
   on('window',southEast,33.2,-30.9,2.3,.14),
   on('dock',east,47.6,-7.9,2.4,.12),
   {...on('hollyhock',northEast,20.6,14,2.05,-.3,2.5),leans:northEast},
   on('lookout',high,25.6,6,2.1,.16)
]
export const standOf=new Map(stands.map(o=>[o.id,o]))
// A platform is level and a bough is not. Boards lead up from the bark.
export interface Ramp{bough:Bough;stand:Stand;half:number;slope:number;long:number}
export const ramps:Ramp[]=([['perch',south,1.25],['window',southEast,1.15],['dock',east,1.25]] as const).map(([id,bough,half])=>{
   const stand=standOf.get(id)!,slope=.42,at=bough.near(stand.x,stand.n).s
   let long=.1
   while(long<6&&bough.top(bough.at_(at-stand.r-long),0)+.05<stand.y-slope*long)long+=.05
   return {bough,stand,half,slope,long}
})
export function rampAt(r:Ramp,x:number,n:number){
   const o=r.bough.near(x,n),far=Math.hypot(x-r.stand.x,n-r.stand.n)-r.stand.r
   return o.d>r.half||far<-.1||far>r.long||o.s>r.bough.near(r.stand.x,r.stand.n).s?-Infinity:r.stand.y-r.slope*Math.max(0,far)
}
for(const r of ramps)lay({id:'ramp-'+r.stand.id,x0:r.stand.x-r.stand.r-r.long-.4,x1:r.stand.x+r.stand.r+r.long+.4,n0:r.stand.n-r.stand.r-r.long-.4,n1:r.stand.n+r.stand.r+r.long+.4,low:r.stand.y-r.slope*r.long,high:r.stand.y,height:(x,n)=>rampAt(r,x,n)})
for(const o of stands)lay({id:o.id,x0:o.x-o.r,x1:o.x+o.r,n0:o.n-o.r,n1:o.n+o.r,low:o.y-Number(!!o.leans),high:o.y+Number(!!o.leans),height:(x,n)=>Math.hypot(x-o.x,n-o.n)<=o.r?levelOf(o,x,n):-Infinity})

// ------------------------------------------------------------------ the wind
// Pillars of petals. Whoever hangs on a parasol goes up with them.
export interface Pillar{id:string;x:number;n:number;foot:number;top:number;r:number;needs:string}
const well=(id:string,dx:number,dn:number,top:number):Pillar=>{const s=isleOf.get(id)!,x=s.x+dx,n=s.n+dn;return {id:id+'Well',x,n,foot:cap(s,x,n),top,r:2.7,needs:'parasol'}}
export const pillars:Pillar[]=[
   {id:'gulf',x:7.5,n:-27.6,foot:cap(heart,7.5,-27.6),top:112.2,r:3,needs:'parasol'},
   {id:'eastWell',x:29,n:-.5,foot:cap(heart,29,-.5),top:93.8,r:2.9,needs:'eastLight'},
   {id:'lookoutWell',x:standOf.get('hollyhock')!.x,n:standOf.get('hollyhock')!.n,foot:standOf.get('hollyhock')!.y,top:115.4,r:2.5,needs:'parasol'},
   // Wherever one can glide to, there is a way back to the tree.
   well('first',-2.9,-1.9,102),well('lamp',5,3.6,84),well('mill',1.6,-8.6,86),well('west1',1.5,-4.2,90),well('west2',-1,-4.4,96),well('east1',-4.4,-2.6,84),well('east2',-4,-4,92),
   // Once the light burns on top of the world, the one below the terraces
   // blows as high as they hang.
   {...well('east2',-4,-4,132),id:'skyWell',needs:'light4'},
   // And one beside the dancing floor, as high as the king's own roof.
   {...well('court',-11.1,-1.2,174.5),r:1.9,needs:'king'}
]
// The wind road, out of the window and round the shoulder of the crown.
const w=standOf.get('window')!,k=standOf.get('dock')!
export const windRoad=new CatmullRomCurve3(([[w.x+1.6,w.n-1.4,w.y+1.5],[39.6,-36.6,w.y+1.7],[48.5,-42.6,108],[60,-43.6,105.4],[69.6,-36.4,102.8],[73.6,-24.4,100.6],[70.2,-13,99],[61.4,-8.2,98.2],[54,-8,97.8],[k.x+1,k.n,k.y+2]] as const).map(([x,n,y])=>new V(x,y,-n)),false,'centripetal')
windRoad.arcLengthDivisions=400
export const windLength=windRoad.getLength()
const samples=Array.from({length:161},(_,i)=>windRoad.getPointAt(i/160)),flow=Array.from({length:161},(_,i)=>windRoad.getTangentAt(i/160))
export const windReach=3.3
// How far off the wind road a point is, and which way it blows there.
export function gust(p:V,out:V){
   let best=Infinity,j=0
   for(let i=0;i<=160;i+=4){const d=samples[i].distanceToSquared(p);if(d<best){best=d;j=i}}
   for(let i=Math.max(0,j-4);i<=Math.min(160,j+4);i++){const d=samples[i].distanceToSquared(p);if(d<best){best=d;j=i}}
   out.copy(flow[j])
   return {d:Math.sqrt(best),f:j/160,at:samples[j]}
}

// ------------------------------------------------------------------ the bees
export const bees:[x:number,n:number,y:number][]=[[24.6,-3.2,91.5],[22.6,2.2,93.1],[20.9,7.3,94.6]]

// The eye sits over the door, and looks up to the lookout.
export const eye=(()=>{const l=standOf.get('lookout')!,d=new V(l.x-knot.x,l.y+.9-knot.y,-(l.n-knot.n)).normalize();return {way:d,at:new V(knot.x+d.x*knot.r*.99,knot.y+d.y*knot.h*.99,-knot.n+d.z*knot.r*.99)}})()

// ------------------------------------------------- the stair through the roof
// It leaves the knot at the side, winds round once to the left over the tip
// of the bough, and comes out over the place where it began.
const turnR=7.4,off:[number,number]=[u[1],-u[0]],s0=[knot.x+off[0]*2.7,knot.n+off[1]*2.7] as const
export const stair={x:s0[0]+u[0]*turnR,n:s0[1]+u[1]*turnR,r:turnR,from:knot.floor,to:121.4,half:1.45,high:3.3,sweep:TAU*.985,start:Math.atan2(-u[1],-u[0])}
export const stairLength=stair.sweep*stair.r
export const stepAt=(f:number,side=0,up=0)=>{
   const a=stair.start+f*stair.sweep,r=stair.r+side
   return new V(stair.x+Math.cos(a)*r,mix(stair.from,stair.to,smoothRise(f))+up,-(stair.n+Math.sin(a)*r))
}
// Level for a step or two at either end.
export const smoothRise=(f:number)=>clamp((f-.056)/.92)
// Where on the stair a point is, as a share of the way. The first and the
// last steps lie over one another, so the height has a say.
export function onStair(x:number,n:number,y:number){
   const r=Math.hypot(x-stair.x,n-stair.n),a=Math.atan2(n-stair.n,x-stair.x)
   let f=(((a-stair.start)%TAU+TAU)%TAU)/stair.sweep
   if(f>1&&y<110)f-=TAU/stair.sweep
   return {f,side:r-stair.r}
}
coat(()=>Array.from({length:23},(_,i)=>{const p=stepAt(.045+.90*i/22,0,1.35);return [p.x,-p.z,p.y,3.7,3.9]}))
const last=stepAt(1)
export const nest={x:last.x+off[0]*3,n:-last.z+off[1]*3,y:stair.to,r:3.5}
stands.push({id:'nest',...nest});standOf.set('nest',stands[stands.length-1])
lay({id:'nest',x0:nest.x-nest.r,x1:nest.x+nest.r,n0:nest.n-nest.r,n1:nest.n+nest.r,low:nest.y,high:nest.y,height:(x,n)=>Math.hypot(x-nest.x,n-nest.n)<=nest.r?nest.y:-Infinity})
const lower=mix(stair.from,stair.to,.5)
for(const top of [false,true])lay({id:top?'stairHigh':'stairLow',x0:stair.x-stair.r-2,x1:stair.x+stair.r+2,n0:stair.n-stair.r-2,n1:stair.n+stair.r+2,low:top?lower-1.5:stair.from,high:top?stair.to:lower+1.5,height(x,n){
   const {f,side}=onStair(x,n,top?120:100)
   if(Math.abs(side)>stair.half||f<0||f>1||(f>.5)!==top)return -Infinity
   return mix(stair.from,stair.to,smoothRise(f))
}})
// The floor in the knot, and a sill that brings one up from the bark.
lay({id:'knot',x0:knot.x-6.6,x1:knot.x+6.6,n0:knot.n-6.6,n1:knot.n+6.6,low:96.6,high:knot.floor,height(x,n){
   const {along,side}=knotSpot(x,n)
   if(Math.hypot(along,side)<knot.room+.1)return knot.floor
   if(Math.abs(along)<stair.half&&side>0&&side<4)return knot.floor
   if(Math.abs(side)>knot.door.half+.15||along<-6.2||along>0)return -Infinity
   const o=northEast.near(x,n)
   return mix(northEast.top(o,0),knot.floor,smooth(-6.2,-4.4,along))
}})

// ------------------------------------------------------------ odds and ends
// Paper wheels that call the wind, in the order one comes past them.
export const wheels:{id:string;at:V}[]=[{id:'wheel1',at:new V(25.6,109.4,19.2)},{id:'wheel2',at:new V(21.4,103.6,29.4)},{id:'wheel3',at:new V(39.4,112.4,33.2)}]
// Lantern poles at the edge of the path, and rails where a platform looks out
// over nothing. Both are as solid as they look.
export interface Pole{foot:V;top:V;arm:V;lamp:V;size:number}
const poleAt=(b:Bough,x:number,n:number,side:number,tall=2.1):Pole=>{
   const o=b.near(x,n),w=Math.min(o.r*.97,halfAt(b,o.s)+.17),foot=b.on(o.s,side*w),dx=-o.way[1]*side,dz=o.way[0]*-side,top=new V(foot.x-dx*.12,b.top(o,0)+tall,foot.z-dz*.12)
   // The lamp hangs out over the edge: over the path it would hang before the lens.
   const arm=top.clone().add(new V(dx*-.56,.10,dz*-.56))
   return {foot,top,arm,lamp:arm.clone().add(new V(0,-.42,0)),size:.42}
}
export const poles:Pole[]=[
   poleAt(south,.7,-18.6,1),poleAt(south,-.8,-23.9,-1),poleAt(south,-2.5,-28.8,1),poleAt(south,-4.7,-34,-1),
   poleAt(southEast,20,-19.5,-1),poleAt(southEast,27.6,-26.1,1),
   poleAt(east,42,-8.6,1),poleAt(east,34.2,-8.9,-1),poleAt(east,27.8,-7.9,-1),
   poleAt(northEast,19.4,13.1,-1),poleAt(northEast,26.8,18.6,-1),poleAt(southWest,-17.4,-15.8,1)
]
// Where the rail of a platform begins and ends, by bearing: 0 is east and 90
// is north.
export const rails:{stand:string;from:number;to:number}[]=[
   {stand:'perch',from:152,to:302},{stand:'window',from:186,to:272},{stand:'window',from:12,to:88},{stand:'dock',from:226,to:314},{stand:'dock',from:46,to:134},{stand:'lookout',from:222,to:342}
]
export const railAt=(o:Stand,deg:number,h=0)=>{const a=deg*Math.PI/180,q=o.r-.13;return new V(o.x+Math.cos(a)*q,o.y+h,-(o.n+Math.sin(a)*q))}
// The rim of the nest stands open where the stair comes up.
export const nestGate=Math.atan2(-off[1],-off[0]),nestGap=.46
// The branch the dinner bell hangs from.
export const bellArm:[x:number,n:number,y:number,r:number][]=[[13.6,1.6,101.4,.62],[15.2,.9,99.7,.42],[16.9,-.3,98,.27],[18.1,-1.5,97.1,.16],[18.7,-2,96.5,.09],[18.9,-2.4,96.7,.03]]
// Down into the wind: what a pillar and the road look like to those who
// paint them.
export const windLines:{id:string;line:V[];r:number}[]=[
   ...pillars.map(o=>({id:o.id,r:o.r,line:Array.from({length:9},(_,i)=>{const f=i/8;return new V(o.x+.28*Math.sin(f*7+o.x),mix(o.foot+.2,o.top+2.6,f),-o.n+.28*Math.cos(f*6+o.n))})})),
   {id:'windRoad',r:windReach,line:Array.from({length:33},(_,i)=>windRoad.getPointAt(i/32))}
]
// The drum on the eastern bough, and what answers it on the orchard floor.
export const timekeeper=(()=>{const o=east.near(20.4,-6.4);return {at:east.on(o.s,1.35),r:.55}})()
export const barrow={x:22.6,n:21.4,y:cap(heart,22.6,21.4),r:2.05,face:[17.2,16.6] as [number,number]}
export const underKnot=(x:number,n:number,y:number)=>{const {along,side}=knotSpot(x,n);return Math.hypot(along,side)<knot.r&&y>95&&y<knot.y+knot.h}
// How far it is from the middle of the room to its wall, by height.
export const roomR=(y:number)=>knot.room*Math.sqrt(Math.max(0,1-Math.max(0,(y-knot.floor-1.7)/2.75)**2))
// In the knot behind its door, on the stair, or up on the nest. Not on the
// back of the knot, and not on the roof of the stair.
export function beyond(x:number,n:number,y:number){
   if(y>119.6)return true
   const {along,side}=knotSpot(x,n)
   if(y>96.6&&Math.hypot(along,side)<(y<knot.floor+1.7?knot.room+.3:roomR(y)+.15)&&along>gateAt+.3)return true
   const s=onStair(x,n,y),over=y-mix(stair.from,stair.to,smoothRise(s.f))
   return s.f>0&&s.f<1&&Math.abs(s.side)<stair.half+.35&&over>-1.2&&over<stair.high
}
// In the crown at all: on a bough, on the wind between them, or on top.
export const inCanopy=(x:number,n:number,y:number)=>y>86&&Math.hypot(x,n)<82
// Ground one can be set down on after a fall.
export function steady(x:number,n:number,y:number,margin=.5){
   for(const o of stands)if(Math.hypot(x-o.x,n-o.n)<o.r-margin&&Math.abs(y-levelOf(o,x,n))<.2)return true
   for(const [i,b] of boughs.entries()){
      const [x0,x1,n0,n1]=b.box
      if(x<x0||x>x1||n<n0||n>n1)continue
      const o=b.near(x,n)
      if(o.s>walk[i].from+.5&&o.s<walk[i].to-.5&&o.d<Math.max(.35,halfAt(b,o.s)*.66)&&Math.abs(y-b.top(o))<.34)return true
   }
   if(Math.abs(y-plank(x,n))<.25)return true
   const {along,side}=knotSpot(x,n)
   if(Math.hypot(along,side)<knot.room-.3&&Math.abs(y-knot.floor)<.2)return true
   const s=onStair(x,n,y)
   return s.f>.03&&s.f<.99&&Math.abs(s.side)<stair.half-.3&&Math.abs(y-mix(stair.from,stair.to,smoothRise(s.f)))<.3
}
// Side branches that would grow across a way, a pillar of wind or the open
// air of a room. The wind has kept those free for a hundred years.
const across=(l:Limb)=>{
   const c=spine(l),p=new V(),t=l.length
   for(let i=2;i<=26;i++){
      const f=i/26;c.getPoint(f,p)
      const j=Math.min(t-2,Math.floor(f*(t-1))),q=mix(l[j][3],l[j+1][3],f*(t-1)-j),x=p.x,y=p.y,n=-p.z
      const s=onStair(x,n,y),step=mix(stair.from,stair.to,smoothRise(s.f))
      if(s.f>0&&s.f<1&&Math.abs(s.side)<stair.half+q+.35&&y>step-.3-q&&y<step+2.7+q)return true
      if(Math.hypot(x-knot.x,n-knot.n)<knot.r+q&&y>knot.floor-1&&y<knot.y+knot.h)return true
      if(pillars.some(o=>Math.hypot(x-o.x,n-o.n)<o.r*.9+q&&y>o.foot&&y<o.top+1.5))return true
      if(p.x>30&&gust(p,way0).d<3+q)return true
      if(stands.some(o=>Math.hypot(x-o.x,n-o.n)<o.r+q+.2&&y>o.y-.2-q&&y<o.y+2.7+q))return true
      // One may have to step round where it leaves the bark, no more.
      for(const b of [south,southEast,east,northEast,southWest]){
         const o=b.near(x,n)
         if(o.s>5&&o.s<b.length-2&&o.d<o.r*.42+q*.8&&y+q*.8>b.top(o,Math.min(o.d,o.r*.95))+.14&&y-q<b.top(o,0)+2.5)return true
      }
      if(f>.3&&airy(x,n,y)<-1.3)return true
   }
   return false
}
const way0=new V()
export const branches=(()=>{
   const first=forks.slice(0,limbs.length*4),lost=new Set<number>()
   forks.forEach((l,i)=>{const parent=i<first.length?-1:Math.floor((i-first.length)/2);if(lost.has(parent)||across(l))lost.add(i)})
   return forks.map((l,i)=>({l,big:i<first.length,i})).filter(o=>!lost.has(o.i))
})()
// The free space over the stair, and everything taken together that no
// blossom may fill. Below zero is open.
export function tunnel(x:number,n:number,y:number){
   const s=onStair(x,n,y),f=clamp(s.f),step=mix(stair.from,stair.to,smoothRise(f)),end=Math.max(0,-s.f,s.f-1)*stairLength
   return Math.max(Math.abs(s.side)-stair.half-.3,step-.45-y,y-step-3.45,end-.5)
}
const inBurl=(x:number,n:number,y:number)=>{const k=Math.hypot(Math.hypot(x-knot.x,n-knot.n)/knot.r,(y-knot.y)/knot.h);return (k-1)*knot.r}
export const free=(x:number,n:number,y:number)=>Math.min(airy(x,n,y),y>95&&y<127?tunnel(x,n,y):9,y>93&&y<108?inBurl(x,n,y):9)
