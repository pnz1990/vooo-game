import {V,TAU,clamp,fbm,mix,smooth} from '../../src/math'
import {Course,sample} from '../../src/environment/course'

// The archipelago. Coordinates are east, north and height above the mean
// level of the clouds. Every isle was sited by sighting through the title
// camera, so the first view is the concept painting and all of it is real.
export const lookout=new V(.7,61.95,175.5)
// The first picture. An upright window sees further up and down, and turns a
// little to the left so that it keeps both Vooo and the tree.
export const titleView=(aspect:number)=>{const tall=smooth(1.15,.495,aspect);return {yaw:-.075*tall,pitch:.1,fov:46+16*tall}}

export const landing=new V(-.62,59.6,170.35)

export interface Isle{
   id:string
   x:number;n:number;y:number
   // Half axes of the cap before it is turned, and how far its rock hangs.
   w:number;d:number;turn:number
   tail:number
   seed:number
   // Height of its hillocks. A cap you fight on is nearly level.
   lump:number
   // Only looked at, never stood on. Drawn with fewer points.
   far?:boolean
}
let seeds=11
const isle=(id:string,x:number,n:number,y:number,w:number,d:number,tail:number,more:Partial<Isle>={}):Isle=>
   ({id,x,n,y,w,d,tail,turn:0,lump:.55,seed:seeds+=7.31,...more})

export const isles:Isle[]=[
   isle('first',-4.3,-171.7,59.6,5.1,4.3,9.5,{lump:.1,turn:.12}),
   isle('lamp',-60,-76,37.6,14.2,11.6,17,{turn:-.12}),
   isle('root',-19.6,-77,35.2,11.8,10.4,15.5,{turn:.3}),
   isle('meadow',-1.4,-94.2,32.2,16,11.6,19,{turn:-.06,lump:.4}),
   isle('slab',29,-84.4,32.6,6.3,5.7,10,{lump:.16}),
   isle('mill',59.4,-80,38,14.4,12.2,17.5,{turn:.16}),
   isle('pond',41,-44.4,39.5,13.2,11.2,17,{turn:-.35}),
   isle('perch',52.6,-30.4,45.7,4.7,3.9,8.6,{lump:.1}),
   isle('heart',0,0,44,34.4,33.2,35,{lump:.8,seed:3.7}),
   // The two chains of high isles, left and right of the tree.
   isle('west1',-48.6,-20,59.4,10.4,8.6,13,{turn:.2}),
   isle('west2',-88,-21,66.5,10.8,9,15,{turn:-.2}),
   isle('east1',53,-21,60.9,8.8,7.4,12.6),
   isle('east2',92,-12,73.7,13,10.6,17,{turn:.24}),
   // Where the great crane sleeps, behind the crown.
   isle('roost',82,97.6,116,19,17,20,{lump:.2}),
   // Neighbours nobody visits. They carry falls and trees of their own.
   isle('faraway1',-94,42,41.7,18.5,14,20,{far:true}),
   isle('faraway2',146,156,60,22,16,25,{far:true}),
   isle('faraway3',-168,96,53,24,18,28,{far:true}),
   isle('faraway4',52,172,39,25,19,27,{far:true}),
   isle('faraway5',-30,205,66,23,17,27,{far:true}),
   isle('faraway6',214,20,48,26,19,30,{far:true}),
   isle('faraway7',-196,-58,37,21,16,24,{far:true}),
   // The King's Terraces, one above the other. The painting shows them as a
   // rock high up on the right with a few stones about it.
   isle('steps',59.6,53.4,106.5,8.4,7.4,12,{lump:.12,turn:.4}),
   isle('belfry',83.6,20.5,134,6.6,8.8,10,{lump:.12}),
   isle('forecourt',120.4,34.6,153.5,5.6,6.6,10,{lump:.08}),
   isle('court',101,37,158,11.6,11.2,21,{lump:.08}),
   // Under the king's chair. Only from the stair can one see that it is there.
   isle('cradle',106.4,27.2,143.6,2.9,2.7,5,{lump:.06})
]
export const isleOf=new Map(isles.map(s=>[s.id,s]))
export const heart=isleOf.get('heart')!

