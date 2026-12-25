import {CatmullRomCurve3} from 'three'
import {V,smooth} from '../../src/math'
import {Course,sample} from '../../src/environment/course'
import {cap,inset,isleOf,lay} from './isles'

// The King's Terraces. Five isles hang one above the other to the north-east
// of the crown, higher than the tree. The way up is a dance: stones that turn
// round each other in pairs, a great crane that sleeps with one eye at a time,
// three bells that want to be rung in the order of the waltz, and a stair that
// comes together out of the sky.
export const steps=isleOf.get('steps')!,roost=isleOf.get('roost')!,belfry=isleOf.get('belfry')!,forecourt=isleOf.get('forecourt')!,court=isleOf.get('court')!,cradle=isleOf.get('cradle')!
export const terraces=[steps,roost,belfry,cradle,forecourt,court]
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export const upon=(s:typeof steps,x:number,n:number,lift=0)=>at(x,n,cap(s,x,n)+lift)

// ---------------------------------------------------------------- the waltz
// One, two, three. A bar of it is what everything up here moves to.
export const beat=60/132,bar=3*beat
// Along the bar: off with the first beat, there with the second, and the third
// is for standing still.
export const step=(t:number)=>{const b=Math.floor(t/bar);return b+smooth(.04,.66,t/bar-b)}

// Stones that dance in pairs. They hold each other at arm's length, turn sixty
// degrees with every bar, and whoever stands on the low one is up on the high
// side three bars later. There the next pair is just passing.
export interface Pair{at:V;way:[east:number,north:number];turn:1|-1}
export const stone={r:1.24,arm:2.12,rise:3.04,deep:1.5}
const l=Math.hypot(roost.x-steps.x,roost.n-steps.n)
export const way:[number,number]=[(roost.x-steps.x)/l,(roost.n-steps.n)/l]
// Where the first terrace ends and the roost begins, along the straight line.
const shore=(s:typeof steps,sign:number)=>{let d=0;while(inset(s,s.x+way[0]*d*sign,s.n+way[1]*d*sign)>0)d+=.02;return d}
export const span={from:shore(steps,1),to:l-shore(roost,-1)}
const apart=7.86,lead=(span.to-span.from-2*apart)/2
export const pairs:Pair[]=[0,1,2].map(i=>{
   const d=span.from+lead+i*apart
   return {at:at(steps.x+way[0]*d,steps.n+way[1]*d,steps.y+1.56+i*3.1),way,turn:i%2?-1:1}
})
export function stoneAt(i:number,k:number,t:number,out:V){
   const {at:c,way:[e,n],turn}=pairs[i],a=(step(t)*Math.PI/3+k*Math.PI)*turn,c0=Math.cos(a),s0=Math.sin(a)
   return out.set(c.x+(e*c0-n*s0)*stone.arm,c.y+c0*stone.rise/2,c.z-(n*c0+e*s0)*stone.arm)
}

