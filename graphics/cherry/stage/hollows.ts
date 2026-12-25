import {V,clamp,fbm,mix,noise,profile,smooth} from '../../src/math'
import {Course,sample} from '../../src/environment/course'
import {lay,vestibule} from './isles'

// The Root Hollows, under the turf the great tree stands on. Everything is
// told in bearings round the taproot, in degrees: 0 looks south to the way
// in, 90 east, 180 north, 270 west. The high road leads east over the roots
// and into the light. The low one leads west, down to the water.
const rad=Math.PI/180
export const polar=(deg:number,r:number):[number,number]=>[Math.sin(deg*rad)*r,-Math.cos(deg*rad)*r]
export const spot=(deg:number,r:number,y:number)=>{const [x,n]=polar(deg,r);return new V(x,y,-n)}
export const bearing=(x:number,n:number)=>(Math.atan2(x,-n)/rad+360)%360
// Signed degrees from one bearing to another, the short way round.
export const turn=(from:number,to:number)=>((to-from)%360+540)%360-180
type Arc=[deg:number,r:number,y:number]
const arc=(knots:Arc[],spacing=.4)=>new Course(knots.map(([a,r,y])=>[...polar(a,r),y] as [number,number,number]),spacing)

// ----------------------------------------------------------------- water
export const level=26.95
export const stump={deg:226,r:12,w:2.3,y:33.6}
// Behind the pink fall somebody has left something.
export const den={deg:256,r:18.1,w:1.75,y:27.85}
export const fall={deg:256,r:16.3,top:42.5,wide:1.6}
export const [sx,sn]=polar(stump.deg,stump.r)
const [dx,dn]=polar(den.deg,den.r)
// Metres into the water, measured along the ground. Negative is dry land.
export function depth(x:number,n:number){
   const r=Math.hypot(x,n),d=bearing(x,n),edge=1.1*noise(x*.35+3,n*.35)
   const wander=1.5*Math.sin(r*.52+.6)+.7*Math.sin(r*1.27)
   // A tongue of land reaches out towards the stump, for whoever jumps down.
   const spit=2.1*smooth(26,7,Math.abs(turn(231,d)))
   // Behind the stump it is deep right up to the wall. A strip of dry land
   // down there would hold him with nowhere to go.
   const bank=20-r+3*smooth(25,15,Math.abs(turn(221,d)))
   return Math.min(turn(168,d)*rad*r+wander,turn(d,284)*rad*r+wander*.6,r-4.9-spit,bank)*.8-edge
}

// ------------------------------------------------------------------ rock
// The outline of the room, from the foot of the wall over the crown to the
// collar where the ceiling closes round the taproot. This is the surface a
// shoulder meets. The blocks one sees stand just behind it.
export const section:[r:number,y:number][]=[[17.5,26],[18.1,28.6],[19,31],[20.1,33.6],[21,36],[21.2,38.4],[20.4,40.4],[17.8,41.7],[13.4,42.2],[9.6,41.8],[7.2,41.4],[4.7,40.9]]
export const crown=42.2
const rough=(a:number,y:number)=>1.15*fbm(Math.cos(a)*2.3+y*.13+4,Math.sin(a)*2.3-y*.09,3)
const tall=section.slice(0,7).map(([r,y])=>[y,r])
const niche=(deg:number,y:number)=>3*smooth(10.5,6,Math.abs(turn(den.deg,deg)))*smooth(32.4,30.4,y)
// How far the wall stands off at a height, for whoever walks along it.
export function wall(deg:number,y:number){return profile(tall,clamp(y,26,40.4))+rough(deg*rad,y)+niche(deg,y)}
const spline=(p:number,q:number,r:number,s:number,t:number)=>.5*(2*q+(r-p)*t+(2*p-5*q+4*r-s)*t*t+(3*q-p-3*r+s)*t*t*t)
export function shellAt(deg:number,f:number,out=new V(),pad=0){
   const k=clamp(f)*(section.length-1),i=Math.min(section.length-2,Math.floor(k)),t=k-i
   const a=section[Math.max(0,i-1)],b=section[i],c=section[i+1],d=section[Math.min(section.length-1,i+2)]
   const y=spline(a[1],b[1],c[1],d[1],t),r=spline(a[0],b[0],c[0],d[0],t)+rough(deg*rad,y)*smooth(1,.7,f)+niche(deg,y)*smooth(.6,.4,f)+pad*smooth(.75,.55,f)
   const [x,n]=polar(deg,r)
   return out.set(x,y+smooth(.52,.72,f)*smooth(1,.85,f)*(.5*fbm(x*.21,n*.21+7,3)+pad*.5),-n)
}
// Is this inside the room? The passage is not counted.
export const hollow=(x:number,n:number,y:number)=>y>23&&y<crown+.5&&Math.hypot(x,n)<wall(bearing(x,n),y)+.7