// The outline wanders in and out like a torn edge. One table per isle
// keeps the drawn rim and the rim under Vooo's feet the same.
const spokes=256
const rims=new Map<Isle,Float32Array>()
function outline(s:Isle){
   let table=rims.get(s)
   if(!table){
      table=new Float32Array(spokes+1)
      for(let i=0;i<=spokes;i++){
         const a=(i%spokes)*TAU/spokes,x=Math.cos(a),y=Math.sin(a)
         table[i]=1+.2*fbm(1.7*x+s.seed,1.7*y-s.seed*.37,3)+.045*Math.cos(3*a+s.seed)+.022*Math.cos(7*a-s.seed*2)
      }
      rims.set(s,table)
   }
   return table
}
export function rim(s:Isle,a:number){
   const f=((a/TAU)%1+1)%1*spokes,i=Math.floor(f),t=outline(s)
   return mix(t[i],t[i+1],f-i)
}
// A point on the cap from its bearing and its share of the way to the rim.
export function onCap(s:Isle,a:number,f:number,out:[number,number]=[0,0]){
   const r=rim(s,a)*f,u=s.w*r*Math.cos(a),v=s.d*r*Math.sin(a),c=Math.cos(s.turn),q=Math.sin(s.turn)
   out[0]=s.x+u*c-v*q;out[1]=s.n+u*q+v*c
   return out
}
// Metres in from the rim. Negative is open air.
export function inset(s:Isle,x:number,n:number){
   const dx=x-s.x,dn=n-s.n,c=Math.cos(s.turn),q=Math.sin(s.turn)
   const u=(dx*c+dn*q)/s.w,v=(dn*c-dx*q)/s.d,r=Math.hypot(u,v)
   if(r<1e-5)return Math.min(s.w,s.d)
   return (rim(s,Math.atan2(v,u))-r)*Math.hypot(s.w*u,s.d*v)/r
}

// ---------------------------------------------------------------- the ways
type Knots=[number,number,number][]
const way=(knots:Knots,spacing=.7)=>new Course(knots,spacing)
export const paths={
   first:way([[-7,-173.4,59.62],[-4.6,-172,59.62],[-1.9,-170.2,59.6],[-1.5,-168.4,59.56]]),
   lamp:way([[-63.6,-73.2,37.62],[-60.4,-76.2,37.64],[-54.6,-77.6,37.6],[-47.6,-76.1,37.56]]),
   root:way([[-29.9,-77.7,35.34],[-24.6,-78.4,35.3],[-18.8,-80.4,35.24],[-13.6,-83.7,35.16]]),
   ascent:way([[-22,-78.6,35.28],[-17.6,-74.6,35.36],[-14.2,-69.4,35.42]]),
   meadow:way([[-8.6,-88.6,32.3],[-4.8,-92.1,32.24],[1.6,-94.6,32.2],[7.6,-93.6,32.22],[12.4,-90.8,32.26]]),
   slab:way([[24.3,-86.2,32.62],[28.6,-84.6,32.66],[33.4,-83.6,32.64]]),
   mill:way([[46.4,-82,38],[51.8,-82.8,38.04],[57.6,-79.6,38.08],[58,-73.8,38.02],[55.6,-69.7,37.96]]),
   store:way([[56.4,-80.6,38.08],[61.6,-84,38.12],[66,-83.6,38.14]]),
   pond:way([[46.6,-53,39.46],[43.6,-50.6,39.5],[37.4,-49.8,39.5],[32,-47,39.48],[29.6,-43.6,39.46]]),
   spring:way([[41.6,-50.4,39.5],[49.4,-46.8,39.56],[49.6,-40.6,39.6],[47,-36.4,39.58]]),
   orchard:way([[-13.6,-22.6,44.1],[-22.4,-12.4,44.2],[-24.6,1.6,44.3],[-18.4,17.4,44.3],[-4,25.2,44.2],[13.6,22.4,44.2],[24.6,8.6,44.2],[25.4,-7,44.1],[17,-20.4,44.1]])
}
export type Path=keyof typeof paths
const homes:Partial<Record<Path,string>>={first:'first',lamp:'lamp',root:'root',ascent:'root',meadow:'meadow',slab:'slab',mill:'mill',store:'mill',pond:'pond',spring:'pond',orchard:'heart'}

