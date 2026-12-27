import {Course} from '../../src/environment/course'
import {Lanes,type Nearest} from '../../src/environment/lanes'
import {V,clamp,fbm,mix,noise,profile,smooth} from '../../src/math'
import {Relief} from '../../src/world/relief'

// A round lake with a hill in it, a road all the way round, and the jungle
// standing on a bank behind. x is east, n is north, the hill is in the middle.
const deg=180/Math.PI
export const bearingOf=(x:number,n:number)=>Math.atan2(x,n)
export const shoreAt=(b:number)=>43.4+2.4*Math.sin(2*b+.7)+1.5*Math.sin(5*b+1.1)+.8*Math.sin(9*b+2)
// Where the bank begins, by compass bearing, and how high it is.
const banks=[[-10,63,15],[0,63.5,15],[10,64,15],[26,75,14],[42,90,15],[62,92,16],[80,91,16],[98,88,15],[112,82,14],[122,89,14],[150,89,13],[163,78,14],[172,74,14],[180,73,14],[190,75,14],[205,85,14],[222,90,14],[238,88,14],[252,81,15],
   [262,82,16],[270,82.2,16],[279,82,16],[292,85,15],[314,92,15],[332,84,15],[350,63,15],[360,63.5,15],[370,64,15]]
const compass=(b:number)=>(b*deg+360)%360
export const bankAt=(b:number)=>profile(banks,compass(b),1)
const riseAt=(b:number)=>profile(banks,compass(b),2)

type Way=[x:number,n:number,y:number]
export const start=new V(4,9,84),hub=new V(0,1.3,50)
export const pool={x:-76.5,n:-1,r:6.6}
export const court={x:73,n:8,r:12.4,y:2.3}
/** Where Moss has put up the stall, by the road at the landing. */
export const booth={x:9.6,n:-54.2}
export const shrine={x:8,n:71,r:4.6,y:9.6}
export const village={x:-50,n:50,r:13,y:2.1}
export const dell={x:-49,n:-55,r:12,y:1.05}
export const terraces={from:62.5,deep:4.7,step:1.5,count:5,mid:134,wide:24}
/** The walls of the terraces are built of whole blocks: from so many degrees before the middle to so many behind it. */
export const walled=Array.from({length:terraces.count},(_,k)=>{
   const near=terraces.wide-5.4,block=1.9/(terraces.from+terraces.deep*k)*180/Math.PI
   return {near,block,far:Math.ceil(2*near/block-1e-6)*block-near}
})
// ------------------------------------------------------------ all its ways
export const descent=new Course([[4,-86,9],[4,-81,9],[1,-77,8.4],[-4,-73.4,6.9],[-6.4,-68.5,5],[-4.6,-63,3],[-1,-57,1.7],[0,-50,1.3]] as Way[])
export const ring=new Course([[0,-50,1.3],[-10,-51,1.3],[-23,-51,1.3],[-36,-46.5,1.3],[-46.5,-36,1.4],[-52.5,-23,1.5],[-56.5,-11,1.5],[-57.5,-4,1.55],[-57.5,4,1.5],[-56,16,1.4],[-52,29,1.6],[-45,40,2],[-34,48,1.9],[-21,53.5,1.6],[-7,56.6,1.5],[8,58.4,1.5],[22,56.5,1.5],[34,50.5,1.5],[44,41.5,1.6],[51,31,1.7],[55,19,1.8],[56.5,6,1.7],[55.5,-8,1.5],[52,-21,1.4],[45,-33,1.4],[35,-42.5,1.4],[23,-48.6,1.3],[11,-50.4,1.3],[0,-50,1.3]] as Way[])
export const causeway=new Course([[0,-50,1.3],[0,-46,1.2],[0,-42,1.05]] as Way[])
export const falls=new Course([[-57.5,3.4,1.5],[-63,6.2,1.7],[-68,9.4,2.3],[-73.4,11.2,3.4],[-78.4,10.4,5],[-82.6,6.6,6.3]] as Way[])
export const toCourt=new Course([[56.5,7,1.7],[62,7.6,2],[70,8,2.3]] as Way[])
export const toVillage=new Course([[-45,40,2],[-48,45,2.1],[-50,50,2.1]] as Way[])
export const toDell=new Course([[-36,-46.5,1.3],[-42,-50.5,1.15],[-49,-55,1.05]] as Way[])
export const toShrine=new Course([[8,58.4,1.5],[8,61,1.6]] as Way[])
// To the foot of the first stairs, and no further: the terraces are built, not trodden.
export const vineyard=new Course([[45,-33,1.4],[45.6,-35.4,1.5],[46.6,-37.7,1.6]] as Way[])
export const grove=new Course([[51,31,1.7],[56,33.5,1.9],[62,37,2.1],[66,43,2.2]] as Way[])
export const roads={descent,ring,causeway,falls,toCourt,toVillage,toDell,toShrine,vineyard,grove}
export const lanes=new Lanes([{course:ring,half:1.55},{course:descent,half:1.4,soft:3.4},{course:causeway,half:1.9},...[falls,toCourt,toVillage,toDell,toShrine,vineyard,grove].map(course=>({course,half:1.25}))])
// The little river from the falls into the lake.
export const river=new Course([[-80,-1,0],[-72,-1.4,0],[-64,-3.4,0],[-57.5,-4,0],[-50,-3.2,0],[-42,-4.4,0]] as Way[])
// She lies in the lake with her head on the north bank and her tail in the
// south-west. Under the water both are nothing but a pale line.
export const neck=new Course([[19,1,3],[28.5,5.5,.2],[34,14,-.55],[33.6,24,-.5],[27.6,33,-.45],[18.6,39.6,.2],[11.6,43,2]] as Way[])
export const tail=new Course([[-20,-3,3],[-28,-6.4,.1],[-33.6,-14.4,-.5],[-33.4,-24,-.5],[-28,-32,-.5],[-20.4,-37.8,-.45],[-13,-42,-.2],[-9,-46.4,.4]] as Way[])
const thick=(s:number,l:number,a:number,b:number)=>mix(a,b,clamp(s/l))

