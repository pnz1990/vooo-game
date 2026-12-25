import {V,clamp,fbm,mix,noise,rng,smooth} from '../../src/math'
import {Course,sample} from '../../src/environment/course'
import {axisAt,boleAt} from './bole'
import {easy,lay} from './isles'
import {polar,turn} from './hollows'

// The Hollow Trunk. Bearings are those of the hall below: 0 looks south, 90
// east, 180 north, 270 west. They are taken round the axis of the bole,
// which sways a little on its way up. Inside one climbs with the sun, and
// outside the way leads back against it.
const rad=Math.PI/180
export const floorY=46.6
// The vault closes over the shaft and leaves a round mouth for the Crown Door.
export const crown={y:86.2,r:4.3,from:79.9}
export const about=(deg:number,r:number,y:number):[number,number]=>{const [x,n]=axisAt(y),p=polar(deg,r);return [x+p[0],n+p[1]]}
export const seat=(deg:number,r:number,y:number)=>{const [x,n]=about(deg,r,y);return new V(x,y,-n)}
export const reachOf=(x:number,n:number,y:number)=>{const [a,b]=axisAt(y);return Math.hypot(x-a,n-b)}
export const wayOf=(x:number,n:number,y:number)=>{const [a,b]=axisAt(y);return (Math.atan2(x-a,b-n)/rad+360)%360}
export {turn}

// ------------------------------------------------------------------- walls
// How far out the bark is, and how far out the hollow reaches behind it.
export const bark=(deg:number,y:number)=>boleAt((deg-90)*rad,y)
export const thick=(y:number)=>mix(2.5,1.35,smooth(47,57,y))
export function core(deg:number,y:number){
   // At the foot every buttress has a bay behind it. They are not as deep
   // inside as the roots are wide.
   const raw=bark(deg,y)-thick(y),even=mix(9.1,raw,mix(.62,1,smooth(47,58,y)))
   if(y<=crown.from)return even
   const t=clamp((y-crown.from)/(crown.y-crown.from))
   return mix(crown.r,even,Math.sqrt(1-t*t))
}
// Is this in the hollow? The ways through the bark are not counted.
export const hollow=(x:number,n:number,y:number,pad=.7)=>y>floorY-2.2&&y<crown.y+.4&&reachOf(x,n,y)<core(wayOf(x,n,y),y)+pad

// -------------------------------------------------------- ways through it
export interface Gap{id:string;deg:number;y:number;half:number;tall:number;round?:boolean}
// The heights are those of the middle. The door stands at the top of its
// stair, and both windows lie behind the eaves one sees from the lookout.
export const gaps:Gap[]=[
   {id:'rootDoor',deg:312,y:48.35,half:1.15,tall:1.7},
   {id:'paneNorth',deg:188,y:63.5,half:.62,tall:.62,round:true},
   {id:'windowWest',deg:323.5,y:71.75,half:1.3,tall:1.82},
   {id:'windowEast',deg:38.5,y:72.95,half:1.3,tall:1.82}
]
export const gapOf=new Map(gaps.map(o=>[o.id,o]))
export const sill=(o:Gap)=>o.y-o.tall
// Below one inside the opening, one at its edge. Flat at the foot, an arch
// at the top.
export function through(o:Gap,deg:number,y:number,pad=0){
   const u=Math.abs(turn(o.deg,deg))*rad*(o.id==='rootDoor'?13.4:8.1)/(o.half+pad),v=(y-o.y)/(o.tall+pad)
   return o.round||v>0?Math.hypot(u,v):Math.max(u,-v)
}
export const cut=(deg:number,y:number,pad=0)=>gaps.some(o=>Math.abs(y-o.y)<o.tall+pad+1&&through(o,deg,y,pad)<1)
// A frame of reference in the opening: how far out, how far to the right of
// somebody who looks out.
export const inGap=(o:Gap,side:number,out:number,y:number)=>{
   const [x,n]=about(o.deg,out,o.y),a=o.deg*rad
   return new V(x-Math.cos(a)*side,y,-(n-Math.sin(a)*side))
}
export const gapSpot=(o:Gap,x:number,n:number)=>{
   const [a,b]=axisAt(o.y),d=o.deg*rad,dx=x-a,dn=n-b
   return {out:dx*Math.sin(d)-dn*Math.cos(d),side:-dx*Math.cos(d)-dn*Math.sin(d)}
}

