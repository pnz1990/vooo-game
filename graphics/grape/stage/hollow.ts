import * as T from 'three'
import {loft} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {cavern,depthIn,type Cavern} from '../../src/environment/cavern'
import {hollowLog} from '../../src/environment/logs'
import {Mason} from '../../src/environment/masonry'
import {unseen} from '../../src/environment/plate'
import {stoneRing} from '../../src/environment/ringstones'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {Relief} from '../../src/world/relief'

// Inside the hill. A hall behind the temple door, a stair that goes down through
// its floor, and below it a cave as wide as the back it lies in: a landing, a
// lake as warm as a bath, a ledge along the wall, and an island in the dark
// under the stair with somebody's fire on it.
export const crestY=13
export const well={half:1.5,n0:-1.9,n1:3.35}
export const landing={y:7.2,n0:-2.6,n1:-5.25,half:3.05}
export const isle={y:1,n:2.0,rx:6.5,rn:6.1}
/** Where the light comes from, close to the ground: that is why it makes giants. */
export const hearth=new V(0,1.24,-1.35)
export const den=new V(0,1.22,-.02)
export const drum={n:5.35,r:1.72,y:1.16}
export const walls:Cavern={x:0,n:0,ax:12.1,an:8.8,foot:-2.3,spring:7.6,top:11.5,seed:3,
   gap:(x,y,n)=>y>10.2&&Math.abs(x)<well.half+.62&&n>well.n0-.62&&n<well.n1+.62,
   // The south wall is smooth: it is what the shadow falls on.
   rough:a=>1-.80*smooth(.80,.45,Math.abs(a-1.5*Math.PI)/1.5)}
