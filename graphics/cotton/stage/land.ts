import {Course} from '../../src/environment/course'
import {Lanes,type Nearest} from '../../src/environment/lanes'
import {V,fbm,mix,noise,smooth} from '../../src/math'
import {Relief} from '../../src/world/relief'

// A cave with four corners. x is east, n is north, the lake lies in the middle, and the rock stands up at x = ±80 and
// n = ±50. Why it has corners is told in docs/COTTON_CAVERNS.md, and nowhere in here.
export const half={x:80,n:50,round:9}
export const start=new V(0,13,45.4),hub=new V(0,1.6,25)
export const mere={x:2,n:0,rx:24,rn:15}
export const stage={x:2,n:0,r:9.4}
/** The hill that rolls: its axis lies north to south, a good way under the ground. */
export const roll={x:-54,y:-1,r:7.5,from:-22,to:18}
/** The two rocks one steps on and off it from. The way down from the second is a jump. */
export const onTop={x:roll.x,n:-26.6},offTop={x:roll.x,n:22.4}
export const coil={x:-64,n:36,r:4.4,deck:5.6,slide:7.3,y:13}
export const shelf={y:12,edge:41.8,back:46.4,west:-50.5,east:41}
export const pond={x:36,n:35.4,r:5.4}
export const fallPool={x:4,n:36,r:5.6}
export const comb={x:39.6,n:-37.4,wide:2.55,count:8,y:2.3}
export const nod={x:60,n:5,r:10.5,y:2.4}
export const meadow={x:61,n:27.5,r:10.5,y:2.9}
export const bale={x:71,n:-12,r:4.4,y:2}
export const corner={x:-71.5,n:-6,y:1.15}
export const booth={x:8.4,n:-28.2}

type Way=[x:number,n:number,y:number]
export const descent=new Course([[0,-46,13],[-7,-45.6,12.5],[-16,-44.8,10.6],[-26,-43.2,8.1],[-33.4,-39.4,5.7],[-35,-33,3.8],[-29,-28,2.4],[-15,-26,1.7],[0,-25,1.6]] as Way[])
export const ring=new Course([[0,-25,1.6],[-14,-25.4,1.6],[-28,-23.4,1.8],[-38,-16,1.7],[-41,-4,1.6],[-41,10,1.5],[-38,21,1.6],[-30,28.4,1.8],[-16,30,1.7],[-4,28,1.5],[4,27,1.55],[12,27.6,1.5],[24,29,1.6],[36,26.4,1.7],[45,21,2.1],[48,12,2.3],[46.6,2,2.2],[41,-8,1.8],[33,-16,1.6],[24,-21.6,1.6],[12,-24.6,1.6],[0,-25,1.6]] as Way[])
export const toRoll=new Course([[-31,-22.6,1.8],[-38,-27,2.8],[-46,-29,4.8],[-54,-27.4,6.1]] as Way[])
export const behind=new Course([[-35,-32,3.4],[-45,-36.6,2.2],[-58,-37.4,1.7],[-68,-32,1.4],[-71.6,-20,1.2],[-71.4,-6,1.15],[-71,8,1.2],[-70,19,1.3]] as Way[])
export const toCoil=new Course([[-37,23,1.6],[-43,31,1.7],[-51,33,1.8]] as Way[])
export const toComb=new Course([[24,-21.6,1.6],[30,-28,1.9],[35.6,-33.4,2.2]] as Way[])
export const toNod=new Course([[48,8,2.3],[54,6,2.4],[60,5,2.4]] as Way[])
export const toMeadow=new Course([[46,20,2.1],[52,23.4,2.7],[59,26,2.9]] as Way[])
export const toBale=new Course([[62,-3,2.3],[67,-7,2.1],[70,-11,2]] as Way[])
export const toPond=new Course([[33,27.4,1.7],[35,30,1.3]] as Way[])
export const roads={descent,ring,toRoll,behind,toCoil,toComb,toNod,toMeadow,toBale,toPond}
export const lanes=new Lanes([{course:ring,half:1.5},{course:descent,half:1.5,soft:2},...[toRoll,behind,toCoil,toComb,toNod,toMeadow,toBale,toPond].map(course=>({course,half:1.2}))])
/** The stream from the great fall into the lake, and the one out of it, below the Steps into the corner. */
export const inlet=new Course([[4,38,0],[4.6,32,0],[3.4,24,0],[2,14,0],[2,6,0]] as Way[])
export const outlet=new Course([[20,-6,0],[29,-13.4,0],[38,-21,0],[47,-28,0],[58,-33,0],[67,-39,0],[76,-46,0]] as Way[])