// ---------------------------------------------------------------- the crane
// She lies in the middle of the roost and looks towards whoever comes over the
// stones. Along: towards the tip of her beak. Side: to her right.
export const crane={x:roost.x+way[0]*2.6,n:roost.n+way[1]*2.6,face:[-way[0],-way[1]] as [number,number]}
export const craneY=cap(roost,crane.x,crane.n)
export const byCrane=(along:number,side:number,up=0)=>at(crane.x+crane.face[0]*along+crane.face[1]*side,crane.n+crane.face[1]*along-crane.face[0]*side,craneY+up)
// Her bed of straw has a rim as high as a knee, and one walks over it.
export const bed={long:2.72,wide:2.02}
lay({id:'straw',x0:crane.x-3.7,x1:crane.x+3.7,n0:crane.n-3.7,n1:crane.n+3.7,low:craneY-.4,high:craneY+.9,height(x,n){
   const dx=x-crane.x,dn=n-crane.n,q=Math.hypot((dx*crane.face[0]+dn*crane.face[1]+.12)/bed.long,(dx*crane.face[1]-dn*crane.face[0])/bed.wide)
   return q>1.3?-Infinity:cap(roost,x,n)+.06*smooth(1,.8,q)+.40*smooth(1.29,1.06,q)*smooth(.7,.93,q)
}})
// An eye on either side of her head: where it is, and which way it looks.
export const eyes=[-1,1].map(side=>({side,at:byCrane(6.15,side*.52,1.62),out:new V(crane.face[1]*side,0,crane.face[0]*side).normalize()}))
// Where one gets on, and where she lets him off.
// How high the middle of her body is when she lies on her folded legs, and
// where one sits on her, seen from there.
export const resting=.94,seat=new V(0,1.06,-.2)
export const mount=byCrane(.2,2.9),saddle=byCrane(seat.z,0,resting+seat.y)
export const alight=upon(belfry,83.4,14.2)
// Out over the stones, low above her own nest and the pink roof of the world,
// and down its edge like a fall. Between the two western isles, along the row
// of the first ones, and there it all is at once, with the whole tree over it.
// Low between the last two of them, and then up again in one long climb.
export const flight=new CatmullRomCurve3([saddle,byCrane(17,0,5.4),at(63,59,124.6),at(49,36,129),at(34,21,133.4),at(14.6,14,138.8),at(-7,17,140),at(-28,22.6,138),at(-47.6,25,129.6),
   at(-65,20.4,114.6),at(-75.4,9,98.6),at(-77.4,-6,85),at(-70.4,-22,74.6),at(-64.4,-40,65.8),at(-57.6,-59,59),at(-47,-77,53),at(-33,-93,48.2),at(-16,-105.6,45.2),at(3,-111,44),at(18,-109,43.8),at(30.6,-102,43.8),at(39,-91,45),at(43.2,-78,48.6),at(48.6,-65.4,56),at(60,-57.4,66.4),at(73,-53.6,76.4),
   at(86.4,-50.4,85.6),at(99.6,-44,95.2),at(109,-32,106.8),at(109.6,-16.6,118.4),at(101.6,-5,128.6),at(91.6,2.4,135.4),at(85.6,10.6,137.6),at(alight.x,-alight.z,alight.y+3)],false,'centripetal')
flight.arcLengthDivisions=900
export const flightLength=flight.getLength()
// And then home by herself: straight up over the bell house and what hangs
// about it, round the back of the roost, and down between her trees to where
// she lay.
export const homeward=new CatmullRomCurve3([at(alight.x,-alight.z,alight.y+2.4),at(82.9,15.7,141.4),at(80.8,22,147.6),at(79,44,150),at(89,62,146),at(102,72,138),at(105,83,131),at(97.6,88.6,125),at(90.4,94,121),saddle],false,'centripetal')