// Water runs in shallow beds and leaves over the rim as a pink fall.
export interface Stream{id:string;isle:string;bed:Course;half:number;deep:number}
export const streams:Stream[]=[
   {id:'west',isle:'heart',bed:way([[-10.8,-15.4,44.2],[-13.4,-19.6,43.9],[-15.2,-24,43.72],[-16.6,-31.4,43.6]],.5),half:2.1,deep:.56},
   {id:'east',isle:'heart',bed:way([[12.4,-14.6,44.2],[14,-19.4,43.9],[17,-24,43.72],[18.9,-30.9,43.6]],.5),half:2.25,deep:.58},
   {id:'pond',isle:'pond',bed:way([[42.4,-45.4,39.1],[38.4,-46.4,39.05],[34.6,-51.6,39],[33.4,-56,38.96]],.5),half:1.5,deep:.45}
]
// The water leaves at the rim itself, wherever that turned out to be.
for(const o of streams){
   const home=isleOf.get(o.isle)!,line:Knots=[]
   for(let d=0;d<=o.bed.length;d+=.5){const p=o.bed.at(d);if(inset(home,p.x,-p.z)<.12)break;line.push([p.x,-p.z,p.y])}
   o.bed=way(line,.5)
}
export const pond={x:43.6,n:-44.6,w:4.7,d:3.7,deep:1.05,y:39.24}

const near=sample()
const roadsOn=new Map<Isle,Course[]>(),bedsOn=new Map<Isle,Stream[]>()
for(const s of isles){
   roadsOn.set(s,(Object.keys(paths) as Path[]).filter(k=>homes[k]===s.id).map(k=>paths[k]))
   bedsOn.set(s,streams.filter(o=>o.isle===s.id))
}
// How far a point on an isle is from the nearest trodden line.
export function trodden(s:Isle,x:number,n:number){
   let d=99
   for(const c of roadsOn.get(s)!)d=Math.min(d,c.near(x,n,near).distance)
   return d
}
// Its shore wanders in and out. Nothing that water made is an ellipse.
const shore=(x:number,n:number)=>{const a=Math.atan2((n-pond.n)/pond.d,(x-pond.x)/pond.w);return Math.hypot((x-pond.x)/pond.w,(n-pond.n)/pond.d)*(1+.045*Math.sin(3*a+.7)+.035*Math.sin(5*a+2.1)+.02*Math.sin(9*a))}
export function drowned(s:Isle,x:number,n:number){
   let d=99
   for(const o of bedsOn.get(s)!)d=Math.min(d,o.bed.near(x,n,near).distance-o.half)
   if(s.id==='pond')d=Math.min(d,(shore(x,n)-1)*4)
   return d
}
// The living top of an isle. Below its rim there is nothing to stand on.
export function cap(s:Isle,x:number,n:number,edge=inset(s,x,n)){
   if(edge<0)return -Infinity
   const wide=fbm(x*.115+s.seed,n*.115-s.seed,3),fine=fbm(x*.47-s.seed,n*.47,2)
   let y=s.y+s.lump*(wide*.95+fine*.2)*smooth(0,4,edge)
   // The heart rises towards the roots of the tree.
   if(s===heart)y+=1.5*smooth(27,11,Math.hypot(x,n))
   for(const c of roadsOn.get(s)!){
      const o=c.near(x,n,near)
      if(o.distance<3.1)y=mix(y,o.y+.03*fine,smooth(3.1,1.15,o.distance))
   }
   // How far from its outlet. There the shore of the pond is open.
   let out=1
   for(const {bed,half,deep} of bedsOn.get(s)!){
      const o=bed.near(x,n,near)
      out=smooth(half*.55,half*1.5,o.distance)
      if(o.distance<half+2.2){
         y=mix(y,o.y+.24,smooth(half+2.2,half+.2,o.distance))
         y-=deep*smooth(half*1.12,half*.42,o.distance)
      }
   }
   if(s.id==='pond'){
      const r=shore(x,n)
      y=mix(y,pond.y+.26,smooth(1.5,1.1,r)*out)
      y-=pond.deep*smooth(1.09,.55,r)
   }
   return y-.34*smooth(1.15,0,edge)**2
}