// ------------------------------------------------------------------ inside
// The breath of the great flower comes up in the middle and stands in the
// shaft like a column. Every opening that lets in fresh air raises it.
export const draught={r:1.95,tops:[50.1,55.6,62.7,71.9,80.7]}
export const vent={r:1.75}
export interface Shelf{id:string;a0:number;a1:number;r0:number;y:number;boards?:boolean}
export const shelves:Shelf[]=[
   {id:'first',a0:46,a1:94,r0:4.5,y:54.7},
   {id:'niche',a0:122,a1:152,r0:7.05,y:50.6},
   {id:'walk',a0:160,a1:216,r0:4.7,y:61.3,boards:true},
   {id:'perch',a0:279,a1:303,r0:4.75,y:64.9},
   {id:'sillWest',a0:305,a1:351,r0:4.5,y:69.95},
   {id:'sillEast',a0:15,a1:61,r0:4.5,y:71.15},
   {id:'loft',a0:92,a1:262,r0:4.7,y:79.4}
]
export const shelfOf=new Map(shelves.map(o=>[o.id,o]))
// Metres in from the open edge. Negative is thin air.
export function within(o:Shelf,x:number,n:number){
   const r=reachOf(x,n,o.y),d=wayOf(x,n,o.y),worn=o.boards?0:.5*noise(d*.13+o.y,3.1)+.2*noise(d*.5,o.y)
   const a=Math.min(turn(o.a0,d),turn(d,o.a1))*rad*r,b=r-o.r0-worn
   if(o.boards)return Math.min(a,b)
   return a<1.3&&b<1.3?1.3-Math.hypot(1.3-a,1.3-b):Math.min(a,b,4)
}
const wide=(o:Shelf)=>((o.a1-o.a0)%360+360)%360
export function shelf(o:Shelf,x:number,n:number){
   const e=within(o,x,n)
   if(e<0||wide(o)<180&&Math.abs(turn((o.a0+o.a1)/2,wayOf(x,n,o.y)))>wide(o)/2||reachOf(x,n,o.y)>core(wayOf(x,n,o.y),o.y+.4)+.35)return -Infinity
   return o.boards?o.y:o.y+.05*fbm(x*.6,n*.6,2)*smooth(0,1,e)-.12*smooth(.4,0,e)
}
// Bracket fungus, and planks of old bark that do not hold for long.
export const brackets:[deg:number,r:number,y:number,w:number][]=[[110.5,5.85,56.5,1.15],[130.5,5.8,58.4,1.15],[149.5,5.8,60.1,1.1]]
export const brittle:[deg:number,r:number,y:number,w:number][]=[[227.5,5.8,62.2,.86],[247,5.75,63.1,.86],[266.5,5.75,64,.86]]
// Two leaves on one vine. Honey falls into the far one, and the near one
// goes up with whoever stands on it.
export const scales={far:{deg:205,r:3.4},near:{deg:291,r:3.4},w:1.12,y:64.95,throw:5.15,beam:77.4,honey:68.9}
// The ground of the hollow rises a little to the walls. In the middle a ring
// of roots stands round the vent.
export function ground(x:number,n:number){
   const r=reachOf(x,n,floorY)
   return floorY+.16*fbm(x*.21+3,n*.21,3)*smooth(3,6,r)+.42*smooth(7,11.5,r)-.35*smooth(vent.r+.5,vent.r-.4,r)
}
// The great roots part round the vent. Where each runs, how high its middle
// lies over the ground, and how thick it is.
export const toes=(()=>{
   const r=rng(4177)
   return Array.from({length:11},(_,i)=>{
      const d=i*360/11+r(-6,6),bend=r(-16,16),long=r(3.6,5.6),w=r(.24,.4)
      return ([[-.18,-1.6],[-.06,-.5],[.04,.02],[.16,.22],[.34,.14],[.6,.02],[1,-.3]] as const).map(([f,y])=>{
         const [x,n]=about(d+bend*f*f,vent.r+f*long,floorY)
         return {x,n,y:y*(w/.32)+.03,w:w*(f<.2?1:mix(1,.35,(f-.2)/.8))}
      })
   })
})()
// One walks up over them as over a doorstep, not through them. How high they
// are is asked at every step, so it is worked out once, on a fine grid.
const swell=(()=>{
   const step=.09,line=toes.flat(),x0=Math.min(...line.map(p=>p.x))-.8,n0=Math.min(...line.map(p=>p.n))-.8
   const wide=Math.ceil((Math.max(...line.map(p=>p.x))+.8-x0)/step)+1,deep=Math.ceil((Math.max(...line.map(p=>p.n))+.8-n0)/step)+1,up=new Float32Array(wide*deep)
   for(const toe of toes)for(let i=2;i<toe.length-1;i++){
      const a=toe[i],b=toe[i+1],ex=b.x-a.x,en=b.n-a.n,most=Math.max(a.w,b.w)*1.5
      const [i0,i1]=[Math.min(a.x,b.x)-most,Math.max(a.x,b.x)+most].map(v=>Math.round((v-x0)/step)),[k0,k1]=[Math.min(a.n,b.n)-most,Math.max(a.n,b.n)+most].map(v=>Math.round((v-n0)/step))
      for(let k=k0;k<=k1;k++)for(let j=i0;j<=i1;j++){
         const x=x0+j*step,n=n0+k*step,f=clamp(((x-a.x)*ex+(n-a.n)*en)/(ex*ex+en*en)),w=mix(a.w,b.w,f),d=Math.hypot(x-a.x-ex*f,n-a.n-en*f)/w
         if(d<1.5)up[k*wide+j]=Math.max(up[k*wide+j],(mix(a.y,b.y,f)+w*.8)*smooth(1.5,.35,d))
      }
   }
   return {step,x0,n0,wide,deep,up}
})()
export function footing(x:number,n:number){
   const y=ground(x,n),{step,x0,n0,wide,deep,up}=swell,u=(x-x0)/step,v=(n-n0)/step
   if(!(u>=0&&v>=0&&u<wide-1&&v<deep-1))return y
   const i=Math.floor(u),k=Math.floor(v),a=u-i,b=v-k,q=k*wide+i
   return y+(up[q]*(1-a)+up[q+1]*a)*(1-b)+(up[q+wide]*(1-a)+up[q+wide+1]*a)*b
}