export const inWell=(x:number,n:number)=>Math.abs(x)<well.half&&n>well.n0&&n<well.n1
export const inside=(x:number,n:number)=>depthIn(walls,x,n)<.985
const floorAt=(x:number,n:number)=>{
   const e=Math.hypot(x/isle.rx,(n-isle.n)/isle.rn)+(noise(x*.6+3,n*.6)-.5)*.10+(noise(x*1.9,n*1.9+4)-.5)*.04
   return mix(isle.y,-1.9,smooth(1,1.27,e))+(noise(x*1.3,n*1.3)-.5)*.10*smooth(.5,.8,e)
}
export const bed=new Relief(floorAt,[[-12.6,.36],[12.6,.36]],[[-9.2,.36],[9.2,.36]])
/** The floor of the cave for whoever is in it, and nothing for everybody else. */
export function below(x:number,n:number,y:number,roof:number){
   if(inWell(x,n))return bed.at(x,n)
   return y<roof-.62&&inside(x,n)?bed.at(x,n):undefined
}
// ------------------------------------------------------------ what one walks on
export interface Ledge{x:number;n:number;y:number;rx:number;rn:number;yaw:number}
const along=(a:number,inset:number,y:number,rx:number,rn=.86):Ledge=>{const c=Math.cos(a),s=Math.sin(a),x=c*(walls.ax-inset),n=s*(walls.an-inset);return {x,n,y,rx,rn,yaw:Math.atan2(c/walls.ax,s/walls.an)}}
const deg=Math.PI/180
/** The stump of a pillar beside the landing, the first step to the west. */
export const post:Ledge={x:-5.15,n:-4.3,y:6.72,rx:.92,rn:.92,yaw:.3}
/** From the landing round to the west, along under the shadow, and down again in the east. */
export const steps:Ledge[]=[post,along(218*deg,1.9,6.4,1.35,1.15),along(233*deg,1.35,5.05,1.25,1.0)]
export const shelf:Ledge[]=[246,255,264,273,282,291].map((a,i)=>along(a*deg,1.32,3.72+.05*(i%2),1.06,.90))
export const down:Ledge[]=[along(306*deg,1.45,3.2,1.15,.95),along(326*deg,1.9,2.75,1.2,1.05),along(351*deg,2.6,2.3,1.3,1.2)]
/** A broken pillar in the east. With two jumps one looks at it, with three one stands on it. */
export const stump={x:8.9,n:2.3,y:5.35,r:.95}
export const pillars=[[-2.85,-3.95,6.5,.50],[2.85,-3.95,6.5,.50],[-2.2,2.0,10.3,.44],[2.2,2.0,10.3,.44]] as const
function slab(m:Mason,o:Ledge,deep=.42){
   m.block(new V(o.x,o.y-deep/2,-o.n),new V(o.rx,deep/2,o.rn),{yaw:o.yaw+m.r(-.03,.03),round:.10,chip:1.2,cells:4})
   // What holds it: a corbel that goes back into the wall.
   const out=new V(Math.sin(o.yaw),0,-Math.cos(o.yaw))
   m.block(new V(o.x,o.y-deep-.26,-o.n).addScaledVector(out,.42),new V(o.rx*.62,.30,o.rn*.62),{yaw:o.yaw,round:.10,cells:2})
}
export function hollowStones(m:Mason){
   const y=crestY
   // The rim of the opening, and the walls between the hall and the vault below.
   const lip=1.66,deep=.86,off=deep/2+.02
   for(const s of [-1,1])m.wall(new V(s*(well.half+off),y-lip,-well.n0+deep),new V(s*(well.half+off),y-lip,-well.n1-deep),lip+.06,deep,{course:.8,wide:1.2,round:.05})
   for(const [n,s] of [[well.n0,1],[well.n1,-1]] as const)m.wall(new V(-well.half,y-lip,-n+s*off),new V(well.half,y-lip,-n+s*off),lip+.06,deep,{course:.8,wide:1.0,round:.05})
   // The stair, on two stringers.
   const foot=new V(0,landing.y,-landing.n0),head=new V(0,y,-(well.n1-.18))
   m.stair(foot,head,1.36,{rise:.245})
   const mid=foot.clone().lerp(head,.5),long=foot.distanceTo(head),tip=Math.atan2(head.y-foot.y,Math.abs(head.z-foot.z))
   for(const s of [-1,1])m.block(new V(s*1.18,mid.y-.86,mid.z),new V(.17,.26,long/2+.25),{tip,round:.07,cells:8})
   // The landing at the end of it: one big slab, with a kerb left and right.
   const n=(landing.n0+landing.n1)/2,half=(landing.n0-landing.n1)/2
   for(const i of [-1,0,1])for(const j of [-1,1])m.block(new V(i*landing.half*2/3,landing.y-.24,-(n+j*half/2)),new V(landing.half/3-.008,.24,half/2-.008),{round:.05,cells:4,yaw:m.r(-.006,.006)})
   m.block(new V(0,landing.y-.62,-n),new V(landing.half-.14,.18,half-.14),{round:.08,cells:8,band:[.12,.88]})
   for(const s of [-1,1])m.block(new V(s*(landing.half-.12),landing.y+.15,-n-.1),new V(.13,.17,half*.72),{round:.05,cells:4})
   for(const [x,at,top,r] of pillars)m.column(new V(x,-.3+(Math.abs(at-isle.n)<4?1:0),-at),r,top+.3-(Math.abs(at-isle.n)<4?1:0),{turn:x})
   for(const o of [...steps,...shelf,...down])if(o!==post)slab(m,o)
   for(const {x,n,y,r,turn} of [{...post,r:.88,turn:.3},{...stump,turn:.2}]){
      m.column(new V(x,-1.9,-n),r*.84,y+1.75,{capital:true,flutes:18,turn})
      m.block(new V(x,y-.14,-n),new V(r,.16,r),{round:.08,cells:4,yaw:turn})
   }
   // Round the fire, and what has come down in the course of time.
   const r=rng(19)
   for(let i=0;i<9;i++){const a=TAU*i/9+.2;if(Math.abs(wrapTo(a-Math.PI/2))<.35)continue;m.block(new V(hearth.x+Math.cos(a)*.50,1.06,hearth.z-Math.sin(a)*.50),new V(r(.10,.15),r(.08,.12),r(.09,.13)),{yaw:r(0,3),tip:r(-.3,.3),round:.05,cells:2})}
   m.rubble(-4.6,.96,-3.4,1.2,5);m.rubble(4.9,.96,-.4,1.1,4);m.rubble(-4.2,.96,.9,.8,3)
   // The stone Zilly stands on to be taller.
   m.block(new V(den.x,1.08,den.z),new V(.40,.14,.30),{round:.06,cells:3,yaw:.1})
}
const wrapTo=(a:number)=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI
/** Under the slabs of the landing: one plate for the feet, so that no crack counts. */
export function hollowPlates(){
   const g=new T.Group(),plate=(x:number,y:number,n:number,rx:number,rn:number)=>{const m=new T.Mesh(new T.BoxGeometry(rx*2,.1,rn*2),unseen());m.position.set(x,y-.05,-n);m.name='Plate';m.castShadow=m.receiveShadow=false;g.add(m)}
   plate(0,landing.y-.004,(landing.n0+landing.n1)/2,landing.half-.03,(landing.n0-landing.n1)/2-.02)
   // The hall upstairs is paved with slabs that do not quite meet.
   return g
}
// ------------------------------------------------------------------ the drum
/** A skin as big as a room is stretched over the place where one feels it best. */
export function drumSkin(){
   const b=new Draft(),rows=16,cols=72,p=new V(),c=new T.Color(),{r,y,n}=drum
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const f=j/rows,a=TAU*(i%cols)/cols;p.set(Math.cos(a)*r*f,y-.05*(1-f*f),-n+Math.sin(a)*r*f);c.setRGB(1,1,1);b.point(p,c,a/TAU,f,1,f,0)}
   b.join(0,cols,rows,true)
   return b
}
export function drumFrame(m:Draft){stoneRing(m,{inner:drum.r-.04,outer:drum.r+.46,stones:15,deep:.5,seed:8,ragged:.05})}
/** Pegs and ropes that keep the skin tight. */
export function drumRopes(b:Draft){
   const {r,y,n}=drum,rope=new T.Color(0xc9a46a),peg=0x7a5236
   for(let i=0;i<20;i++){
      const a=TAU*i/20,at=(d:number,h:number,q=a)=>new V(Math.cos(q)*d,y+h,-n+Math.sin(q)*d)
      loft(b,[[-.10,0,0],[-.10,.035,.035],[.10,.045,.045],[.13,.052,.052],[.15,.03,.03],[.15,0,0]],peg,{origin:at(r+.20,.04),segments:10,steps:1})
      sweep(b,[ring(at(r-.10,-.005),.016),ring(at(r+.05,.055),.018),ring(at(r+.20,.09),.016)],rope,{sides:6,divisions:6})
      sweep(b,[ring(at(r+.20,.09),.014),ring(at(r+.11,.05,a+TAU/40),.014),ring(at(r+.20,.09,a+TAU/20),.014)],rope,{sides:6,divisions:6})
   }
}
/** What lies about where a child lives: a hollow log to roar into, a bed of leaves. */
export function denWood(b:Draft){hollowLog(b,new V(-2.55,1.27,-.55),new V(-1.42,1.33,-.95),{radius:.27,thick:.06,seed:4,tone:0x86604c})}
export {cavern,clamp}