/** How far outside of the four walls a point lies, below zero within. */
export function outside(x:number,n:number){
   const {round:r}=half,a=Math.abs(x)-half.x+r,b=Math.abs(n)-half.n+r
   return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-r
}
/** Tables of rock to climb about on: x, n, how wide, how high, and how much higher again their middle is. */
export const tables:readonly (readonly [x:number,n:number,r:number,y:number,step?:number])[]=[
   [-27,8,4.6,3.6,1.5],[-24.6,16.4,2.9,2.7],[-28,-9,3.4,2.9],[-19.6,-35.6,4.2,3.4],[-8,-36.6,2.7,2.8],[14.6,-38,4.4,3.7,1.4],[24.6,-34.4,2.7,2.9],[33.6,13.6,4.4,3.5,1.5],[28.4,6.4,2.5,2.6],[20.4,22.4,2.6,2.8],
   [-14.6,38,3.6,3.2],[-25.6,37.2,3.1,4.4],[-34.6,38.4,2.7,3],[17,37.4,3.2,3.1],[74,12.6,3.2,4.6],[73.4,3,2.6,3.4],[52,-14,3.1,3.3],[66,-23,3.4,3.7],[-73.6,-41,3.6,3.6],[-49.6,-43,3,3.4],[-74.6,24.4,2.7,3]
]
const flat=(y:number,to:number,d:number,half:number,soft:number)=>d<half?to:mix(to,y,smooth(half,half+soft,d))
const at:Nearest={distance:0,y:0,station:0}
export const shore=(x:number,n:number)=>{const u=(x-mere.x)/mere.rx,v=(n-mere.n)/mere.rn,r=Math.hypot(u,v);return (r-1)*mix(mere.rn,mere.rx,Math.abs(u)/(Math.abs(u)+Math.abs(v)+1e-6))+2.2*(noise(x*.12+7,n*.12)-.5)+1.1*(noise(x*.36,n*.36+4)-.5)}
/** Which way a wall is: how high its rock begins to stand up. */
function shape(x:number,n:number){
   const broad=fbm(x*.05+13,n*.05+4,3)-.5,fine=fbm(x*.31,n*.31,2)-.5
   let y=Math.max(.72+fine*.3,1.62+broad*2.1+fine*.34)
   // Where a place lies high on a wall the crags leave it alone.
   // Bays and buttresses first, then crags, and ribs down the whole of it.
   const c=(noise(x*.062+9,n*.062+31)-.5)*9*smooth(6,16,Math.hypot(x,n+48))*smooth(4,12,Math.hypot(x-4,n-50))+(noise(x*.17+9,n*.17+31)-.5)*4.4+(noise(x*.43+2,n*.43)-.5)*2.1,e=outside(x,n)+c
   const lift=smooth(-9,-1,e);y+=lift*(.9+1.3*broad)
   const wall=(e:number)=>(9+6*noise(x*.09+50,n*.09))*smooth(0,2.3+1.6*noise(x*.13,n*.13+4),e)+1.6*smooth(2.2,4.0,e)+34*smooth(3.4+1.8*noise(x*.2,n*.2+8),10.4,e)+fine*1.6*smooth(0,2,e)
   if(e>0)y+=wall(e)
   const s=shore(x,n)
   if(s<7){
      const near=smooth(7,1.2,s);y=mix(y,.72+fine*.3+.2*broad,near*.8)
      const lie=1.3+1.9*smooth(.4,.7,noise(x*.13+70,n*.13+19))
      if(s<lie)y=Math.min(y,s<0?-.32-2.7*smooth(0,-7,s)+broad*.6*smooth(-2,-6,s):mix(-.32,.72,smooth(0,lie,s)))
      // The bed is level where the round stone lies.
      y=flat(y,-3,Math.hypot(x-stage.x,n-stage.n),stage.r+.6,2.4)
   }
   for(const [v,w] of [[inlet,2.4],[outlet,2.1]] as const){const p=v.near(x,n);if(p.distance<8)y=Math.min(y,mix(-1.35,Math.max(y,.35),smooth(w-.6,w+2.0,p.distance+fine*1.5+broad)))}
   const pool=Math.hypot(x-fallPool.x,n-fallPool.n)
   if(pool<fallPool.r+4&&n<shelf.edge-1)y=Math.min(y,mix(-1.9,y,smooth(fallPool.r-1.2,fallPool.r+1.7,pool+fine*1.6)))
   const frogs=Math.hypot(x-pond.x,n-pond.n)
   if(frogs<pond.r+4)y=Math.min(y,mix(-1.5,Math.max(y,.4),smooth(pond.r-1.1,pond.r+1.4,frogs+fine*1.3)))
   // The shelf along the north wall: sheer below, behind the fall, from the frogs to the Coil.
   const edge=shelf.edge+1.3*(noise(x*.21+5,3)-.5)+.6*(noise(x*.7,9)-.5),along=Math.min(x-shelf.west,shelf.east-x)
   if(n>edge-3.5){
      const face=smooth(edge-1.5-1.2*noise(x*.33,n*.2+2),edge,n)*smooth(-1.4,.2,along)
      // Above it the rock stands up again, further back.
      const over=shelf.back+1.0*(noise(x*.3+20,1)-.5),high=shelf.y+fine*.22+22*smooth(over,over+4.2,n)
      y=mix(Math.min(y,e>0?y:3.6),high,face)
      // Beside the shelf the wall is as sheer as everywhere.
   }
   // The bed of the rolling hill: a long trough, full of water.
   const u=Math.abs(x-roll.x),v=Math.max(roll.from-1.2-n,n-roll.to-1.2)
   if(u<13&&v<5){const d=Math.max(u-8.15,v);y=Math.min(y,mix(-3.2,Math.max(y,1.25),smooth(-.35,.5,d+fine*.3)))}
   for(const [a,b,r,h,more=0] of tables){
      const d=Math.hypot(x-a,n-b);if(d>r+2.4)continue
      const worn=d+1.5*(noise(x*.55+a,n*.55+b)-.5)+.5*(noise(x*1.5+b,n*1.5)-.5)
      y=mix(Math.max(y,h+fine*.2+more*smooth(r*.52+.35,r*.52-.25,worn+.3)),y,smooth(r-.25,r+.55,worn))
   }
   // Places to be.
   y=flat(y,start.y,Math.hypot(x-start.x,(n+45.8)*1.05)+fine*1.6,4.4,mix(1.5,4,smooth(-48,-44,-Math.abs(n+46))))
   y=flat(y,hub.y,Math.hypot(x*.8,n+26),6.4,4)
   y=flat(y,nod.y+.4*broad,Math.hypot(x-nod.x,n-nod.n),nod.r,5)
   y=flat(y,meadow.y+.9*(1-Math.min(1,Math.hypot(x-meadow.x,n-meadow.n)/meadow.r)**2),Math.hypot(x-meadow.x,n-meadow.n),meadow.r,5)
   y=flat(y,bale.y,Math.hypot(x-bale.x,n-bale.n),bale.r+1.2,3)
   y=flat(y,corner.y,Math.hypot((x-corner.x)*1.3,(n-corner.n)*.7),5.4,3)
   y=flat(y,roll.y+roll.r-.42,Math.max(Math.abs(x-roll.x)-3.1,Math.abs(n+25.6)-3.62)+fine*.12,.1,.45)
   y=flat(y,roll.y+roll.r-.42,Math.max(Math.abs(x-roll.x)-3.1,Math.abs(n-21.5)-3.52)+fine*.12,.1,.45)
   y=flat(y,1.75,Math.hypot(x-coil.x,n-coil.n),coil.slide+2.4,2.6)
   // Under the big keys it is hollow, or they would not sing.
   {const a=comb.x+comb.wide*comb.count/2,d=Math.max(Math.abs(x-a)-comb.wide*comb.count/2-.1,Math.abs(n+37.2)-4.9);y=flat(y,.62,d+fine*.4,.1,.9)}
   y=flat(y,comb.y,Math.max(Math.abs(x-36.4)-2.9,Math.abs(n+36.2)-3.4)+fine*.3,.1,1.4)
   const l=lanes.at(x,n,at)
   // Over the two streams the road is a bridge.
   if(l.lane&&!(l.lane.course===ring&&(inlet.near(x,n).distance<3.4||outlet.near(x,n).distance<3.2)))y=flat(y,l.y,l.distance+fine*.5,.1,l.lane.soft??2.4)
   return y
}
export const relief=new Relief(shape,[[-98,1.6],[-90,.62],[90,1.6],[98,1.6]],[[-68,1.6],[-60,.62],[60,1.6],[68,1.6]])
export const ground=(x:number,n:number)=>relief.at(x,n)
/** Above zero where nobody is meant to walk. The rock itself stops him; this is for whoever comes by air. */
export const beyond=(x:number,n:number,y:number)=>y>30?1:Math.max(0,outside(x,n)-2.4)
export const clear=(x:number,n:number)=>Math.min(lanes.at(x,n).distance,Math.hypot(x-nod.x,n-nod.n)-11.6,Math.hypot(x-meadow.x,n-meadow.n)-9.8,Math.hypot(x-bale.x,n-bale.n)-bale.r,Math.hypot(x,n+45.8)-4.2,Math.hypot(x-coil.x,n-coil.n)-coil.slide-1.8,Math.max(Math.abs(x-roll.x)-9.4,roll.from-7-n,n-roll.to-8),Math.max(comb.x-6.5-x,x-62,-41-n,n+20))