// ------------------------------------------------------------- the crossings
// Anything walkable that is not an isle: a strip along a course, or a pad.
export type Build='rope'|'steps'|'root'|'cloud'|'deck'|'stair'
export interface Deck{
   id:string
   build:Build
   road:Course
   half:number
   // A handline holds a running child. A jump clears it.
   rail?:boolean
   // Only there once this has happened in the run that asks.
   needs?:string
}
export const decks:Deck[]=[
   {id:'lampBridge',build:'rope',half:1.12,rail:true,road:way([[-46.4,-76.15,37.56],[-43.9,-76.3,37.3],[-39,-76.8,35.9],[-33.6,-77.4,35.2],[-31,-77.6,35.24],[-29.4,-77.7,35.34]],.4)},
   {id:'meadowSteps',build:'steps',half:1.55,road:way([[-13.9,-83.5,35.2],[-12.2,-84.8,34.5],[-10.2,-86.4,33],[-8.4,-88.1,32.3]],.25)},
   {id:'plankBridge',build:'rope',half:1.16,road:way([[11.9,-91.1,32.3],[14.6,-89.9,31.9],[18,-88.5,31.66],[21.6,-87.2,31.98],[24.9,-86,32.68]],.4)},
   {id:'cloudWay',build:'cloud',half:1.5,needs:'cloudBell',road:way([[55.8,-70,37.96],[54.6,-66.4,38.36],[51.6,-61.6,38.9],[48.4,-56.8,39.3],[46.4,-52.8,39.48]],.5)},
   {id:'rootBridge',build:'root',half:1.2,road:way([[-14.9,-70.4,35.42],[-12.8,-65.6,36],[-9.2,-59.4,36.7],[-3.4,-53.2,37.16],[1,-47.6,37.2],[2.2,-43.4,37.16]],.5)},
   {id:'deckStair',build:'stair',half:.92,road:way([[-.4,-39.4,37.12],[-3,-39.1,38.5],[-6.8,-37.5,41.1],[-10.2,-34.2,43.5],[-11.5,-31.4,44.05],[-11.9,-29.6,44.1]],.4)}
]
export const deckOf=new Map(decks.map(d=>[d.id,d]))
// The timber deck on the cliff, below the pink falls. Turned to the rock.
export const terrace={x:4.8,n:-39.1,y:37.12,w:6.4,d:4.6}
// Its rope rail, open where the root bridge lands, where the stair leaves
// and where the leaf ties up.
export const rails:[number,number][][]=(()=>{
   const {x,n,w,d}=terrace,line=(a:[number,number],b:[number,number],k:number)=>Array.from({length:k+1},(_,i)=>[mix(a[0],b[0],i/k),mix(a[1],b[1],i/k)] as [number,number])
   return [line([x-w,n-d],[.3,n-d],1),line([4.1,n-d],[x+w,n-d],3),line([x+w,n-d],[x+w,-41.2],1),line([x+w,-37.4],[x+w,n+d-.2],1),
      line([x-w,n-d],[x-w,-40.75],1),line([x-w,-37.9],[x-w,n+d-.2],1)]
})()
export const mouth={x:4.9,n:-34.4,y:37.12,wide:1.9,high:3.7}

export interface Tread{id:string;x0:number;x1:number;n0:number;n1:number;low:number;high:number;needs?:string;height(x:number,n:number):number}
const step=6,cells=new Map<number,Tread[]>()
const cellOf=(x:number,n:number)=>Math.floor(x/step)*4096+Math.floor(n/step)
export const treads:Tread[]=[]
export function lay(t:Tread){
   treads.push(t)
   for(let i=Math.floor(t.x0/step);i<=Math.floor(t.x1/step);i++)for(let j=Math.floor(t.n0/step);j<=Math.floor(t.n1/step);j++){
      const k=i*4096+j
      if(!cells.has(k))cells.set(k,[])
      // The highest first. Whoever stands on one need not ask for those below.
      const list=cells.get(k)!,q=list.findIndex(o=>o.high<t.high)
      list.splice(q<0?list.length:q,0,t)
   }
   return t
}
for(const s of isles){
   const r=Math.max(s.w,s.d)*1.36
   lay({id:s.id,x0:s.x-r,x1:s.x+r,n0:s.n-r,n1:s.n+r,low:s.y-3,high:s.y+(s===heart?2.4:1.1),height:(x,n)=>cap(s,x,n)})
}
const at=sample()
// Steps are steps for the feet as well: level treads, each with a short ramp
// over the riser to the next one, for nobody climbs a riser with his shins.
// How high a riser is, how far a tread lies above its course, and how far the
// upper one juts out over the lower.
export const easy=.19
export const rises:Partial<Record<Build,[rise:number,lift:number,nose:number]>>={stair:[.215,.11,.1],steps:[.2,.03,0]}
export function treadsOf({road,build}:Deck){
   const [rise,lift,nose]=rises[build]!,L=road.length,n=Math.round(Math.abs(road.at(L).y-road.at(0).y)/rise)+1
   return {long:L/n,nose,tops:Array.from({length:n},(_,i)=>road.at((i+.5)*L/n).y+lift),ends:[road.at(0).y,road.at(L).y]}
}
export type Flight=ReturnType<typeof treadsOf>
export function onFlight({long,nose,tops,ends}:Flight,station:number){
   const s=station+nose,i=Math.min(tops.length-1,Math.floor(s/long)),here=tops[i],e=s-i*long,d=i?e:station,below=i?tops[i-1]:ends[0],above=tops[i+1]??ends[1]
   // The higher it is, the longer it takes.
   const up=Math.max(easy,Math.abs(above-here)*.9),down=Math.max(easy,Math.abs(below-here)*.9)
   let y=here
   if(d<down&&(below>here||!i))y+=(below-here)*(1-d/down)
   if(long-e<up&&(above>here||i===tops.length-1))y+=(above-here)*(1-(long-e)/up)
   return y
}
for(const d of decks){
   const {road,half}=d,xs=road.road.map(p=>p[0]),ns=road.road.map(p=>p[1]),ys=road.road.map((_,i)=>road.at(road.length*i/(road.road.length-1)).y)
   const flight=rises[d.build]&&treadsOf(d)
   lay({id:d.id,x0:Math.min(...xs)-half,x1:Math.max(...xs)+half,n0:Math.min(...ns)-half,n1:Math.max(...ns)+half,
      low:Math.min(...ys),high:Math.max(...ys)+.1,needs:d.needs,
      height(x,n){
         road.near(x,n,at)
         return at.distance>half||at.station<=0&&at.distance>.02||at.station>=road.length&&at.distance>.02?-Infinity:flight?onFlight(flight,at.station):at.y
      }})
}
lay({id:'terrace',x0:terrace.x-terrace.w,x1:terrace.x+terrace.w,n0:terrace.n-terrace.d,n1:terrace.n+terrace.d,low:terrace.y,high:terrace.y,
   height:(x,n)=>Math.abs(x-terrace.x)<=terrace.w&&Math.abs(n-terrace.n)<=terrace.d?terrace.y:-Infinity})