// ----------------------------------------------------------------- outside
export interface Deck{id:string;gap:Gap;y:number;from:number;to:number;half:number}
export const balconies:Deck[]=[
   {id:'balconyWest',gap:gapOf.get('windowWest')!,y:69.95,from:7,to:11.7,half:2.65},
   {id:'balconyEast',gap:gapOf.get('windowEast')!,y:71.15,from:7,to:11.5,half:2.65}
]
export const balconyOf=new Map(balconies.map(o=>[o.id,o]))
// Handrails. Where the bark road leaves, there is a gap in them.
export const rails=balconies.map((o,i)=>{
   const s=i?-1:1,e=o.to-.12,q=o.half-.12,wall=bark(o.gap.deg,o.gap.y)+.2,line=[[-s*q,wall],[-s*q,e],[s*q,e],[s*q,e-1.05]].map(([a,b])=>{const p=inGap(o.gap,a,b,o.y);return [p.x,-p.z] as [number,number]})
   return {line,y:o.y}
})
// Boards that somebody has driven into the bark, side by side with nothing.
export interface Board{deg:number;y:number;long:number;half:number}
export const boards:Board[]=[{deg:300.5,y:70.7,long:1.85,half:.52},{deg:289.5,y:71.5,long:1.95,half:.52},{deg:278.5,y:72.2,long:1.85,half:.52}]
// Outside, where the bark is: bearing, height, half width, and how far the
// middle stands off.
export type Step=[deg:number,y:number,w:number,off:number]
export const fungus:Step=[263,72.7,1.85,1.35]
export const plates:Step[]=[[245.5,72.4,.88,.85],[232.5,72.9,.88,.85],[219.5,72.5,.88,.85],[84,72.3,.88,.85],[69.5,71.3,.88,.85]]
export const nest:Step=[201.5,71.7,2.05,1.45]
export const off=([deg,y,,o]:Step)=>seat(deg,bark(deg,y)+o,y)
// An old wisteria winds round the back of the tree, as thick as a man.
export const vine={half:.56,road:new Course(([[192,71.62],[184,71.4],[174,70.7],[163,70.1],[152,69.9],[141,70.2],[130,71],[119,71.9],[108,72.7],[97,73.1],[93,73.12]] as const).map(([d,y])=>{const p=seat(d,bark(d,y)+.92+.12*Math.sin(d*.21),y);return [p.x,-p.z,y] as [number,number,number]}),.35)}

