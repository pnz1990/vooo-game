import {TAU,V,mix,smooth} from '../../src/math'
import {Course,sample} from '../../src/environment/course'
import {songFor} from '../../../src/audio/compose/songs'
import {cap,inset,lay} from './isles'
import {court,forecourt,threshold,upon,type Post} from './terraces'

// The court of the king, on the highest rock of the sky: a round floor to
// dance on, his parasol in the middle of it, and a chair that is far too big
// for him. A carpet leads up to it, once somebody has played the whole waltz
// at the red gate.
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
// All angles up here start in the east and go round by the north.
export const about=(a:number,r:number,y=0)=>at(court.x+Math.cos(a)*r,court.n+Math.sin(a)*r,y)
export const angleOf=(p:V)=>Math.atan2(-p.z-court.n,p.x-court.x)

// -------------------------------------------------------------- underfoot
// The floor lies a hand above the lawn, and its lip slopes down to it.
export const ball={x:court.x,n:court.n,y:court.y+.10,r:8.3,lip:.6}
export const pole={r:.19,tall:10.3}
export const onBall=(x:number,n:number,margin=0)=>Math.hypot(x-ball.x,n-ball.n)<ball.r-margin
lay({id:'ball',x0:ball.x-9.1,x1:ball.x+9.1,n0:ball.n-9.1,n1:ball.n+9.1,low:ball.y-.25,high:ball.y,
   height(x,n){
      const d=Math.hypot(x-ball.x,n-ball.n)
      return d<ball.r?ball.y:d<ball.r+ball.lip?mix(ball.y,cap(court,x,n),(d-ball.r)/ball.lip):-Infinity
   }})
// The carpet hangs in the air like a wave, from behind the gate to the floor.
// Nobody finds it before the song has been played.
export const carpet=new Course([[120.2,39.4,153.53],[120.2,40.6,153.62],[119.6,42.9,154.5],[117.3,45.0,155.85],[114.2,45.6,157.05],[111.4,44.3,157.84],[109.2,42.6,158.12],[107.7,41.5,158.125]],.35)
export const carpetHalf=1.3
const near=sample()
{
   const xs=carpet.road.map(p=>p[0]),ns=carpet.road.map(p=>p[1])
   lay({id:'carpet',needs:'songGate',x0:Math.min(...xs)-carpetHalf,x1:Math.max(...xs)+carpetHalf,n0:Math.min(...ns)-carpetHalf,n1:Math.max(...ns)+carpetHalf,low:153.4,high:158.3,
      height(x,n){
         carpet.near(x,n,near)
         return near.distance>carpetHalf||(near.station<=0||near.station>=carpet.length)&&near.distance>.02?-Infinity:near.y
      }})
}
export const offCarpet=(x:number,n:number)=>carpet.near(x,n,near).distance

// ------------------------------------------------------------- the ten notes
// The whole waltz lies round the pole as a ring of blossoms. A long note has a
// long way to the next one, so whoever just walks along it at an even pace
// plays it in time. High notes lie further out.
export interface Note{at:V;tone:number;beats:number;angle:number;r:number}
const {notes}=songFor(3)!
export const whole=notes.reduce((n,o)=>n+o.b,0)
// Where the carpet comes in, and with it everybody else.
export const entry=angleOf(carpet.at(carpet.length))
// Where the wind comes up, once he dances with somebody again.
export const windAt={x:court.x-11.1,n:court.n-1.2}
export const radiusOf=(tone:number)=>4.45+(tone-69)*.12
export const ring:Note[]=(()=>{
   let b=0
   return notes.map(o=>{const angle=entry+b/whole*TAU,r=radiusOf(o.m);b+=o.b;return {at:about(angle,r,ball.y),tone:o.m,beats:o.b,angle,r}})
})()
// How far out the golden line runs between two of them.
export function lineAt(f:number){
   const a=entry+f*TAU
   let i=ring.length-1
   while(i>0&&ring[i].angle>a+1e-9)i--
   const o=ring[i],e=ring[(i+1)%ring.length],to=i===ring.length-1?entry+TAU:e.angle
   return {angle:a,r:mix(o.r,e.r,smooth(0,1,(a-o.angle)/(to-o.angle)))}
}