// Behind the Orchard Gate a passage runs into the rock, under the turf.
export const vestibule={x:4.9,from:-34.9,to:-20.2,y:37.12,wide:2.25,high:3.9}
lay({id:'vestibule',x0:vestibule.x-vestibule.wide,x1:vestibule.x+vestibule.wide,n0:vestibule.from,n1:vestibule.to,low:vestibule.y,high:vestibule.y,
   height:(x,n)=>Math.abs(x-vestibule.x)<=vestibule.wide&&n>=vestibule.from&&n<=vestibule.to?vestibule.y:-Infinity})
export const inside=(x:number,n:number,y:number)=>Math.abs(x-vestibule.x)<vestibule.wide+.6&&n>vestibule.from+.4&&n<vestibule.to+1&&y<vestibule.y+vestibule.high

// The highest thing to stand on at or below a limit. Layers above it, a
// bough or an isle overhead, never count. A crossing that still has to be
// called does not hold anyone who asks with their own list of deeds.
export function tread(x:number,n:number,limit=Infinity,done?:(id:string)=>boolean){
   let y=-Infinity
   const list=cells.get(cellOf(x,n))
   if(list)for(const t of list){
      if(t.low>limit||t.high<=y||x<t.x0||x>t.x1||n<t.n0||n>t.n1||t.needs&&done&&!done(t.needs))continue
      const h=t.height(x,n)
      if(h>y&&h<=limit)y=h
   }
   return y
}
export function isleAt(x:number,n:number,y:number){
   let best:Isle|undefined
   for(const s of isles)if(s.y<y+4&&(!best||s.y>best.y)&&inset(s,x,n)>=0)best=s
   return best
}

// Flagstones along part of a way, from and to a station.
const paved:Partial<Record<Path,[number,number]>>={first:[1.2,9],lamp:[9.5,30],root:[0,7],meadow:[9,40],slab:[0,30],mill:[0,9],pond:[11,40],spring:[9,30]}
const stone=sample()
export function flagged(s:Isle,x:number,n:number){
   let f=0
   for(const k of Object.keys(paved) as Path[]){
      if(homes[k]!==s.id)continue
      const o=paths[k].near(x,n,stone),[a,b]=paved[k]!
      f=Math.max(f,smooth(1.75,1.05,o.distance)*smooth(a-1,a+.6,o.station)*smooth(b+1,b-.6,o.station))
   }
   return f
}

// Petals gather in drifts where people walk and under the trees.
export function carpet(s:Isle,x:number,n:number,road=trodden(s,x,n)){
   const drift=.5+fbm(x*.21+31,n*.21-s.seed,3)
   return clamp(smooth(.42,.86,drift)*.86+smooth(2.5,.3,road)*(.22+.62*smooth(.3,.72,drift)))
}