const flat=(y:number,to:number,d:number,half:number,soft:number)=>d<half?to:mix(to,y,smooth(half,half+soft,d))
const at:Nearest={distance:0,y:0,station:0}
// Along the water no bank runs like a kerb: small bays and points, and by turns a steep edge and a flat beach.
// The land does not reach further out than to where the water lilies begin.
const bay=(x:number,n:number)=>Math.min(.9,2.9*(noise(x*.17+31,n*.17+7)-.5)+1.6*(noise(x*.43+3,n*.43+51)-.5))
function shape(x:number,n:number,bays=false){
   const r=Math.hypot(x,n),b=bearingOf(x,n),d0=r-shoreAt(b),worn=bays?smooth(5,2.2,Math.abs(d0)):0,d=d0+(worn&&worn*bay(x,n)),lie=1.5+(worn&&worn*2.3*smooth(.42,.68,noise(x*.13+77,n*.13+19)))
   const broad=fbm(x*.055+3,n*.055+9,3)-.5,fine=fbm(x*.31,n*.31,2)-.5
   let y:number
   if(d<0){
      y=-.32-3.4*smooth(0,-12,d)+broad*.9*smooth(-2,-9,d)
      // Both are round on top, and silt and weed lie on them: neither has an edge like a kerb.
      const silt=fine*2.6+broad*1.2,back=(top:number,half:number,d:number)=>mix(top-.62*Math.min(1.2,d/half)**2,-4,smooth(half*.55,half*1.6,d+silt))
      const a=neck.near(x,n)
      y=Math.max(y,back(a.y,thick(a.station,neck.length,3.6,2.4),a.distance))
      const t=tail.near(x,n)
      y=Math.max(y,back(t.y,thick(t.station,tail.length,3.3,1.1),t.distance))
   }else y=mix(-.32,.62,smooth(0,lie,d))+.7*smooth(1.6,8,d)+(broad*1.9+.12)*smooth(2.5,14,d)*(broad>0?1:.34)+fine*.34*smooth(2.5,9,d)
   // The bank: rock below, a mossy shelf, rock again, and the forest on top.
   // Round the compass without a seam in the south.
   const ex=x/(r||1),en=n/(r||1)
   const crag=(noise(ex*31+40,en*31+r*.05)-.5)*3.2+(noise(ex*77+90,en*77+r*.21)-.5)*1.5,c=bankAt(b)+crag,e=r-c
   if(e>-3){
      const high=riseAt(b)*(.86+.34*noise(ex*7+9,en*7)),shelf=.40+.16*noise(ex*13+20,en*13)
      y+=high*(shelf*smooth(0,2.7,e)+(1-shelf)*smooth(4.6+2*noise(ex*19+30,en*19),9.4,e))+1.4*fine*smooth(0,6,e)+2.4*broad*smooth(6,16,e)
   }
   // The terraces of the vineyard, in the south-east.
   const turn=((compass(b)-terraces.mid+540)%360)-180,side=Math.abs(turn),wide=smooth(terraces.wide,terraces.wide-5,side)
   if(wide>0&&r>terraces.from-6){
      const f=(r-terraces.from)/terraces.deep,k=clamp(Math.floor(f),0,terraces.count-1)
      // Behind a wall the ground makes a step. Where the wall ends, it lies down into a slope.
      const wall=walled[k],lies=smooth(-.15,2.2,side-(turn<0?wall.near:wall.far)),level=f<0?1.6:1.6+terraces.step*(k+(f<terraces.count?smooth(mix(.165,.02,lies),mix(.18,.96,lies),f-k):1))
      y=mix(y,Math.min(level,1.6+terraces.step*terraces.count)+fine*.12+(f>terraces.count+.5?smooth(0,3,f-terraces.count-.5)*(5+7*broad)+fine*2:0)
         // Above the topmost row the rock closes the valley, as it does everywhere.
         +(7.4+2*broad)*smooth(.6,1.16,f-terraces.count+crag*.07+1.7*(1-wide)),wide)
      // Beside them both kinds of ground run out gently into each other: a face of its own closes the gap.
      y+=3.4*clamp(wide*(1-wide)*5.5)*smooth(.5,1.8,e)
   }
   // Water comes down in the west.
   const v=river.near(x,n)
   if(v.distance<9)y=Math.min(y,mix(-1.75,y,smooth(2.3,5.2,v.distance+fine*1.4)))
   const p=Math.hypot(x-pool.x,n-pool.n)
   if(p<pool.r+5)y=x<pool.x-pool.r*.78?y:Math.min(y,mix(-2.3,y,smooth(pool.r-1.4,pool.r+1.6,p+fine*1.6)))
   // Behind the falls: a sheer wall, and a shelf halfway up it.
   const g=Math.abs(n+.6)-6.4+fine*1.2
   if(x<-76&&g<4){
      const wall=x<-84.6+fine*.8?14.2+fine:x<-81.4+fine*.5?6.3:x<-80.6?mix(-2,6.3,smooth(-80.6,-81.4,x)):y
      y=mix(wall,y,smooth(0,4,g))
      if(x<-84.6&&g<0)y=Math.min(y,13.4+smooth(2.6,4.4,Math.abs(n+1)+fine)*1.4)
   }
   // Where a place lies up on the bank, the bank round it would be open: shoulders of rock stand there.
   const k=clamp((n+85)/14),off=Math.hypot(x-4-3*k,n+85-14*k)-6.4-1.5*k,temple=Math.hypot(x-shrine.x,n-shrine.n),fall=Math.hypot(x+80,n)
   const shoulder=(d:number,near:number)=>smooth(-.7,.7,d+.5*fine)*near
   if(e>.5)y+=4.4*smooth(.5,2.6,e)*smooth(15,11,y)*Math.max(shoulder(off,smooth(24,17,Math.hypot(x-4,n+80))),shoulder(temple-8.4,smooth(19,13,temple)),shoulder(fall-9.6,smooth(21,15,fall)))
   // Places to be.
   // Down to the lake it is gentle, beside the road and behind him the rock stands up at once.
   y=flat(y,start.y,Math.hypot(x-4,(n+85.4)*.92)+fine*2,4.9,mix(1.7,4.6,smooth(-86.5,-83,n)*smooth(-.4,-2.4,off)))
   y=flat(y,hub.y,Math.hypot(x*.86,n+51),7.4,4)
   y=flat(y,court.y,Math.hypot(x-court.x,n-court.n),court.r,3.4)
   y=flat(y,shrine.y,Math.hypot(x-shrine.x,n-shrine.n)+fine*1.4,shrine.r,1.5)
   y=flat(y,village.y+.5*broad,Math.hypot(x-village.x,n-village.n),village.r,6)
   y=flat(y,dell.y+1.1*Math.pow(clamp(Math.hypot(x-dell.x,n-dell.n)/dell.r),2),Math.hypot(x-dell.x,n-dell.n),dell.r,5)
   const l=lanes.at(x,n,at)
   // A log lies across the river, and the road runs over that.
   if(l.lane&&!(x<-46&&v.distance<4.4&&l.lane.course===ring))y=flat(y,l.y,l.distance+fine*.5,.1,l.lane.soft??2.5)
   return y
}
export const relief=new Relief(shape,[[-118,1.5],[-92,.62],[92,1.5],[118,1.5]],[[-118,1.5],[-96,.62],[90,1.5],[118,1.5]])
export const ground=(x:number,n:number)=>relief.at(x,n)
/** For the dice in flora.ts, never to stand something on. */
export const sown=(x:number,n:number)=>relief.at(x,n,.55)
// Where the rock stands up, as seen from a place in the middle, by bearing. With
// enough patience one can hop up any slope: so the end of the valley lies in
// the face of the rock itself, where he can see what it is that stops him.
function faces(cx:number,cn:number,from:(b:number)=>number,far:(b:number)=>number){
   const many=1080,list=new Float32Array(many+1)
   for(let i=0;i<=many;i++){
      const b=i/many*Math.PI*2,X=Math.sin(b),N=Math.cos(b),end=far(b),high=(r:number)=>ground(cx+X*r,cn+N*r);let r=from(b)
      // Too steep for his feet, and taller than a step.
      while(r<end&&(high(r+.17)-high(r)<.3||high(r+.8)-high(r)<1.2))r+=.06
      list[i]=Math.min(r+.4,end)
   }
   return (x:number,n:number)=>{const f=(Math.atan2(x-cx,n-cn)/Math.PI/2+1)%1*many,i=Math.floor(f);return Math.hypot(x-cx,n-cn)-mix(list[i],list[i+1],f-i)}
}
let rim:undefined|Record<'valley'|'ledge'|'shrine',(x:number,n:number)=>number>
const rims=()=>rim??={valley:faces(0,0,b=>Math.max(bankAt(b)-4,Math.abs((compass(b)-terraces.mid+540)%360-180)<terraces.wide?terraces.from+terraces.deep*(terraces.count-1)+1.2:0),b=>bankAt(b)+6.4),ledge:faces(4,-85,()=>3,()=>8.6),shrine:faces(shrine.x,shrine.n,()=>shrine.r,()=>10)}
/** Above zero where nobody is meant to walk: on the bank behind the island, and the more so the further out. */
export function beyond(x:number,n:number,y:number){
   if(Math.hypot(x,n)<bankAt(bearingOf(x,n))-4.2||y>13.5&&Math.hypot(x-70,n-32)<34)return 0
   const {valley,ledge,shrine:temple}=rims(),e=valley(x,n)
   if(e<0)return 0
   // From the ledge one may hop down to the lake wherever one likes, not only by the road.
   const k=clamp((n+85)/14)
   const near=Math.min(Math.hypot(x-4-3*k,n+85-14*k)-6.4-1.5*k,ledge(x,n),temple(x,n),Math.hypot(x+80,n)-9.8,Math.hypot(x-court.x,n-court.n)-court.r-1.5)
   // Whoever climbs down from such a place gets past the corner of the rock.
   return Math.max(0,Math.min(e-1.3*smooth(2.4,.6,near),near,lanes.at(x,n,at).distance-3.6))
}
// Along this border the rock has to stand up before his nose: nobody may come to a stop on a slope at something that
// cannot be seen. Where it did not by itself there is a low shoulder: x, n, how high its top is.
const shoulders=[
   [14.3,-74.3,9.2],[12.8,-79.9,12.5],[-3,-86.1,11.6],[-16.7,-74.5,2.9],[-37.3,-78.1,3.3],[-42.7,-76.2,3.3],[-46.6,-75.4,2.6],[-53,-73.9,3.8],[-54.8,-72.9,3.2],
   [42.3,-79.1,10.9],[52.3,-73.4,10.4],[53.8,70.9,3],[15.9,70.4,10.5],[-79.6,31.5,3.4],[-78.7,34.5,3.4]
] as const
rims()
// The bays come after everything is sown, so that no plant moves for them.
relief.amend((y,x,n)=>{if(Math.abs(Math.hypot(x,n)-shoreAt(bearingOf(x,n)))<5)y=shape(x,n,true);for(const [u,v,top] of shoulders){const d=Math.hypot(x-u,n-v);if(d<1.3&&top>y)y=mix(y,top,smooth(1.3,.6,d))}return y})