// ------------------------------------------------------------ round about it
// How far out the rock goes in one direction, and how far in from its brink.
export function brim(a:number,edge:number){
   let lo=6,hi=14
   for(let i=0;i<13;i++){const r=(lo+hi)/2;if(inset(court,court.x+Math.cos(a)*r,court.n+Math.sin(a)*r)>edge)lo=r;else hi=r}
   return lo
}
// The chair stands with its back to the sky. Its back is as high as a house
// door, and the seat would do for a bear.
export const throne=(()=>{const a=-59*Math.PI/180,p=about(a,9.55),y=cap(court,p.x,-p.z);return {x:p.x,n:-p.z,y,angle:a,tall:3.6}})()
// Where the crown lies from the day on which nobody needs it any more.
export const seat=about(throne.angle,9.48,throne.y+1.60)
// A cord on low posts runs round the brink, open where the carpet comes in.
export const paling:[number,number][][]=(()=>{
   const lines:[number,number][][]=[[]],many=60
   for(let i=0;i<=many;i++){
      const a=entry+i/many*TAU,p=about(a,brim(a,.8)),x=p.x,n=-p.z
      if(offCarpet(x,n)<2.1||Math.hypot(x-windAt.x,n-windAt.n)<2){if(lines.at(-1)!.length)lines.push([]);continue}
      lines.at(-1)!.push([x,n])
   }
   return lines.filter(l=>l.length>1)
})()
// And a red fence before it, on either side of the gate.
export const fences:[number,number][][]=[[[115.95,38.95],[117.42,38.5]],[[122.98,38.5],[125.05,38.75]]]
export const fenceTop=1.16
// Lanterns on the brink: where, and which way they look.
export const brinkLights=[78,118,163,205,248,277,328,2].map(d=>{const a=d*Math.PI/180,p=about(a,brim(a,.8));return {x:p.x,n:-p.z,y:cap(court,p.x,-p.z),angle:a}})
export const tablet={x:116.2,n:33.7,y:upon(forecourt,116.2,33.7).y,faces:[120.4,31.4] as [number,number]}
export const courtPosts:Post[]=[
   {x:throne.x,n:throne.n,y:throne.y,r:1.02,tall:throne.tall},
   {x:tablet.x,n:tablet.n,y:tablet.y,r:.62,tall:2.3},
   {x:court.x,n:court.n,y:court.y,r:pole.r,tall:pole.tall},
   ...brinkLights.map(o=>({x:o.x,n:o.n,y:o.y,r:.13,tall:2.1}))
]
// Is this the gate's side of the red gate, or already the king's?
export const beyondGate=(x:number,n:number,y:number)=>n>threshold.n+.3&&Math.abs(x-threshold.x)<6.2&&y>forecourt.y-1&&y<forecourt.y+7
export const aloftCourt=(x:number,n:number,y:number)=>y>court.y-1.2&&y<court.y+14&&Math.hypot(x-court.x,n-court.n)<14

// --------------------------------------------------------------- the parasol
// Twenty ribs of ten metres. Open, it hangs a storey higher, and its paper is
// taut enough to walk on. Its rim turns up like the edge of a lotus.
export const paper={ribs:20,tall:10.3,long:10.2,shut:.215,wide:1.36,rise:1.65,foot:cap(court,court.x,court.n)-.05}
const leanOf=(f:number)=>paper.wide+(f-.72)*.34
export const roofHalf=paper.long*Math.sin(leanOf(1))
export function roofAt(x:number,n:number){
   const q=Math.hypot(x-court.x,n-court.n)
   if(q>roofHalf-.04)return -Infinity
   let f=q/paper.long
   for(let i=0;i<5;i++)f=q/paper.long/Math.sin(leanOf(f))
   return paper.foot+paper.rise+paper.tall-paper.long*f*Math.cos(leanOf(f))
}
export const roofOver=(x:number,n:number,y:number)=>Math.hypot(x-court.x,n-court.n)<roofHalf+.4&&y>paper.foot+paper.rise+8.2