// The ground of the room. The pool is cut out of its north and west.
export function ground(x:number,n:number){
   const r=Math.hypot(x,n)
   let y=27.2+.95*smooth(8,17,r)+.34*fbm(x*.17+2,n*.17,3)*smooth(4,8,r)
   y=mix(y,24.7,smooth(.05,2.5,depth(x,n)))
   return mix(y,den.y+.06*fbm(x*.6,n*.6,2),smooth(den.w+1,den.w-.1,Math.hypot(x-dx,n-dn)))
}

// ---------------------------------------------------------------- ledges
export interface Ledge{id:string;a0:number;a1:number;r0:number;y:number}
export const ledges:Ledge[]=[
   {id:'balcony',a0:-15,a1:33,r0:15.3,y:37.12},
   {id:'dew',a0:80,a1:118,r0:15.2,y:34.6},
   {id:'far',a0:149,a1:187,r0:15.4,y:34.8}
]
export const ledgeOf=new Map(ledges.map(o=>[o.id,o]))
// Metres in from the open edge of a ledge. Negative is thin air.
export function within(o:Ledge,x:number,n:number){
   const r=Math.hypot(x,n),d=bearing(x,n),worn=.7*noise(d*.13+o.y,3.1)+.25*noise(d*.5,o.y)
   const a=Math.min(turn(o.a0,d),turn(d,o.a1))*rad*r,b=r-o.r0-worn
   // Corners are worn round.
   const m=Math.min(a,b)
   return a<1.6&&b<1.6?1.6-Math.hypot(1.6-a,1.6-b):Math.min(m,4)
}
export const ledge=(o:Ledge,x:number,n:number)=>{
   const e=within(o,x,n)
   return e<0||Math.hypot(x,n)>wall(bearing(x,n),o.y+.4)+.3?-Infinity:o.y+.05*fbm(x*.5,n*.5,2)*smooth(0,1,e)-.16*smooth(.5,0,e)
}

// ------------------------------------------------------- roots to walk on
export interface Limb{id:string;road:Course;half:number;thick:number;needs?:string}
// The road of the great glow-worm: over the beach, past the pink fall, and
// once round the stump up to its top.
const round=(deg:number,r:number,y:number):[number,number,number]=>[sx+Math.sin(deg*rad)*r,sn-Math.cos(deg*rad)*r,y]
export const crawl=new Course([[...polar(326,10.3),27.86],[...polar(317,10.9),27.84],[...polar(307,11.1),27.66],[...polar(298,10.9),27.4],[...polar(289,11),27],[...polar(279,12.2),26.5],[...polar(268,13.8),26.42],[...polar(256,14.4),26.42],[...polar(243,14.9),26.42],
   [...polar(230,15.4),26.42],[...polar(217,15.5),26.42],[...polar(205,14.2),26.42],[...polar(196.5,12.2),26.42],[...polar(193.5,10),26.42],round(88,4.7,26.42),round(62,3.9,26.55),round(32,3.4,27.2),round(-6,3.25,28.3),round(-46,3.2,29.5),round(-86,3.2,30.55),round(-126,3.2,31.5),round(-166,3.2,32.4),round(-206,3.1,33.15),round(-242,2.6,33.55),round(-272,1.75,33.62)],.3)