// The stair at the foot. Its top step is level with the threshold. Feet do not
// climb a riser as high as a shin: each has a short ramp in front of it.
export const stair={from:15.1,to:19.9,half:1.15,top:46.72,steps:8}
const riser=.225
export const tread=(out:number)=>{
   const deep=(stair.to-stair.from)/stair.steps,f=Math.max(0,(out-stair.from)/deep),i=Math.floor(f)
   return stair.top-riser*(i-(i?Math.max(0,1-(f-i)*deep/easy):0))
}

// ------------------------------------------------------------ for the feet
const at=sample(),door=gapOf.get('rootDoor')!
lay({id:'heartwood',x0:-14,x1:14,n0:-14,n1:14,low:floorY-.6,high:floorY+1,height(x,n){
   // On under the folds of the wall, but not out through the door.
   const over=reachOf(x,n,floorY)-core(wayOf(x,n,floorY),floorY+.5)
   if(over>1.3)return -Infinity
   if(over>.3){const {out,side}=gapSpot(door,x,n);if(out>0&&Math.abs(side)<door.half+.3)return -Infinity}
   return footing(x,n)
}})
const span=(points:V[],pad:number)=>{const xs=points.map(p=>p.x),ns=points.map(p=>-p.z);return {x0:Math.min(...xs)-pad,x1:Math.max(...xs)+pad,n0:Math.min(...ns)-pad,n1:Math.max(...ns)+pad}}
// Through the door, over the threshold and down the steps.
lay({id:'doorstep',...span([inGap(door,-1.4,9.5,0),inGap(door,1.4,9.5,0),inGap(door,-1.4,20,0),inGap(door,1.4,20,0)],.2),low:stair.top-2.2,high:floorY+1,height(x,n){
   const {out,side}=gapSpot(door,x,n)
   if(Math.abs(side)>door.half+(out>stair.from?.1:-.02)||out<10||out>stair.to+easy)return -Infinity
   return out>stair.from?tread(out):mix(ground(x,n),stair.top,smooth(10.4,12.6,out))
}})
for(const o of shelves){
   const list:V[]=[]
   for(let d=0;d<=wide(o);d+=2)for(const r of [o.r0,9.4])list.push(seat(o.a0+d,r,o.y))
   lay({id:o.id,...span(list,.4),low:o.y-.2,high:o.y+.1,height:(x,n)=>shelf(o,x,n)})
}
for(const o of balconies){
   const list=[-1,1].flatMap(s=>[o.from,o.to].map(r=>inGap(o.gap,s*o.half,r,o.y)))
   lay({id:o.id,...span(list,.1),low:o.y,high:o.y,height(x,n){
      const {out,side}=gapSpot(o.gap,x,n)
      if(out<o.from||out>o.to)return -Infinity
      // Through the wall it is as wide as the window, and outside a deck.
      return Math.abs(side)<=(out<bark(o.gap.deg,o.gap.y)+.1?o.gap.half:o.half)?o.y:-Infinity
   }})
}
for(const [i,o] of boards.entries()){
   const r=bark(o.deg,o.y)-.3,a=o.deg*rad,[ax,an]=axisAt(o.y),list=[-1,1].flatMap(s=>[r,r+o.long+.3].map(q=>{const [x,n]=about(o.deg,q,o.y);return new V(x-Math.cos(a)*s*o.half,o.y,-(n-Math.sin(a)*s*o.half))}))
   lay({id:'board'+i,...span(list,.1),low:o.y,high:o.y,height(x,n){
      const dx=x-ax,dn=n-an,out=dx*Math.sin(a)-dn*Math.cos(a),side=-dx*Math.cos(a)-dn*Math.sin(a)
      return out>r&&out<r+o.long+.3&&Math.abs(side)<o.half?o.y:-Infinity
   }})
}
{
   const {road,half}=vine,line=Array.from({length:50},(_,i)=>road.at(road.length*i/49))
   lay({id:'vine',...span(line,half),low:69.4,high:73.2,height(x,n){
      road.near(x,n,at)
      if(at.distance>half||(at.station<=0||at.station>=road.length)&&at.distance>.02)return -Infinity
      return at.y-.5*(1-Math.sqrt(1-Math.min(1,at.distance/(half*1.3))**2))
   }})
}