// ---------------------------------------------------------------- the bells
// High, middle, low: the first three notes of the Blossom Waltz. The chime in
// the bell house plays them, and shows by its pipes which is which. Each hangs
// under a stone of its own.
export interface Chimed{id:string;at:V;from:V;size:number;tone:number}
export const bells:Chimed[]=[
   {id:'bellHigh',at:at(90.4,20.6,138.1),from:at(90.4,20.6,139.7),size:.74,tone:74},
   {id:'bellMiddle',at:at(86.4,32.4,142.6),from:at(86.4,32.4,144.8),size:1.04,tone:71},
   {id:'bellLow',at:at(71.4,30.4,138.6),from:at(71.4,30.4,141.6),size:1.46,tone:67}
]
export const chime={x:83.4,n:23.4,y:cap(belfry,83.4,23.4),every:bar*4}
// What is left of the bell house: a wall in the north and one in the west,
// taller than any leap. The low bell hangs behind the corner of it.
export interface Wall{a:[number,number];b:[number,number];high:number;thick:number}
export const walls:Wall[]=[
   {a:[88.7,26.5],b:[80.3,27],high:5.4,thick:.62},
   {a:[80.3,27],b:[78.1,16.9],high:5.4,thick:.62}
]
// What stands or hangs about up here and is in the way of a shoulder.
export interface Post{x:number;n:number;y:number;r:number;tall:number}
// The red gate before the way up to the court.
export const threshold={x:120.2,n:38.5}
// Two poles with a lantern each, before the red gate.
export const lanternPoles=([[116.9,30.4,.3],[116.7,36.7,1.9]] as const).map(([x,n,turn])=>({x,n,turn,y:cap(forecourt,x,n)}))
export const standing:Post[]=[
   ...[-1,1].map(s=>({x:chime.x+s*.91,n:chime.n,y:chime.y,r:.13,tall:2.8})),
   ...[-1,1].map(s=>({x:threshold.x+s*2.48,n:threshold.n,y:cap(forecourt,threshold.x,threshold.n),r:.34,tall:4.6})),
   ...lanternPoles.map(o=>({x:o.x,n:o.n,y:o.y,r:.13,tall:2.9})),
   // The stones that the bells hang from.
   ...bells.map(o=>({x:o.from.x,n:-o.from.z,y:o.from.y-.2,r:.62+.50*o.size,tall:1.05+.30*o.size}))
]
// A ledge outside, up over the wall. From there one sees round the corner.
export const tier={x:72.8,n:18.6,y:138.5,r:2.05}
export const spring={x:82.6,n:17.6,y:cap(belfry,82.6,17.6)}

// ---------------------------------------------------------- the grand stair
// Slabs that drift about the king's rock until the waltz calls them. A third
// of them comes with every bell.
export const grand=new Course([[87.3,15.9,134.02],[91.1,12.4,135.9],[96.4,9.5,139.2],[101.4,8.1,142.4],[103.6,7.9,143.6],[105.4,8,143.62],[107.2,8.4,143.62],[109,8.95,143.62],[110.8,9.9,143.66],[115.6,14.2,147.6],[119.4,21,151.9],[120.2,25.4,153.3],[120.3,28.9,153.52]],.4)
export const grandHalf=1.36
export const slabs=36
export const flights=3
// A broader one halfway, to catch one's breath. It is always there.
export const landing=(()=>{const s=grand.near(107.2,8.4).station,p=grand.at(s);return {s,x:p.x,n:-p.z,y:p.y,r:2.2}})()
// The slab at a place in the row, and where it hangs about until it is called.
export const slabAt=(i:number)=>(i+.5)/slabs*grand.length

// ------------------------------------------------------------- underfoot
const near=sample()
// The stair as far as it has been called. To the foot it is a slope, and to
// the eye a row of slabs.
export function onGrand(x:number,n:number,limit:number,called:number){
   if(called<=0||limit<grand.at(0).y-1)return -Infinity
   grand.near(x,n,near)
   if(near.distance>grandHalf||near.station<=0||near.station>=grand.length*called||near.y>limit)return -Infinity
   return near.y
}
// Which terrace somebody is on, or over.
export function terraceAt(x:number,n:number,y:number){
   let best:typeof steps|undefined
   for(const s of terraces)if(y>s.y-1.6&&(!best||s.y>best.y)&&inset(s,x,n)>-.4)best=s
   return best
}
// Is this the part of the sky where all of this hangs?
export const midst={x:86,n:58}
export const aloftHere=(x:number,n:number,y:number)=>y>92&&x>44&&n>-4&&Math.hypot(x-midst.x,n-midst.n)<72
// Ground that will still be there, with room to stand around it.
export function settled(x:number,n:number,y:number,margin:number){
   const s=terraceAt(x,n,y)
   if(s&&Math.abs(y-s.y)<2)return inset(s,x,n)>margin
   return Math.abs(y-tier.y)<.2&&Math.hypot(x-tier.x,n-tier.n)<tier.r-margin*.6
}