// Where it leaves the shore, and where it takes hold of the stump.
export const shore=crawl.near(...polar(288,11.1)).station
export const foot=crawl.near(...round(70,4.1,27).slice(0,2) as [number,number]).station
const climb=(from:number)=>new Course(Array.from({length:22},(_,i)=>{const p=crawl.at(mix(from,crawl.length-1.1,i/21));return [p.x,-p.z,p.y] as [number,number,number]}),.3)
export const limbs:Limb[]=[
   // Down from the balcony along the western wall.
   {id:'ramp',half:1.2,thick:.8,road:arc([[-9,18.4,37.1],[-17,18.8,36.7],[-28,19,35.3],[-40,18.6,33.3],[-51,17.8,31.3],[-60,16.7,29.7],[-67,15.4,28.6],[-73,13.9,27.95]])},
   // Out to the taproot, and back to the eastern ledge.
   {id:'spoke1',half:.86,thick:.66,road:arc([[27,17.4,37.1],[29,14.6,36.95],[33,11.2,36.45],[38,8.4,36],[43,6.4,35.8],[50,5,35.74]])},
   {id:'spoke2',half:.86,thick:.66,road:arc([[118,5,36.12],[122,6.5,36.15],[118.5,8.3,36],[109,11.6,35.5],[101,14.6,34.9],[98,17,34.62]])},
   {id:'spiral',half:.86,thick:.6,road:climb(foot)},
   // A fern that unrolls over the gap when light falls on it.
   {id:'fern',half:1,thick:.12,needs:'fern',road:(()=>{
      const a=spot(115,17.5,34.62),b=spot(152,17.4,34.82)
      return new Course(Array.from({length:13},(_,i)=>{const f=i/12;return [mix(a.x,b.x,f),-mix(a.z,b.z,f),mix(a.y,b.y,f)+.62*Math.sin(Math.PI*f)] as [number,number,number]}),.4)
   })()}
]
export const limbOf=new Map(limbs.map(o=>[o.id,o]))
// The groove one can surf down, round the taproot and off its end.
export const slide=arc([[168,17.4,34.86],[166.6,15.4,34.62],[159,13.3,34.15],[145,11.9,33.5],[124,11.2,32.75],[100,11.1,32.05],[75,11.3,31.4],[50,11.4,30.85],[28,11.3,30.45],[9,11.2,30.42]],.35)
export const gutter=.62

// The taproot. Its trunk hangs from the ceiling and lets go of its strands
// halfway down, like a tent, and the great flower sleeps inside.
export const taproot=(y:number)=>profile([[31,3.2],[33.6,3.7],[36,3.95],[38.4,4.2],[40.2,5.05],[42.6,8.2]],y)
export const strands=[34,80,124,164,206,258,318]
export const flower={x:0,n:0,y:27.2}
// Bracket fungus round its waist, from one root to the other.
export const brackets:[deg:number,r:number,y:number,w:number][]=[[62,6,36,1.25],[83.5,6.05,36.5,1.25],[105,6.05,36.4,1.25]]

export function stumpTop(x:number,n:number){const q=Math.hypot(x-sx,n-sn);return q>stump.w?-Infinity:stump.y+.04*fbm(x,n,2)-.16*smooth(stump.w-.45,stump.w,q)}

// -------------------------------------------------------- the light puzzle
// Two dewdrops as big as Vooo. Each sends what falls into it one of three
// ways, and a knock turns it on to the next. Light goes from eye to eye.
export interface Lens{id:string;at:V;foot:number;aims:{to:V;id:string}[];from?:string}
export const fernEye=spot(114.6,18.3,35.5)
export const buds={sealLight:spot(158.5,19.7,36.1),sealGlow:new V(sx,stump.y+.86,-sn)}
export const lenses:Lens[]=[
   {id:'lens1',at:spot(97.5,18,36.12),foot:34.6,aims:[{id:'root',to:spot(92,3.9,37.3)},{id:'fern',to:fernEye},{id:'lens2',to:spot(181,18.4,36.32)}]},
   {id:'lens2',at:spot(181,18.4,36.32),foot:34.8,from:'lens1',aims:[{id:'caps',to:spot(171.5,21,37.6)},{id:'fall',to:spot(256,15.6,33.6)},{id:'sealLight',to:buds.sealLight}]}
]
// Wells of light through the turf: where they land, how wide, and which way
// they came. The first one feeds the first dewdrop.
export const shafts:{foot:V;top:V;wide:number}[]=[
   {foot:lenses[0].at.clone(),top:spot(84,15.4,43),wide:1.15},
   {foot:spot(338,12.6,27.8),top:spot(352,9.8,43),wide:1.9},
   {foot:spot(238,8,27),top:spot(248,11.4,43),wide:1.5}
]
// Glowing fruit over the road of the glow-worm. It goes where they shine.
export const pods:{s:number;at:V}[]=(()=>{
   // Each hangs a little before the spot where it is eaten, and every seat
   // on the back of the worm has a clear shot at the next one.
   const hang=(s:number,up:number,early=0)=>{const at=crawl.at(s-early);at.y+=up;return {s,at}}
   // The last one is over the stump. It is a long climb to it.
   const start=crawl.at(foot+.6),dx=start.x-sx,dz=start.z+sn,l=Math.hypot(dx,dz)
   return [hang(7.4,3),hang(shore+6.4,3.4),hang(shore+14.4,3,2.4),hang(shore+22,3.4,2.4),hang(foot+.6,3.4,1.6),{s:crawl.length,at:new V(sx+dx/l*2.3,stump.y+3.2,-sn+dz/l*2.3)}]
})()