// The deck in the fork, where the first boughs part.
export const aloft={x:.35,n:0,y:96,hole:2.2,w:3.7,d:6.1}
// Between the Crown Door and that deck the wind has worn a chimney.
export const gullet=(y:number)=>mix(crown.r+.35,aloft.hole+.5,smooth(crown.y,aloft.y-.6,y))
lay({id:'aloft',x0:aloft.x-aloft.w,x1:aloft.x+aloft.w,n0:aloft.n-aloft.d,n1:aloft.n+aloft.d,low:aloft.y,high:aloft.y,height:(x,n)=>
   Math.abs(x-aloft.x)<=aloft.w&&Math.abs(n-aloft.n)<=aloft.d&&Math.hypot(x-aloft.x,n-aloft.n)>aloft.hole?aloft.y:-Infinity})

// What has grown round that deck, and closes it. The one way out is to the
// south, between the ends of this line. The boughs lean in at the sides.
export const hedge=(([[2.7,-6.15],[3.55,-6.05],[3.66,-1.5],[3.36,-.4],[3.36,3.4],[3.66,4.5],[3.6,5.95],[0,5.98]] as const).flatMap(([x,n],i,all)=>i===all.length-1?[[x,n]]:[[x,n]]) as [number,number][])
   .flatMap((p,i,all)=>i<all.length-1?[p]:[p,...all.slice(0,-1).reverse().map(([x,n])=>[-x,n] as [number,number])]).map(([x,n])=>[aloft.x+x,aloft.n+n] as [number,number])
export const drum={x:aloft.x+2.5,n:aloft.n-4.1,r:.58}

// Ground one can be set down on after a fall: solid, and not at a brink.
export function sound(x:number,n:number,y:number,margin=.7){
   for(const o of shelves)if(Math.abs(y-o.y)<.3&&shelf(o,x,n)>0&&within(o,x,n)>margin)return true
   for(const o of balconies)if(Math.abs(y-o.y)<.2){const {out,side}=gapSpot(o.gap,x,n);if(out>o.from+.4&&out<o.to-margin&&Math.abs(side)<o.half-margin)return true}
   for(const o of [fungus,nest])if(Math.abs(y-o[1])<.25){const p=off(o);if(Math.hypot(x-p.x,n+p.z)<o[2]-margin*.8)return true}
   if(Math.abs(y-aloft.y)<.2&&Math.abs(x-aloft.x)<aloft.w-.4&&Math.abs(n-aloft.n)<aloft.d-.5&&Math.hypot(x-aloft.x,n-aloft.n)>aloft.hole+.5)return true
   const r=reachOf(x,n,floorY)
   return Math.abs(y-ground(x,n))<.3&&r>vent.r+1.2&&r<core(wayOf(x,n,floorY),floorY+.5)-.5
}
// In the trunk or in one of its openings, up to the bark.
export function roofed(x:number,n:number,y:number){
   if(y<floorY-2||y>crown.y+.4)return false
   if(hollow(x,n,y))return true
   return gaps.some(o=>{if(y<sill(o)-.6||y>o.y+o.tall+.4)return false;const {out,side}=gapSpot(o,x,n);return Math.abs(side)<o.half+.3&&out>5&&out<bark(o.deg,o.y)-.35})
}
// In the tree, on its bark from the balconies up, or in its crown.
export const aboard=(x:number,n:number,y:number)=>roofed(x,n,y)||y>65&&y<100&&reachOf(x,n,Math.min(y,90))<16
