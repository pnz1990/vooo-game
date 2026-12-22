import * as T from 'three'
import {V,TAU,clamp,fbm,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {humus} from '../render/ground'
import {grainwood,hearth,honey,wakeful} from '../render/wood'
import {lantern} from './crafts'
import {sheer} from '../render/shy'
import {about,aloft,core,gullet,crown,floorY,gaps,gapOf,ground,inGap,scales,seat,shelves,sill,through,turn,vent,wayOf,within,type Gap,type Shelf} from './heartwood'
import {flowering,sprouts} from './sprouts'
import {brink,edge,lining,outward} from './timber'

// The inside of the great tree: a nave forty metres high, with walls of
// fluted heartwood. Everything here stands still.
type Dice=ReturnType<typeof rng>
const rad=Math.PI/180,mean=7.7,tour=TAU*mean
const honeyed=0xf0a83c,oak=0xa87a52,umber=0x7a5742
// ------------------------------------------------------------------- grain
// Knots where a bough once was: bearing, height, size.
export const knots:[number,number,number][]=[[24,58.5,.8],[352,66.5,1.05],[74,63.8,.9],[118,72.5,.75],[142,75.6,.9],[256,69.4,.8],[232,57,1],[262,77,1.1],[60,81.5,.9],[336,79.4,1.2],[8,75.2,.7],[204,73,.8],[96,51.2,.9],[248,50.8,1.1],[160,55.6,.7]]
const stones=[...gaps.map(o=>({deg:o.deg,y:o.y,a:o.half+.5,tall:o.tall/o.half})),...knots.map(([deg,y,a])=>({deg,y,a,tall:1.25}))]
// How far round the wall a fibre is, in metres. It leans a little on its way
// up, and flows round whatever stands in its way.
export function grain(deg:number,y:number){
   const a=deg*rad
   let s=a*mean+.11*(y-46.6)+.34*Math.sin(3*a+1.3+y*.05)+.2*Math.sin(5*a-y*.08)
   for(const o of stones){
      const du=turn(o.deg,deg)*rad*mean,dv=(y-o.y)/o.tall,q=du*du+dv*dv
      if(q<o.a*o.a*14)s-=o.a*o.a*du/(q+.3*o.a*o.a)*smooth(o.a*o.a*14,o.a*o.a*5,q)
   }
   return s
}
const half=(f:number)=>Math.sqrt(Math.max(0,1-(2*(f-Math.floor(f))-1)**2))
// 0 in a groove, 1 on the back of a flute: the big ones and the small ones.
export function flute(deg:number,y:number):[number,number,number]{
   const s=grain(deg,y)/tour,k=s*25,i=Math.floor(k)
   return [half(k),half(s*75+.4*Math.sin(i*2.3)),.5+.5*Math.sin(i*7.13)]
}
const clear=(deg:number,y:number)=>{let k=1;for(const o of gaps)if(Math.abs(y-o.y)<o.tall*2.6&&Math.abs(turn(o.deg,deg))<24)k=Math.min(k,smooth(1.02,1.75,through(o,deg,y)));return k}
export function skinAt(deg:number,y:number){
   const [a,b,h]=flute(deg,y),k=clear(deg,y),big=mix(.32,.62,smooth(53,46.5,y))+.12*smooth(78,86,y)
   let r=core(deg,y)+.34-(big*a*(.72+.5*h)+.085*b)*k-.3*(1-k)
   for(const [d,q,w] of knots){const u=Math.hypot(turn(d,deg)*rad*mean,(y-q)/1.25)/w;if(u<1.6)r-=.34*w*(smooth(1.55,1,u)-1.5*smooth(.82,.1,u))}
   return r
}
function wall(b:Draft){
   const c=new T.Color(),lo=new T.Color(.80,.74,.80),mid=new T.Color(1.02,.98,.9),top=new T.Color(1.16,1.06,1.0)
   lining(b,250,196,(deg,y,out)=>{const [x,n]=about(deg,skinAt(deg,y),y);out.set(x,y,-n)},(deg,y,p)=>{
      const [a,f,h]=flute(deg,y),k=clear(deg,y),f1=smooth(46,58,y),f2=smooth(60,82,y)
      let pit=0
      for(const [d,q,w] of knots){const u=Math.hypot(turn(d,deg)*rad*mean,(y-q)/1.25)/w;pit=Math.max(pit,smooth(.8,.25,u))}
      c.copy(lo).lerp(mid,f1).lerp(top,f2).multiplyScalar((.93+.14*h)*mix(1,.55,pit))
      b.point(p,c,grain(deg,y),y,mix(1,mix(.34,1,smooth(0,.72,a))*mix(.74,1,f),k)*mix(1,.4,pit)*mix(.66,1,smooth(floorY-.4,floorY+1.8,y)),a*(.6+.4*f),h)
   })
}
// Lips of wood that have healed round every opening.
function lips(b:Draft,o:Gap,r:Dice){
   const n=o.round?26:30,tint=new T.Color(1.08,1,.92)
   for(const [pad,w,inset] of [[.2,.3,.02],[.62,.24,-.08]] as const){
      const line=[],knob=Array.from({length:n+1},()=>r(-.05,.05)),k=o.round?TAU/n:0
      if(o.round)knob[n]=knob[0]
      for(let i=0;i<=n;i++){
         // Once round, and into itself again.
         const [s,y]=edge(o,i/n,pad+.05*Math.sin(k?5*k*i+pad*9:i*1.3+pad*9)),d=o.deg-s/((o.id==='rootDoor'?13.4:8.1)*rad),p=inGap(o,s,o.y,y),q=seat(d,core(d,y)-inset,y)
         p.set(q.x,y,q.z)
         line.push(ring(p,w*(1+.16*Math.sin(k?4*k*i+pad*7:i*.9+pad*7)+knob[i])))
      }
      woodSweep(b,line,tint,{sides:12,divisions:n*2,close:!o.round},.4+pad,r())
   }
   // The way through, planed by the wind.
   const p=new V(),first=b.count,r0=core(o.deg,o.y)-.02,r1=r0+1.6
   for(const [k,out] of [r0,r0+.5,(r0+r1)/2,r1].entries())for(let i=0;i<=n;i++){const [s,y]=edge(o,i/n,o.round?0:.05*Math.sin(i*.8));p.copy(inGap(o,s*(1-.06*k),out,y));b.point(p,tint,out*1.3,i*.4,mix(.95,.6,k/3),.5,.3)}
   b.join(first,n,3)
}
// The grain runs along a sweep, not round it.
function woodSweep(b:Draft,line:Parameters<typeof sweep>[1],tint:T.Color,o:NonNullable<Parameters<typeof sweep>[3]>,wide:number,age:number){
   const k=b.count
   sweep(b,line,tint,o)
   // One that closes on itself must not show where.
   if(o.close===false){const far=b.uv[2*(b.count-1)+1]/2;for(let i=k;i<b.count;i++){b.uv[2*i+1]=Math.abs(b.uv[2*i+1]-far);b.mask[3*i]=.95}}
   for(let i=k;i<b.count;i++){const around=b.uv[2*i]*TAU;b.uv[2*i]=around*wide+age*31;b.mask[3*i]=clamp(b.mask[3*i]);b.mask[3*i+1]=.5+.35*Math.cos(around);b.mask[3*i+2]=age}
}
// ------------------------------------------------------------------- ribs
// Eight great ribs spring from the bays of the foot and meet in the ring
// that holds the Crown Door.
export const ribs=[4,72,106,156,221,264,297,340]
const lean=(d:number,y:number)=>d+5.5*Math.sin((y-46)*.052+d)*smooth(47,54,y)*smooth(86,80,y)
export function ribBody(b:Draft,d:number,i:number,sides=16,divisions=74,pad=0){
   const line=[],w=[.62,.55,.6,.55,.62,.58,.5,.52][i]
   for(const y of [45.4,47,48.6,51,54,58,62.5,67,71.5,76,80,83,85.2,86.5]){
      // Out of the way of the windows, whatever happens.
      const q=lean(d,y),big=mix(1.75,1,smooth(46,53,y))*mix(1,.82,smooth(60,78,y))
      line.push(ring(seat(q,core(q,y)+.12-.1*smooth(76,86,y),y),w*big-pad,w*big*.86-pad))
   }
   woodSweep(b,line,new T.Color(1.12,1.02,.92),{sides,divisions,cavity:.86,offset:.2*i,ribs:pad?undefined:(a,v)=>1+.13*Math.sin(3*a+v*15+i)+.06*Math.sin(7*a-v*26)},.9,.13*i)
}
// A shoulder meets them too, a little slimmer than they look.
export function ribBodies(){
   const root=new T.Group(),b=new Draft()
   ribs.forEach((d,i)=>ribBody(b,d,i,9,44,.07))
   root.add(b.mesh(new T.MeshBasicMaterial({side:T.DoubleSide}),'Rib shoulders'))
   root.updateMatrixWorld(true)
   return root
}
function vault(b:Draft,r:Dice){
   ribs.forEach((d,i)=>{
      ribBody(b,d,i)
      // Finer ones run beside it and let go of the wall for a while.
      for(const s of [-1,1]){
         const line=[]
         for(let k=0;k<=9;k++){const y=mix(47+r(0,4),79+r(0,4),k/9),q=lean(d,y)+s*(5+3.4*Math.sin(k*.9+i+s))*mix(1,.4,k/9);line.push(ring(seat(q,core(q,y)-.02,y),mix(.3,.15,k/9)*(1+.2*Math.sin(k*2+i))))}
         woodSweep(b,line,new T.Color(1.05,.96,.88),{sides:9,divisions:52,ribs:(a,v)=>1+.12*Math.sin(3*a+v*31)},.5,.1*i+.3)
      }
   })
   for(const [y,q,w] of [[86,crown.r+.32,.5],[86.7,crown.r+.62,.4]]){
      const line=Array.from({length:41},(_,i)=>ring(seat(i*9,q+.06*Math.sin(i*.9),y+.05*Math.sin(i*1.7)),w*(1+.1*Math.sin(i*.6))))
      woodSweep(b,line,new T.Color(1.2,1.08,.98),{sides:12,divisions:120,close:false,ribs:(a,v)=>1+.08*Math.sin(4*a+v*90)},.6,.7)
   }
}
// The chimney that the wind has worn from the ring up to the deck.
function chimney(b:Draft){
   const cols=84,rows=26,p=new V(),c=new T.Color(),first=b.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=(i%cols)*360/cols,y=mix(crown.y+.1,aloft.y-.12,j/rows),w=deg*rad+(y-crown.y)*.11,fold=half(w/TAU*9),fine=half(w/TAU*27+.3*Math.sin(w*3))
      const q=gullet(y)+.12-.34*fold*smooth(0,.12,j/rows)*smooth(1,.8,j/rows)-.06*fine,a=mix(y,aloft.y,0),[x,n]=about(deg,q,Math.min(a,92)),k=smooth(88,95.5,y)
      p.set(mix(x,aloft.x+Math.sin(deg*rad)*q,k),y,-mix(n,aloft.n-Math.cos(deg*rad)*q,k))
      b.point(p,c.setRGB(1.18,1.06,.98),w*4,y,mix(.4,1,smooth(0,.7,fold))*mix(.8,1,fine),fold,.3)
   }
   b.join(first,cols,rows)
}
// ------------------------------------------------------------------- floor
export function drifts(x:number,n:number,y=floorY){
   const f=.5+fbm(x*.27+2,n*.27-7,3),r=Math.hypot(x,n)
   if(y>50)return clamp(.16+.8*smooth(.42,.72,f))
   // The wind has swept them into long curls round the vent, and into heaps
   // where it does not reach.
   const curl=.5+.5*Math.sin(3*Math.atan2(n,x)+r*1.05+2.2*f)
   return clamp(.62*smooth(.45,.92,curl)*smooth(1.9,3.1,r)*smooth(10.5,7,r)*smooth(.28,.5,f)+.9*smooth(7.6,9.6,r)*smooth(.38,.62,f)+.12)
}
const white=new T.Color(1,1,1)
function floor(b:Draft){
   const cols=150,rows=34,p=new V()
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=(i%cols)*360/cols,far=core(deg,floorY+.4)+.6,r=mix(vent.r-.25,far,(j/rows)**1.12),[x,n]=about(deg,r,floorY)
      p.set(x,ground(x,n)-.7*smooth(vent.r+.1,vent.r-.25,r),-n)
      const at=gapOf.get('rootDoor')!,step=Math.abs(turn(at.deg,deg))*rad*r
      b.point(p,white,2,mix(2,.3,smooth(3,2.2,r)),mix(1,.5,smooth(far-2,far-.2,r))*mix(1,.7,smooth(2.6,1.9,r)),drifts(x,n),.75*smooth(1.5,.8,step)*smooth(3.4,5,r))
   }
   b.join(0,cols,rows,true)
}
// The great roots part here, and the breath of the flower comes up between.
function toes(b:Draft,r:Dice){
   for(let i=0;i<11;i++){
      const d=i*360/11+r(-6,6),bend=r(-16,16),long=r(3.6,5.6),w=r(.24,.4),line=[]
      for(const [f,y] of [[-.18,-1.6],[-.06,-.5],[.04,.02],[.16,.22],[.34,.14],[.6,.02],[1,-.3]] as const){
         const q=vent.r+f*long,[x,n]=about(d+bend*f*f,q,floorY)
         line.push(ring(new V(x,ground(x,n)+y*(w/.32)+.03,-n),w*(f<.2?1:mix(1,.35,(f-.2)/.8)),w*.8*(f<.2?1:mix(1,.35,(f-.2)/.8))))
      }
      woodSweep(b,line,new T.Color(1.1,.96,.88),{sides:12,divisions:28,cavity:.8,ribs:(a,v)=>1+.12*Math.sin(3*a+v*11+i)},.5,.08*i)
   }
}
// ------------------------------------------------------------------ ledges
function ledge(o:Shelf,top:Draft,under:Draft){
   const span=((o.a1-o.a0)%360+360)%360,cols=Math.round(span*1.1),rows=13,p=new V(),line=brink(o),[ax,an]=about(0,0,o.y)
   const first=top.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const d=mix(o.a0+.05,o.a0+span-.05,i/cols)
      let a=o.r0-.6,b=o.r0+2.4
      for(let k=0;k<18;k++){const m=(a+b)/2,[x,n]=about(d,m,o.y);within(o,x,n)<0?a=m:b=m}
      const far=core(d,o.y+.2)+.5,q=mix(b,far,(j/rows)**1.2),[x,n]=about(d,q,o.y),e=Math.max(0,within(o,x,n))
      const sills=gaps.some(g=>Math.abs(o.y-sill(g))<.6&&Math.abs(turn(g.deg,d))*rad*q<g.half)?1:0
      top.point(p.set(x,o.y+.05*fbm(x*.6,n*.6,2)*smooth(0,1,e)-.12*smooth(.4,0,e),-n),white,2,e*.7,mix(1,.58,smooth(far-1.7,far-.3,q)),drifts(x,n,o.y)*(o.id==='loft'?.35:1),.7*sills)
   }
   top.join(first,cols,rows,true)
   // Its rolled lip, then the burl it has grown from.
   const lip=top.count
   for(const [out,down,uv] of [[-.42,.03,.1],[-.1,.02,.02],[.08,.09,-.05],[.13,.24,-.3],[.05,.42,-.8]] as const)line.forEach(([x,n],i)=>{const [ox,on]=outward(line,i),l=1+.5*Math.sin(i*1.1)*noise(i*.4,o.y);top.point(p.set(x+ox*out,o.y-down*(down>.1?l:1),-(n+on*out)),white,9,uv,mix(1,.7,down*2),down<.1?.3:0,0)})
   top.join(lip,line.length-1,4)
   const base=under.count,list=[[.16,-.02],[.4,.07],[.8,.18],[1.35,.36],[2.1,.62],[3,.86],[3.9,1.04]] as const
   for(const [down,back] of list)line.forEach(([x,n],i)=>{
      const [ox,on]=outward(line,i),d=wayOf(x,n,o.y),bulge=.1*Math.sin(i*.55+down*2)+.07*Math.sin(i*1.4),deep=down*(1+.18*Math.sin(i*.21+o.y)),[wx,wn]=about(d,skinAt(d,o.y-deep)+.03+.2*smooth(.8,1.04,back),o.y-deep)
      p.set(mix(x+ox*(.04+bulge*(1-back)),wx,back),o.y-deep,-mix(n+on*(.04+bulge*(1-back)),wn,back))
      under.point(p,new T.Color(1.02,.94,.86).multiplyScalar(mix(1.08,.78,back)),i*.34+Math.atan2(n-an,x-ax),down*2.2,mix(.95,.5,back)*(.86+.14*Math.sin(i*.55+down*2)),.5+.5*Math.sin(i*.55),.4)
   })
   under.join(base,line.length-1,list.length-1)
}
// The gallery is somebody's work: boards on brackets, and a rail that has
// come loose where the rotten bark begins.
function gallery(o:Shelf,wood:Carpenter,r:Dice){
   const span=o.a1-o.a0,count=Math.round(span*rad*6.6/.42)
   for(let i=0;i<count;i++){
      const d=o.a0+(i+.5)*span/count,w=span*rad/count
      const a=seat(d,o.r0-.1-.14*r(),o.y-.05),b=seat(d,core(d,o.y)+.15,o.y-.05-r(0,.015))
      wood.beam(a,b,.05,w*7.05*.5,[0x9d7450,0xb08558,0x8b6646][i%3],0,1.22)
   }
   for(const q of [o.r0+.35,core(188,o.y)-.8])for(let i=0;i<5;i++)wood.beam(seat(mix(o.a0,o.a1,i/5),q,o.y-.17),seat(mix(o.a0,o.a1,(i+1)/5),q,o.y-.17),.09,.1,umber)
   for(let i=0;i<=4;i++){const d=mix(o.a0+3,o.a1-3,i/4);wood.beam(seat(d,o.r0+.2,o.y-.2),seat(d,core(d,o.y-1.9)+.1,o.y-1.9),.08,.1,umber);wood.beam(seat(d,o.r0+.05,o.y-.16),seat(d,core(d,o.y)+.1,o.y-.16),.08,.09,umber)}
   const post=(d:number,h=1)=>{wood.beam(seat(d,o.r0+.12,o.y-.1),seat(d,o.r0+.1,o.y+h),.055,.055,oak,.3);wood.lash(seat(d,o.r0+.11,o.y+h-.14),.05,.012,2)}
   for(const d of [171,182,193])post(d);
   for(const h of [.52,.9])for(const [a,b] of [[171,182],[182,193]])wood.beam(seat(a,o.r0+.11,o.y+h),seat(b,o.r0+.11,o.y+h-.04),.035,.035,oak)
   wood.beam(seat(193,o.r0+.1,o.y+.86),seat(201,o.r0-.2,o.y+.12),.035,.035,oak)
}
// ------------------------------------------------------------- small folk
// They were not much taller than a boot. Their doors and windows climb all
// the way up the wall, with steps from one to the next.
export interface Kit{wood:Carpenter;glass:Draft;metal:Draft;paper:Draft;r:Dice}
const homeAt=(deg:number,y:number)=>{
   const p=seat(deg,core(deg,y)-.03,y),[x,n]=about(0,0,y),w=new V(x-p.x,0,-n-p.z).normalize(),s=new V(w.z,0,-w.x)
   return (a:number,h:number,o=0)=>p.clone().addScaledVector(s,a).addScaledVector(w,o).add(new V(0,h,0))
}
export function pane(k:Kit,g:ReturnType<typeof homeAt>,a:number,h:number,w:number,t:number,bars=true){
   // A small arched window with a cross in it.
   const id=k.r(),n=10,rim=(f:number,pad=0)=>{const q=f*Math.PI;return [a-Math.cos(q)*(w+pad),h+t*.4+Math.sin(q)*(t*.6+pad)] as const},first=k.glass.count,c=new T.Color(0xffd58a)
   k.glass.point(g(a,h+t*.3,.05),c,0,0,1,1,id)
   const line:[number,number][]=[[a-w,h],...Array.from({length:n+1},(_,i)=>{const [x,y]=rim(i/n);return [x,y] as [number,number]}),[a+w,h]]
   for(const [x,y] of line)k.glass.point(g(x,y,.05),c,x,y,1,1,id)
   for(let i=1;i<line.length;i++)k.glass.triangle(first,first+i+1,first+i)
   k.glass.triangle(first,first+1,first+line.length)
   piping(k.wood,[g(a-w-.02,h-.02,.07),...Array.from({length:9},(_,i)=>{const [x,y]=rim(i/8,.02);return g(x,y,.07)}),g(a+w+.02,h-.02,.07)],.03+w*.05,umber,6,2)
   k.wood.beam(g(a-w-.07,h-.04,.1),g(a+w+.07,h-.04,.1),.03,.06,oak)
   if(bars){k.wood.beam(g(a,h,.07),g(a,h+t,.07),.014,.014,umber);k.wood.beam(g(a-w,h+t*.42,.07),g(a+w,h+t*.42,.07),.014,.014,umber)}
}
export function doorway(k:Kit,g:ReturnType<typeof homeAt>,a:number,s:number,tint:number){
   const w=.3*s,t=.95*s,n=5
   for(let i=0;i<n;i++){const x=mix(-w,w,(i+.5)/n),top=t*(.72+.28*Math.sqrt(1-(x/w)**2));k.wood.beam(g(a+x,0,.05),g(a+x,top,.05),.03,w/n*.96,tint,0,1)}
   piping(k.wood,[g(a-w-.03,0,.08),g(a-w-.03,t*.7,.08),...Array.from({length:7},(_,i)=>{const q=(i+1)/8*Math.PI;return g(a-Math.cos(q)*(w+.03),t*.72+Math.sin(q)*(t*.28+.04),.08)}),g(a+w+.03,t*.7,.08),g(a+w+.03,0,.08)],.05*s,umber,7,2)
   k.wood.beam(g(a-w*1.5,-.04,.16),g(a+w*1.5,-.04,.16),.04,.16*s,oak)
   loft(k.metal,[[-.02,.0,.0],[0,.025,.025],[.03,.02,.02],[.045,0,0]].map(([y,p,q])=>[y*s*1.6,p*s*1.6,q*s*1.6] as [number,number,number]),0xe0b060,{segments:7,steps:1,origin:g(a+w*.6,t*.44,.1)})
   for(const h of [.2,.62])k.wood.beam(g(a-w*.92,t*h,.085),g(a+w*.55,t*h,.085),.012,.03*s,0x4a3c44)
}
const stories:[deg:number,y:number,size:number,kind:0|1|2][]=[
   [168.5,61.3,1.25,1],[181.5,61.3,1.15,1],[207,61.3,1.2,1],[174.5,65.1,1,0],[202,65.5,.9,0],[212,64.4,.8,0],[166,66.6,.8,2],
   [246,54.8,.9,1],[252.5,56.8,.8,0],[258,53.6,.7,0],[240,58.4,.8,2],[20,55.6,.85,1],[13.5,57.6,.7,0],[27,60.5,.75,2],[345,53.2,.8,0],[350,57.8,.9,1],[356.5,60.4,.7,0],
   [128,64.8,.9,1],[134,67,.8,0],[121,69.8,.75,0],[137,71.4,.85,2],[98,66.2,.8,0],[88,69.6,.9,1],[82,72,.7,0],[92,75,.85,2],[66,77.6,.8,0],
   [226,69,.85,0],[218,71.2,.9,1],[210,69.4,.7,0],[233,73.4,.75,2],[246,75.8,.8,0],[284,74.6,.9,1],[290,77.4,.75,0],[276,71.8,.75,0],[300,80,.8,2],[8,79.4,.85,0],[352,77.2,.8,1],[24,82,.7,0],[176,75.6,.85,1],[184,73.4,.7,0],[168,72.8,.75,2],[150,79.4,.9,1],[196,79.4,.9,1]
]
function village(k:Kit){
   for(const [deg,y,s,kind] of stories){
      const g=homeAt(deg,y)
      if(kind===1){
         doorway(k,g,0,s,[0xa4634a,0x6f7d5c,0x5f7d86,0xb08a4e][Math.floor(k.r(0,3.99))]);pane(k,g,.62*s,.36*s,.16*s,.34*s)
         if(y>61.5&&s<1||y<61)balcony(k,deg,y,s)
         if(k.r()<.7)lantern(k.metal,k.paper,g(-.52*s,.98*s,.2),.2*s,.12)
      }else if(kind===0){pane(k,g,0,0,.24*s,.5*s);if(k.r()<.6)pane(k,g,.62*s,.08,.15*s,.32*s,false)}
      else{
         // A round one, with shutters that somebody left open.
         pane(k,g,0,0,.2*s,.42*s);for(const q of [-1,1])k.wood.beam(g(q*.3*s,-.02,.1),g(q*.34*s,.44*s,.14),.02,.09*s,0x7f8f6a)
         k.wood.beam(g(-.34*s,-.14,.13),g(.34*s,-.14,.13),.05,.1,oak)
      }
   }
   // Steps along the wall, one peg at a time.
   for(const [a,b] of [[7,8],[8,10],[11,12],[12,13],[15,16],[17,18],[18,20],[22,23],[23,24],[26,27],[27,29],[29,30],[31,32],[36,35],[37,34],[38,39]]){
      const [d0,y0]=stories[a],[d1,y1]=stories[b],way=turn(d0,d1),n=Math.max(3,Math.round(Math.hypot(way*rad*mean,y1-y0)/.34))
      for(let i=1;i<n;i++){const f=i/n,d=d0+way*f,y=mix(y0,y1,f)-.05,g=homeAt(d,y);k.wood.beam(g(0,0,-.1),g(0,.02,.34),.035,.12,i%2?oak:0x8b6646,0,.9)}
   }
}
function balcony(k:Kit,deg:number,y:number,s:number){
   const g=homeAt(deg,y),w=.75*s,d=.52*s
   for(let i=0;i<6;i++){const x=mix(-w,w,(i+.5)/6);k.wood.beam(g(x,-.06,-.1),g(x,-.06,d),.025,w/6*.94,i%2?oak:0x8b6646,0,1)}
   for(const q of [-1,1]){k.wood.beam(g(q*w*.8,-.09,d*.8),g(q*w*.7,-.55*s,-.05),.035,.04,umber);k.wood.beam(g(q*w,-.08,d-.04),g(q*w,.34*s,d-.04),.022,.022,umber)}
   for(const h of [.18,.34])k.wood.beam(g(-w,h*s,d-.04),g(w,h*s,d-.04),.016,.016,umber)
   k.wood.beam(g(0,-.08,d-.04),g(0,.34*s,d-.04),.018,.018,umber)
}
// ------------------------------------------------------------------- honey
// Six-sided cells in sheets that hang from the roof of the loft.
export const combs:[deg:number,r:number,y:number,wide:number,long:number,turn:number][]=[[206,3.45,78.9,.75,5.8,.3],[214,5.6,84.2,1.1,2.4,.7],[236,6.2,84.4,1.3,2.9,-.2],[176,6.3,84.4,1.2,2.6,.5],[154,6,84.2,1,2.1,-.4],[122,6.4,84.3,1.1,2.7,.2],[250,5.9,83.8,.8,1.7,.8]]
function comb(b:Draft,wax:Draft,deg:number,r:number,y:number,wide:number,long:number,twist:number,dice:Dice){
   // A leaf of wax, thick at the top, with cells on both of its faces.
   const at=seat(deg,r,y),a=deg*rad+twist,s=new V(Math.cos(a),0,Math.sin(a)),w=new V(-Math.sin(a),0,Math.cos(a)),outline=(f:number)=>wide*Math.sin(Math.PI*clamp(.16+.84*f))**.55*(1-.25*f)
   const cell=.17,c=new T.Color()
   for(const side of [-1,1])for(let j=0;j*cell*.87<long;j++){
      const f=j*cell*.87/long,h=outline(f)
      for(let i=-Math.ceil(h/cell);i<=Math.ceil(h/cell);i++){
         const x=(i+(j%2)/2)*cell
         if(Math.abs(x)>h)continue
         const p=at.clone().addScaledVector(s,x).addScaledVector(w,side*.09).add(new V(0,-f*long,0)),k=b.count,full=dice()<.72,n=6
         c.setHex(full?honeyed:0x7d4a22).multiplyScalar(dice(.85,1.2))
         b.point(p.clone().addScaledVector(w,side*(full?.0:-.05)),c,x,f*long,1,full?1:0,dice())
         const rim=new T.Color(0xd99a4a)
         for(let q=0;q<=n;q++){const t=q*TAU/n+.52;wax.point(p.clone().addScaledVector(s,Math.cos(t)*cell*.56).add(new V(0,Math.sin(t)*cell*.56,0)).addScaledVector(w,side*.03),rim,q,0,.9,.3,0);b.point(p.clone().addScaledVector(s,Math.cos(t)*cell*.46).add(new V(0,Math.sin(t)*cell*.46,0)),c,x+Math.cos(t)*cell*.5,f*long+Math.sin(t)*cell*.5,.8,full?.8:0,0)}
         const o=wax.count-n-1
         for(let q=0;q<=n;q++){const t=q*TAU/n+.52;wax.point(p.clone().addScaledVector(s,Math.cos(t)*cell*.44).add(new V(0,Math.sin(t)*cell*.44,0)).addScaledVector(w,side*.0),rim,q,1,.55,.3,0)}
         for(let q=0;q<n;q++){b.triangle(k,k+q+1,k+q+2);wax.quad(o+q,o+q+1,o+n+2+q,o+n+1+q)}
      }
   }
   // Its edge, and honey that has run down it.
   const line=[]
   for(let i=0;i<=14;i++){const f=i/14*2-1,q=1-Math.abs(f);line.push(ring(at.clone().addScaledVector(s,Math.sign(f)*outline(q)*Math.min(1,1.02)).add(new V(0,-q*long,0)),.11))}
   sweep(wax,line,new T.Color(0xc98a3e),{sides:7,divisions:30})
}
export function drip(b:Draft,p:V,long:number,w:number,r:Dice){
   const line=[ring(p,w*1.5)];for(let i=1;i<=6;i++)line.push(ring(new V(p.x+.02*Math.sin(i*2),p.y-long*i/6,p.z),i===5?w*1.25:i===6?w*.3:w*(.55+.1*r())))
   sweep(b,line,new T.Color(honeyed),{sides:8,divisions:18})
}
// ---------------------------------------------------------------- lanterns
// Bearing, reach, height, size, and how much chain it hangs from.
export const lights:[number,number,number,number,number][]=[
   [28,6.6,50.6,1.1,1.6],[336,7,50.2,1,2],[262,6.6,50.2,1,1.8],[150,7.2,54.6,1,1.4],[200,7,50.4,1.1,2.4],
   [70,5.4,57.6,1,1.6],[104,6.7,60.8,.9,1.4],[176,5.1,64.2,1,1.2],[214,5.2,65,.9,1.6],[250,5.5,67.4,.9,1.4],[293,5.6,68.2,1,1],[320,5,73.6,1,1.8],[36,5.2,74.6,1,1.6],[350,5.4,70.4,.8,2.6],
   [110,5.4,76.8,1,1.6],[168,4.9,76.4,.9,1.8],[232,4.9,75.4,1,2],[130,5.6,82.2,1.1,1.4],[196,5.4,82,1.1,1.6],[242,6.2,81.9,.9,1.6],[64,5.6,80.6,.9,1.6],[300,5.8,82.4,1,1.6],[6,5.4,83,1,1.4]
]
function hang(k:Kit){
   for(const [d,q,y,s,chain] of lights){
      const p=seat(d,q,y)
      lantern(k.metal,k.paper,p,s*.62,chain,d*rad)
      // From an arm that grows out of the wall.
      const top=y+.48*s+chain,out=core(d,top)+.1,arm=seat(d,q-.12,top+.02),foot=seat(d,out,top-.55),mid=seat(d,(out+q)/2,top+.12)
      sweep(k.wood,[ring(foot,.13),ring(mid,.09),ring(arm,.05)],new T.Color(umber),{sides:8,divisions:10,ribs:(a,v)=>1+.1*Math.sin(3*a+v*9)})
   }
}
// The beam the two leaves hang from, and the pulleys on it.
function yoke(wood:Carpenter,metal:Draft){
   const a=seat(scales.far.deg,scales.far.r,scales.beam),b=seat(scales.near.deg,scales.near.r,scales.beam),way=b.clone().sub(a).normalize()
   for(const [p,s] of [[a,-1],[b,1]] as const){
      const d=wayOf(p.x,-p.z,scales.beam),foot=seat(d+s*5,core(d+s*5,scales.beam-.8)+.2,scales.beam-.8)
      wood.beam(foot,p.clone().addScaledVector(way,s*-.2).setY(scales.beam+.12),.13,.16,umber,0,.8)
      const line=Array.from({length:15},(_,i)=>{const t=i*TAU/14;return p.clone().add(new V(way.x*Math.cos(t)*.26,Math.sin(t)*.26,way.z*Math.cos(t)*.26))})
      piping(metal,line,.05,0x8a6a46,7,1)
      wood.lash(p.clone().setY(scales.beam-.05),.1,.02,3)
   }
}
export function nave(u:Fields){
   const root=new T.Group(),r=rng(3307),lined=new Draft(),bones=new Draft(),earth=new Draft(),burl=new Draft(),wood=new Carpenter(88,8),glass=new Draft(),metal=new Draft(),paper=new Draft(),cells=new Draft(),wax=new Draft(),sap=new Draft()
   root.name='Hollow Trunk'
   wall(lined)
   for(const o of gaps)lips(bones,o,r)
   vault(bones,r);toes(bones,r);chimney(bones)
   floor(earth)
   for(const o of shelves)o.boards?gallery(o,wood,r):ledge(o,earth,burl)
   const kit={wood,glass,metal,paper,r}
   village(kit);hang(kit);yoke(wood,metal)
   for(const o of combs)comb(cells,wax,...o,r)
   for(let i=0;i<24;i++){const o=combs[1+i%6],p=seat(o[0]+r(-8,8),o[1]+r(-.4,.4),o[2]+r(-.2,1));drip(sap,p,r(.5,2.6),r(.03,.07),r)}
   for(let i=0;i<26;i++){const d=r(95,258),q=core(d,82);drip(sap,seat(d,q-.08,r(80.5,83.5)),r(.8,3.4),r(.05,.12),r)}
   const heart=grainwood(u),walls=lined.mesh(heart,'Heartwood'),beams=bones.mesh(heart,'Ribs of the trunk'),under=burl.mesh(heart,'Burls')
   root.add(walls,beams,under,sprouts(u),flowering(u,[[walls,3000,[.10,.17],.02],[beams,2400,[.10,.19],.0],[under,900,[.10,.17],-.04]]),earth.mesh(humus(u),'Trunk floor'),wood.mesh(joinery(u,sheer),'Small carpentry'),glass.mesh(hearth(u),'Small windows'),
      metal.mesh(celPaint(u,sheer+'rim=.16;'),'Trunk metal'),paper.mesh(wakeful(u),'Trunk lanterns'),cells.mesh(celPaint(u,'wrap=.5;rim=.5;spice=1.1;add=C*A.y*.42;'),'Honeycomb'),wax.mesh(celPaint(u,'wrap=.35;rim=.3;'),'Wax'),sap.mesh(honey(u),'Old honey'))
   return root
}