// ------------------------------------------------------------ for the feet
const at=sample()
// A root is round. Its back falls away to either side.
export const camber=(o:{half:number;thick:number},d:number)=>o.thick*(1-Math.sqrt(1-Math.min(1,d/(o.half*1.27))**2))
export function strip(o:Limb,x:number,n:number){
   o.road.near(x,n,at)
   if(at.distance>o.half||(at.station<=0||at.station>=o.road.length)&&at.distance>.02)return -Infinity
   return at.y-camber(o,at.distance)
}
lay({id:'basin',x0:-21,x1:21,n0:-21,n1:21,low:24.4,high:29.2,height:(x,n)=>Math.hypot(x,n)>wall(bearing(x,n),28)+.2?-Infinity:ground(x,n)})
for(const o of ledges){
   const xs:number[]=[],ns:number[]=[]
   for(let d=o.a0;d<=o.a1;d+=2)for(const r of [o.r0,23]){const [x,n]=polar(d,r);xs.push(x);ns.push(n)}
   lay({id:o.id,x0:Math.min(...xs)-.5,x1:Math.max(...xs)+.5,n0:Math.min(...ns)-.5,n1:Math.max(...ns)+.5,low:o.y-.3,high:o.y+.1,height:(x,n)=>ledge(o,x,n)})
}
for(const o of limbs){
   const line=Array.from({length:40},(_,i)=>o.road.at(o.road.length*i/39)),xs=line.map(p=>p.x),ns=line.map(p=>-p.z),ys=line.map(p=>p.y)
   lay({id:o.id,x0:Math.min(...xs)-o.half,x1:Math.max(...xs)+o.half,n0:Math.min(...ns)-o.half,n1:Math.max(...ns)+o.half,low:Math.min(...ys)-.3,high:Math.max(...ys)+.02,needs:o.needs,height:(x,n)=>strip(o,x,n)})
}
lay({id:'stump',x0:sx-stump.w,x1:sx+stump.w,n0:sn-stump.w,n1:sn+stump.w,low:stump.y-.2,high:stump.y+.05,height:stumpTop})

// Ground one can be set down on after a splash: dry, and not at a brink.
export function sound(x:number,n:number,y:number,margin=.7){
   if(!hollow(x,n,y+.5))return false
   for(const o of ledges)if(Math.abs(y-o.y)<.3&&within(o,x,n)>margin)return true
   if(Math.abs(y-stump.y)<.2&&Math.hypot(x-sx,n-sn)<stump.w-margin)return true
   if(Math.abs(y-den.y)<.3&&Math.hypot(x-dx,n-dn)<den.w-.4)return true
   const r=Math.hypot(x,n)
   return Math.abs(y-ground(x,n))<.25&&depth(x,n)<-margin&&r>3.4&&r<wall(bearing(x,n),28)-.5
}
// Somewhere under the roof of the hollows or in the passage that leads there.
export const roofed=(x:number,n:number,y:number)=>hollow(x,n,y)||Math.abs(x-vestibule.x)<vestibule.wide+.6&&n>vestibule.from+.4&&n<vestibule.to+1&&y<vestibule.y+vestibule.high&&y>vestibule.y-1.4
