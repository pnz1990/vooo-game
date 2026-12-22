import {rng,TAU,clamp} from '../../src/math'
import {burrow,relief,crack,crucible,hall,mine,onHall,storeys,type Room} from './mountain'

// Everything under the mountain that gives light of its own, and the
// timber some of it hangs from. The baked plan reads the lamps, and
// whatever builds the thing that shines reads the same lists.
export interface Lamp {x:number;n:number;y:number;ink:readonly [number,number,number];power:number;reach:number}
export interface Cluster {x:number;n:number;y:number;s:number}
// A pit prop: where it stands, the way the tunnel runs through it (dx,dn),
// its half width, its height and the side its lantern hangs on, if any.
export interface Prop {x:number;n:number;y:number;dx:number;dn:number;half:number;tall:number;lantern:number}
export interface Brazier {x:number;n:number;y:number;s:number}

const r=rng(5077)
const span=(m:Room)=>Math.hypot(m.b[0]-m.a[0],m.b[1]-m.a[1])
const within=(m:Room,x:number,n:number)=>{
   const dx=m.b[0]-m.a[0],dn=m.b[1]-m.a[1],l=dx*dx+dn*dn
   const f=l?clamp(((x-m.a[0])*dx+(n-m.a[1])*dn)/l):0
   return m.r-Math.hypot(x-m.a[0]-f*dx,n-m.a[1]-f*dn)
}
export const props:Prop[]=[]
let side=1
for(const m of mine.rooms){
   const l=span(m)
   if(l<3)continue
   const dx=(m.b[0]-m.a[0])/l,dn=(m.b[1]-m.a[1])/l,count=Math.max(1,Math.round(l/3.5))
   for(let i=0;i<count;i++){
      const at=(i+.5)/count*l,x=m.a[0]+dx*at,n=m.a[1]+dn*at
      // No frame where another tunnel opens, nor against the gate.
      if(mine.rooms.some(o=>o!==m&&within(o,x+dn*m.r*.9,n-dx*m.r*.9)>-.5||o!==m&&within(o,x-dn*m.r*.9,n+dx*m.r*.9)>-.5))continue
      if(Math.hypot(x-crucible.x,n-crucible.n)<1.7||Math.abs(x-crack.x)<3.6&&n>143.5)continue
      side=-side
      props.push({x,n,y:mine.floor(x,n),dx,dn,half:m.r-.13,tall:2.62+.1*m.r,lantern:side})
   }
}
// One stands in the mouth of each tunnel.
const into=(x:number,n:number,y:number,tx:number,tn:number,half:number,lantern:number,tall=2.95)=>{
   const l=Math.hypot(tx-x,tn-n);props.push({x,n,y,dx:(tx-x)/l,dn:(tn-n)/l,half,tall,lantern})
}
into(-13.9,37.35,8.2,-17,38,1.86,1,2.6)

// Crystals stand where the tunnels need reading: at the forks and round
// the great chamber.
export const clusters:Cluster[]=[]
for(const room of mine.rooms){
   const dx=room.b[0]-room.a[0],dn=room.b[1]-room.a[1],l=span(room)
   const count=Math.max(room.r>5?13:l<.1?6:0,Math.round(l/1.9))
   for(let i=0;i<count;i++){
      const f=l<.1?0:(i+.5)/count,turn=i%2?1:-1
      const a=l<.1?TAU*i/count+.3:Math.atan2(dn,dx)+turn*Math.PI/2
      const x=room.a[0]+dx*f+Math.cos(a)*(room.r-.22),n=room.a[1]+dn*f+Math.sin(a)*(room.r-.22),s=r(.55,1.05)*(room.r>5?1.35:1)
      if(mine.depth(x,n)<-.75||Math.abs(x-crack.x)<3.1&&n>144||Math.hypot(x-crucible.x,n-crucible.n)<3.2)continue
      if(props.some(o=>Math.hypot(x-o.x,n-o.n)<o.half+.2&&Math.abs((x-o.x)*o.dx+(n-o.n)*o.dn)<.75))continue
      clusters.push({x,n,y:mine.floor(x,n),s})
   }
}
for(let i=0;i<6;i++){
   // None on the side of the way in, where the sign stands.
   const a=i*TAU/7+.4,x=burrow.rooms[1].a[0]+Math.cos(a)*4.9,n=burrow.rooms[1].a[1]+Math.sin(a)*4.9
   clusters.push({x,n,y:7.9,s:r(.5,.8)})
}
// Fire baskets light the way round the halls, one or two to a storey, and
// a pair keeps the gate outside.
export const braziers:Brazier[]=[{x:-.75,n:43.35,y:9.75,s:1.12},{x:6.75,n:43.35,y:9.75,s:1.12}]
for(const [x,n,s] of [[-33.5,-100.66,.921],[-22.66,-77.49,1.13],[-42.4,-54.4,1.05],[-54.7,-47.6,1.13],[-46.82,-90.31,1.24],[-10.1,-27.5,1.12],[-62.95,-49.6,1.16]]){
   if(relief(x,n)>10)braziers.push({x,n,y:relief(x,n),s})
}
for(const [theta,storey] of [[29,0],[90,0],[160,0],[204,1],[277,1],[304,2],[329,2]] as const){
   const [x,n]=onHall(theta,hall.r-.72)
   braziers.push({x,n,y:storeys[storey],s:1})
}
export const hang=(p:Prop)=>({x:p.x+p.dn*p.lantern*(p.half-.52),n:p.n-p.dx*p.lantern*(p.half-.52),y:p.y+p.tall-.56})
const violet=[.5,.27,1.12] as const,amber=[1.6,.78,.21] as const,flame=[1.9,.72,.12] as const
export const lamps:Lamp[]=[
   {x:17.3,n:64.6,y:17.91,ink:[.09,1.6,1.54],power:1.45,reach:5.1},
   {x:20.61,n:74,y:19.2,ink:[.14,1.38,1.7],power:2.15,reach:6.8},
   {x:28.2,n:72.4,y:19.2,ink:[.09,1.22,1.6],power:1.92,reach:6.1},
   ...Array.from({length:10},(_,i)=>{const [x,n]=onHall(i*36,5.24);return {x,n,y:12.82,ink:flame,power:2.78,reach:7.55}}),
   ...clusters.map(c=>({x:c.x,n:c.n,y:c.y+.7*c.s,ink:violet,power:clamp(c.s*1.35,.6,1.8),reach:3.4})),
   ...props.filter(p=>p.lantern).map(p=>({...hang(p),ink:amber,power:2.9,reach:5.2})),
   ...braziers.map(o=>({x:o.x,n:o.n,y:o.y+1.25*o.s,ink:flame,power:3.4*o.s,reach:5.6}))
]
