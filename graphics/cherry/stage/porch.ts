import * as T from 'three'
import {TAU,V,fbm,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {tuft} from '../../src/art/meadow'
import {ring,sweep} from '../../src/art/sweep'
import {oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {STILL,type Shades} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {cliff} from '../../src/render/soils'
import {hide,hideAt} from './elder'
import {glowing,lantern} from './crafts'
import {sheer,shy} from '../../src/render/shy'
import {about,balconies,balconyOf,bark,boards,gapOf,gaps,gullet,inGap,nest,off,rails,seat,sill,stair,turn,vine,type Deck} from './heartwood'
import {edge} from './timber'
import {blossom,leaf} from './awakening'
import {doorway as smallDoor,pane as smallPane} from './nave'

// What hangs on the great tree, and what leads into it. Whoever built it had
// planks, rope and time. Everything but the lanterns' light stands still.
type Dice=ReturnType<typeof rng>
const lacquer=0x96503f,oak=0x9d7450,pale=0xb99266,grey=0x9c8468,dark=0x6a4a38,rope=0xc9a878,rad=Math.PI/180
interface Kit{wood:Carpenter;roof:Carpenter;metal:Draft;paper:Draft;cords:Draft;leaf:Draft;stone:Draft;moss:Draft;bloom:Draft;r:Dice}
type Frame=(side:number,out:number,y:number)=>V
// ---------------------------------------------------------------- balconies
// A steep little hood over each, shingled in the blue of the pavilions, that
// sweeps out over the rail. Blossom slides off it, and so does everybody who
// thinks of it as a short cut: nowhere is it flatter than fifty-four degrees.
export const hood:[out:number,up:number][]=[[10.42,2.98],[9.9,3.72],[9.35,4.6],[8.8,5.65],[8.3,6.85],[7.9,8]]
const spread=(s:number)=>2.95-.2*s
const lengths=hood.slice(1).map(([a,b],i)=>Math.hypot(a-hood[i][0],b-hood[i][1]))
// A point on it, so and so far up from the eave, and which way is off it.
function upHood(s:number){
   let i=0
   while(i<lengths.length-1&&s>lengths[i])s-=lengths[i++]
   const [a,b]=hood[i],[c,d]=hood[i+1],l=lengths[i],f=s/l
   return {out:mix(a,c,f),up:mix(b,d,f),off:(d-b)/l,rise:(a-c)/l}
}
// One post each. On the side of the bark road a strut from the wall holds the
// roof up, so that nothing stands where one lands.
export const posts=balconies.map((o,i)=>({deck:o,side:i?2.42:-2.42,out:10.05}))
function shelter(k:Kit,o:Deck,mirror:number){
   const {wood,r}=k,at:Frame=(s,a,y)=>inGap(o.gap,s,a,y),y=o.y,wall=bark(o.gap.deg,o.gap.y)
   // The floor. Its boards run outwards, and none is as long as the next.
   const n=15,w=o.half*2/n
   for(let i=0;i<n;i++){const s=-o.half+(i+.5)*w,d=.035*r();wood.beam(at(s,wall-.7,y-.045),at(s,o.to-.12+.24*r(),y-.045-d),.045,w*.965,[oak,pale,grey,oak][i%4],0,1)}
   for(const a of [wall+.35,(wall+o.to)/2+.1,o.to-.35])wood.beam(at(-o.half-.12,a,y-.17),at(o.half+.12,a,y-.17),.085,.1,dark,0,1)
   for(const s of [-1.9,0,1.9]){
      wood.beam(at(s,wall-.5,y-.32),at(s,o.to-.1,y-.3),.1,.12,dark,0,1)
      wood.beam(at(s*.72,wall-.35,y-2.7),at(s,o.to-.75,y-.38),.095,.11,oak)
      wood.lash(at(s,o.to-.8,y-.42),.11,.016,2)
   }
   // The rail, open where the bark road leaves.
   const line=rails[balconies.indexOf(o)].line.map(([x,q])=>new V(x,y,-q)),post=(p:V)=>{wood.beam(p.clone().setY(y-.22),p.clone().setY(y+.98),.055,.055,oak,r(0,.4),1);wood.beam(p.clone().setY(y+.97),p.clone().setY(y+1.04),.075,.075,pale,0,.8)}
   for(let i=0;i<line.length-1;i++){
      const a=line[i],b=line[i+1],count=Math.max(1,Math.round(a.distanceTo(b)/1.25)),lift=(p:V,h:number)=>p.clone().setY(y+h)
      for(let j=i?1:0;j<=count;j++)post(a.clone().lerp(b,j/count))
      for(const [h,t] of [[.88,.045],[.46,.034]])wood.beam(lift(a,h),lift(b,h-.012),t,t*1.25,pale,0,1)
      for(let j=0;j<count;j++){const p=a.clone().lerp(b,j/count),q=a.clone().lerp(b,(j+1)/count);wood.beam(lift(p,.5),lift(q,.86),.02,.03,grey,0,1);wood.beam(lift(q,.5),lift(p,.86),.02,.03,grey,0,1)}
   }
   // What carries the roof.
   const q=posts.filter(p=>p.deck===o)
   for(const {side,out} of q){
      wood.beam(at(side,out,y-.2),at(side,out,y+3.24),.1,.1,lacquer,.2,.94)
      wood.beam(at(side,out-.02,y+2.5),at(side*.70,out-.02,y+3.2),.05,.06,dark,0,1);wood.beam(at(side,out,y+2.55),at(side,wall-.1,y+3.36),.055,.065,dark,0,1)
      wood.lash(at(side,out,y+3.08),.11,.017,3)
      wood.beam(at(-side,wall-.15,y+1.75),at(-side,out+.05,y+3.2),.085,.095,lacquer,0,1);wood.beam(at(-side,wall-.1,y+3.42),at(-side,out+.1,y+3.22),.055,.07,dark,0,1);wood.lash(at(-side,out-.22,y+3.02),.10,.016,3)
   }
   wood.beam(at(-2.92,10.05,y+3.27),at(2.92,10.05,y+3.27),.085,.1,lacquer,0,1);wood.beam(at(-2.7,wall+.1,y+3.6),at(2.7,wall+.1,y+3.6),.085,.1,dark,0,1)
   shingled({...k,wood:k.roof},o,at)
   // Two shutters that somebody hooked open, and a carved frame.
   for(const s of [-1,1])for(let i=0;i<4;i++){const x=s*(o.gap.half+.36+.21*i),p=seat(o.gap.deg-x/(8.1*rad),bark(o.gap.deg-x/(8.1*rad),y+1.7)+.16,y+.34),t=p.clone().setY(y+2.7-.22*Math.max(0,i-1));wood.beam(p,t,.03,.105,[0x7f8f6a,0x73835f][i%2],Math.PI/2,1)}
   // Pots of moss and small flowers, and a wind chime.
   for(const [s,a,z] of [[mirror*-2.25,o.to-.45,.24],[mirror*-1.75,o.to-.38,.18]] as const){
      const p=at(s,a,y);oval(k.metal,p.clone().setY(y+z*.72),z,z*.74,z,0xb0694b,{segments:14,steps:6})
      for(let i=0;i<4;i++)tuft(k.leaf,p.clone().add(new V(r(-.08,.08),z*1.2,r(-.08,.08))),r,r(.14,.24),6,r(.1,.5),false)
      for(let i=0;i<5;i++)blossom(k.bloom,p.clone().add(new V(r(-.18,.18),z*1.35+r(0,.2),r(-.18,.18))),new V(r(-.5,.5),1,r(-.5,.5)).normalize(),r(.045,.07),r,0)
   }
   const c=at(mirror*1.55,10.1,y+3.12)
   piping(k.cords,[c,c.clone().add(new V(0,-.34,0))],.012,rope,4,1)
   oval(k.metal,c.clone().add(new V(0,-.36,0)),.13,.03,.13,0x8c6a48,{segments:12,steps:4})
   for(let i=0;i<5;i++){const a=i*TAU/5,p=c.clone().add(new V(Math.sin(a)*.09,-.37,Math.cos(a)*.09)),l=.26+.07*i;piping(k.cords,[p,p.clone().add(new V(0,-.1,0))],.005,rope,3,1);piping(k.metal,[p.clone().add(new V(0,-.1,0)),p.clone().add(new V(0,-.1-l,0))],.017,0xc7d0dc,6,1)}
   lantern(k.metal,k.paper,at(mirror*-1.95,wall+.7,y+2.62),.42,.55,o.gap.deg*rad)
}
function shingled(k:Kit,o:Deck,at:Frame){
   const {wood,r}=k,y=o.y,p=new V(),c=new T.Color(),reach=(s:number)=>{const h=upHood(s);return bark(o.gap.deg,y+h.up)-.2<h.out}
   let top=0;while(top<4.6&&reach(top))top+=.05
   // Its corners turn up a little. on lifts a point off the slope.
   const sheet=(u:number,s:number,on=0)=>{const h=upHood(Math.max(0,s)),low=Math.min(0,s);return at(u*spread(s),h.out+on*h.off-low*h.rise,y+h.up+on*h.rise+low*h.off+.24*Math.abs(u)**3.5*(1-smooth(0,1.5,s)))}
   // The boards one sees from below.
   const k0=wood.count,cols=12,rows=9
   c.set(0x7d6048)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const s=top*j/rows;wood.point(sheet(i/cols*2-1,s,-.045),c,s*1.1,(i/cols-.5)*5,mix(1,.72,j/rows))}
   wood.join(k0,cols,rows,true)
   for(let j=0;j<9;j++){
      const u=mix(-.93,.93,j/8)
      for(let i=0;i<3;i++)wood.beam(sheet(u,i?top*i/3-.05:-.16,-.09),sheet(u,top*(i+1)/3,-.09),.04,.055,i?dark:oak,0,1)
   }
   // Split shingles, row over row, and no two cut alike.
   for(let s=-.13,row=0;s<top-.1;s+=.31,row++){
      const half=spread(Math.max(0,s))
      for(let x=-half-.04-(row%2)*.17;x<half;){
         const w=r(.27,.47),a=Math.max(-half-.06,x)/half,b=Math.min(half+.06,x+w-.014)/half,skew=r(-.022,.022),l=s+r(-.04,.02),up=.055+r(0,.022)
         x+=w
         if(b-a<.035)continue
         c.set([0x7488a0,0x667a93,0x8496a9,0x596c86,0x7f8c9b,0x8a8a94][Math.floor(r(0,5.99))]).multiplyScalar(r(.88,1.12))
         if(noise(a*2.3+o.y,s*1.3)>.60)c.lerp(new T.Color(0x86935e),r(.35,.75))
         const v=[sheet(a,l+skew,up),sheet(b,l-skew,up),sheet(b,l+.42,.012),sheet(a,l+.42,.012),sheet(a,l+skew,up-.045),sheet(b,l-skew,up-.045),sheet(b,l+.42,-.02),sheet(a,l+.42,-.02)]
         const face=(list:number[],g:number)=>{const f=wood.count;list.forEach((i,q)=>wood.point(v[i],c,x*1.7+(q===1||q===2?w:0),l+(q>1?.42:0),g));wood.quad(f,f+1,f+2,f+3)}
         face([0,1,2,3],1);face([4,5,1,0],.8);face([4,0,3,7],.7);face([1,5,6,2],.7)
      }
   }
   // Boards along its edges, in what is left of a coat of red.
   for(const u of [-1,1])for(let i=0;i<5;i++)wood.beam(sheet(u*1.015,i?top*i/5-.05:-.2,.02),sheet(u*1.015,top*(i+1)/5,.02),.045,.12,lacquer,0,1)
   for(let i=0;i<8;i++)wood.beam(sheet(i/4-1,-.10,-.03),sheet((i+1)/4-1,-.10,-.03),.035,.085,lacquer,0,1)
   // Moss in the lee of the wall, and what the crown lets fall.
   for(let i=0;i<34;i++){const u=r(-.95,.95),s=top*(1-.42*r()**1.6)-.06;for(let j=0;j<2;j++)tuft(k.leaf,sheet(u+r(-.03,.03),s,.05),r,r(.07,.15),5,r(.2,.7),false)}
   for(let i=0;i<72;i++){const s=r(.05,top-.1),u=r(-.97,.97),e=.045+.02*r(),q=sheet(u,s,e+.03),l=r(.05,.085),a=r(0,TAU);petal(k.moss,q,sheet(u+Math.cos(a)*l/3,s+Math.sin(a)*l,e+.035),p.copy(sheet(u-Math.sin(a)*l/5,s+Math.cos(a)*l*.6,e+.03)).sub(q).clone(),[0xf3c9cc,0xe9a9b2,0xf8dfda][i%3],new V(0,.006,0))}
}
// ------------------------------------------------------------ the bark road
function road(k:Kit){
   const {wood,r}=k
   for(const [i,o] of boards.entries()){
      const a=o.deg*rad,r0=bark(o.deg,o.y)-.5,at=(s:number,q:number,y:number)=>{const [x,n]=about(o.deg,q,o.y);return new V(x-Math.cos(a)*s,y,-(n-Math.sin(a)*s))}
      for(let j=0;j<3;j++){const s=(j-1)*o.half*.67,l=o.long+r(-.12,.14);wood.beam(at(s,r0,o.y-.05),at(s+r(-.02,.02),r0+.5+l,o.y-.05-.02*r()),.05,o.half*.63,[pale,oak,grey][(i+j)%3],0,1)}
      wood.beam(at(-o.half,r0+.5+o.long*.62,o.y-.14),at(o.half,r0+.5+o.long*.62,o.y-.14),.05,.06,dark,0,1)
      wood.beam(at(0,r0+.2,o.y-1.25),at(0,r0+.5+o.long*.66,o.y-.2),.07,.08,dark);wood.lash(at(0,r0+.5+o.long*.6,o.y-.26),.09,.014,2)
      // A rope from bolt to bolt, for whoever cares to hold on to it.
      const next=boards[i+1],h=1.02,p=seat(o.deg,bark(o.deg,o.y)+.09,o.y+h),q=next?seat(next.deg,bark(next.deg,next.y)+.09,next.y+h):seat(268,bark(268,o.y)+.1,o.y+1.5),mid=seat((o.deg+(next?.deg??268))/2,bark((o.deg+(next?.deg??268))/2,o.y+.6)+.16,(p.y+q.y)/2-.26)
      piping(k.cords,[p,mid,q],.024,rope,6,7);oval(k.metal,p,.05,.05,.05,0x4a3c44,{segments:8,steps:4})
   }
   const g=balconyOf.get('balconyWest')!,a=inGap(g.gap,2.53,bark(g.gap.deg,g.y)+.35,g.y+1.0),b=seat(boards[0].deg,bark(boards[0].deg,boards[0].y)+.09,boards[0].y+1.02)
   piping(k.cords,[a,a.clone().lerp(b,.5).add(new V(0,-.2,0)),b],.024,rope,6,7)
   // Somebody large once nested here.
   const c=off(nest),w=nest[2]
   for(let i=0;i<270;i++){
      const f=r()**.7,t=r(0,TAU),q=w*(.50+.60*f)+r(-.08,.08),y=-.85+1.08*f**1.7+r(-.06,.06),l=r(.8,1.9),d=l/q*(i%2?1:-1),p=(e:number,dy:number,o=0)=>c.clone().add(new V(Math.sin(t+e)*(q+o),y+dy,Math.cos(t+e)*(q+o)))
      sweep(k.cords,[ring(p(-d/2,r(-.06,.06),r(-.05,.16)),.012),ring(p(0,0),r(.028,.062)),ring(p(d/2,r(-.06,.10),r(-.05,.2)),.009)],new T.Color([0x8a6b4e,0x6d5240,0xa88a62,0x7d6448][i%4]),{sides:5,divisions:5})
   }
   const k0=k.moss.count
   for(let j=0;j<=6;j++)for(let i=0;i<=30;i++){const t=i*TAU/30,f=j/6;k.moss.point(new V(c.x+Math.sin(t)*w*.9*f,c.y-.015+.05*f**4+.02*fbm(i*.7,j,2),c.z+Math.cos(t)*w*.9*f),new T.Color(0xc99a72).lerp(new T.Color(0x8a6b4e),.55*smooth(.5,1,f)).multiplyScalar(.84+.35*fbm(i*.9,j*1.3,2)+.10*(j%2)),0,0)}
   k.moss.join(k0,30,6,true)
   for(const [x,z,s,q] of [[-.62,.5,.46,.3],[-1.05,-.12,.42,-.5],[-.5,-.42,.38,.9]])oval(k.metal,c.clone().add(new V(x,s*.78,z)),s*.74,s,s*.74,0x9cc4c4,{segments:18,steps:9,rotation:new T.Quaternion().setFromEuler(new T.Euler(q,0,q*.7)),pigment:(col,t,y)=>{if(Math.sin(t*7+y*23)*Math.sin(t*3-y*31)>.55)col.setHex(0x6c8f92)}})
   for(let i=0;i<9;i++)petal(k.moss,c.clone().add(new V(r(-.9,1.2),.04,r(-1.2,1.2))),c.clone().add(new V(r(-.9,1.2),.05,r(-1.2,1.2))).lerp(c.clone().setY(c.y+.04),.55),new V(r(.03,.06),0,r(.03,.06)),i%2?0xf7f0e2:0xe9c7c0)
}
// The old wisteria: two stems that have wound round each other, leaves, and
// blossom in long violet drops underneath.
function wisteria(k:Kit){
   const {road:way}=vine,{r}=k,stem=new Draft(),L=way.length
   const line=(phase:number,w:number,thick:number)=>Array.from({length:30},(_,i)=>{const f=i/29,s=f*L,p=way.at(s),q=way.at(Math.min(L,s+.1)),d=q.clone().sub(f<1?p:way.at(L-.1)).normalize(),side=new V(d.z,0,-d.x).normalize(),a=s*.9+phase;return ring(p.clone().addScaledVector(side,Math.cos(a)*w).add(new V(0,-thick-.03+Math.sin(a)*w*.35,0)),thick*(1+.08*Math.sin(s*2.1+phase)))})
   for(const [phase,w,thick,c] of [[0,.22,.35,1.12],[Math.PI,.22,.33,1],[1.7,.5,.10,1.25]] as const){
      const k0=stem.count
      sweep(stem,line(phase,w,thick),new T.Color(c,c*.97,c*.95),{sides:14,divisions:150,ribs:(a,v)=>1+.10*Math.sin(3*a+v*40)+.05*Math.sin(7*a-v*57)})
      for(let i=k0;i<stem.count;i++){const a=stem.uv[2*i]*TAU;stem.uv[2*i]=a*thick;stem.mask[3*i]=mix(.62,1,.5+.5*Math.sin(3*a+stem.uv[2*i+1]*1.9));stem.mask[3*i+1]=.6;stem.mask[3*i+2]=.3+phase*.1}
   }
   // It holds on to the bark with shoots as thick as an arm.
   for(let s=.8;s<L;s+=1.7){const p=way.at(s),d=(Math.atan2(p.x,p.z)/rad+360)%360,q=seat(d,bark(d,p.y-.3)-.1,p.y-.5+r(-.3,.3));sweep(stem,[ring(p.clone().add(new V(0,-.4,0)),.12),ring(p.clone().lerp(q,.5).add(new V(0,-.18,0)),.09),ring(q,.13)],new T.Color(1,.97,.95),{sides:7,divisions:8})}
   const tone=[0x8d78c4,0xb09ad8,0xd9c4ea,0xe9b9d2]
   for(let i=0;i<46;i++){
      const s=r(.3,L-.3),p=way.at(s),out=r(-.62,.62),q=way.at(Math.min(L,s+.1)),side=new V(q.z-p.z,0,-(q.x-p.x)).normalize(),top=p.clone().addScaledVector(side,out).add(new V(0,-.5-.12*Math.abs(out),0)),long=r(.5,1.5),n=Math.round(long*21)
      for(let j=0;j<n;j++){
         const f=j/n,w=.17*(1-f)**.7+.02,a=j*2.4,e=top.clone().add(new V(Math.sin(a)*w,-f*long,Math.cos(a)*w)),d=new V(Math.sin(a),-.35,Math.cos(a)).normalize(),l=mix(.12,.05,f),k0=k.leaf.count
         petal(k.leaf,e,e.clone().addScaledVector(d,l),new V(d.z,0,-d.x).multiplyScalar(l*.42),tone[Math.min(3,Math.floor((1-f)*2.4+r(0,1.4)))],new V(0,l*.3,0))
         for(let v=k0;v<k.leaf.count;v++)k.leaf.mask[3*v+1]=.10*f
      }
   }
   for(let i=0;i<130;i++){
      const s=r(0,L),p=way.at(s),q=way.at(Math.min(L,s+.1)),side=new V(q.z-p.z,0,-(q.x-p.x)).normalize(),o=r()<.5?-1:1,at=p.clone().addScaledVector(side,o*r(.42,.7)).add(new V(0,-r(.1,.5),0)),d=side.clone().multiplyScalar(o).add(new V(r(-.5,.5),r(-.4,.5),r(-.5,.5))).normalize(),l=r(.24,.42)
      for(let j=0;j<3;j++){const g=d.clone().applyAxisAngle(up,(j-1)*.75);petal(k.leaf,at,at.clone().addScaledVector(g,l*(j===1?1:.8)),new V(g.z,0,-g.x).multiplyScalar(l*.26),[0x7c9a4e,0x94ad5c,0x64854a][i%3],new V(0,.03,0))}
   }
   return stem
}
// ----------------------------------------------------------------- the door
export const arches=()=>([[1,3.62,15.2,.42],[-1,3.4,14.8,.38],[1,3.9,14.1,.30],[-1,3.1,16.3,.24]] as const).map(([s,h,a,w])=>{
   const y=stair.top,at:Frame=(x,o,h_)=>inGap(gapOf.get('rootDoor')!,x,o,h_)
   return {a,w,line:[ring(at(s*2.9,a+2.6,y-2.2),w*1.05),ring(at(s*2.15,a+1.5,y-.7),w),ring(at(s*1.78,a+.55,y+.9),w*.95),ring(at(s*1.42,a+.1,y+h*.7),w*.9),ring(at(s*.35,a-.1,y+h),w*.86),ring(at(-s*.9,a-.5,y+h+.16),w*.8),ring(at(-s*1.9,a-1.5,y+h+.6),w*.8)]}
})
// Worn steps, and the roots that have grown over them like an arch.
function doorway(k:Kit){
   const {r}=k,o=gapOf.get('rootDoor')!,at:Frame=(s,a,y)=>inGap(o,s,a,y),stem=new Draft(),run=(stair.to-stair.from)/stair.steps
   const block=(s0:number,s1:number,a0:number,a1:number,top:number,low:number,shade:number)=>{
      const b=k.stone,c=new T.Color(1.34,1.27,1.16).multiplyScalar(shade),n=6,k0=b.count,rim:[number,number,number][]=[[0,0,.0],[.045,-.012,.0],[.075,-.07,.0],[.055,low-top,0]]
      const p=(i:number,j:number,inset:number,y:number)=>{const s=mix(s0,s1,i/n),a=mix(a0,a1,j);return at(s+(i===0?-inset:i===n?inset:0),a+(j?inset:-inset),y)}
      // The tread first, worn in the middle, then its sides.
      for(let j=0;j<=3;j++)for(let i=0;i<=n;i++){const f=Math.sin(i/n*Math.PI);b.point(p(i,j/3,0,top-.022*f*f+.008*fbm(i*1.7+a0*3,j,2)),c,i*.3,.6+j*.1,mix(.86,1,j/3),0,.16)}
      b.join(k0,n,3,true)
      const loop:[number,number][]=[...Array.from({length:n+1},(_,i)=>[i,1] as [number,number]),...Array.from({length:n+1},(_,i)=>[n-i,0] as [number,number]),[0,1]],k1=b.count
      for(const [inset,dy] of rim)loop.forEach(([i,j],q)=>b.point(p(i,j,inset,top+dy),c,q*.25,dy,mix(1,.55,smooth(0,.3,-dy)),0,.42))
      b.join(k1,loop.length-1,rim.length-1)
   }
   for(let i=0;i<stair.steps;i++){const a=stair.from+i*run,y=stair.top-.225*i;let s=-stair.half-.06;while(s<stair.half){const w=Math.min(stair.half+.06-s,r(.62,1.25)),e=stair.half+.06-(s+w)<.3?stair.half+.06:s+w;block(s+.012,e-.012,a+(i?-.03:-.1),a+run+.04,y,y-.62,r(.86,1.1));s=e}}
   // The landing and the threshold.
   for(let a=11.4;a<stair.from-.1;a+=.92){let s=-o.half-.02;while(s<o.half){const w=r(.55,1.1),e=o.half+.02-(s+w)<.3?o.half+.02:s+w;block(s+.012,e-.012,a+.012,Math.min(stair.from-.1,a+.9),stair.top,stair.top-.7,r(.84,1.06));s=e}}
   for(const {line,a,w} of arches()){
      const k0=stem.count
      sweep(stem,line,new T.Color(1,1,1),{sides:16,divisions:60,ribs:(q,v)=>1+.09*Math.sin(3*q+v*14+a)+.05*Math.sin(8*q-v*21)})
      for(let i=k0;i<stem.count;i++){const q=stem.uv[2*i]*TAU;stem.uv[2*i]=q*w;stem.mask[3*i]=mix(.62,1,.5+.5*Math.sin(3*q+a));stem.mask[3*i+1]=.6;stem.mask[3*i+2]=.2*a}
      // Turf has settled on top of the arch.
      for(let i=0;i<26;i++){const f=r(.42,.95),p=line[Math.floor(f*6)].point.clone().lerp(line[Math.min(6,Math.floor(f*6)+1)].point,f*6%1).add(new V(r(-.24,.24),w*.86,r(-.24,.24)));tuft(k.leaf,p,r,r(.12,.26),6,r(.1,.5),false)}
   }
   for(const s of [-1,1])for(let i=0;i<5;i++){const a=stair.from+.3+i*.95,y=stair.top-.225*Math.floor(i*.95/run),p=at(s*(stair.half+.32),a,y-.1);for(let j=0;j<3;j++)tuft(k.leaf,p.clone().add(new V(r(-.2,.2),-.1,r(-.2,.2))),r,r(.16,.34),6,r(.1,.5),false)}
   lantern(k.metal,k.paper,at(.2,15.15,stair.top+2.62),.62,.30,o.deg*rad)
   // A frame of living wood round the amber.
   for(const [pad,w,inset] of [[.16,.24,.16],[.5,.2,-.02]] as const){
      const n=28,line=Array.from({length:n+1},(_,i)=>{const [s,y]=edge(o,i/n,pad),d=o.deg-s/(13.4*rad);return ring(seat(d,bark(d,y)+inset-.05,y),w*(1+.14*Math.sin(i*1.1+pad*9)))}),k0=stem.count
      sweep(stem,line,new T.Color(1,1,1),{sides:10,divisions:56})
      for(let i=k0;i<stem.count;i++){stem.uv[2*i]*=w*TAU;stem.mask[3*i+1]=.6;stem.mask[3*i+2]=pad}
   }
   return stem
}
const sleeveOf=(k:Kit,o:typeof gaps[number])=>{
   const p=new V(),c=new T.Color(0x8a6a50),first=k.wood.count,n=28
   for(const [q,a] of [[.3,1],[-.5,.8],[-1.5,.55]] as const)for(let i=0;i<=n;i++){const [s,y]=edge(o,i/n,.04);k.wood.point(p.copy(inGap(o,s,bark(o.deg,o.y)+q,y)),c,q,i*.3,a)}
   k.wood.join(first,n,2)
}
// And round the windows, carved: posts, a sill, and a hood.
function frames(k:Kit){
   for(const o of gaps){
      if(o.id==='rootDoor'){sleeveOf(k,o);continue}
      const n=o.round?22:26,line=Array.from({length:n+1},(_,i)=>{const [s,y]=edge(o,i/n,.10),d=o.deg-s/(8.1*rad);return ring(seat(d,bark(d,y)+.03,y),.12)})
      sweep(k.wood,line,new T.Color(dark),{sides:8,divisions:n*2,close:!o.round})
      // The cut face of the wood, up to the amber.
      const p=new V(),c=new T.Color(0x9a7858),first=k.wood.count,face=o.round?n:n+4
      for(const [q,a] of [[.12,1],[-.35,.86],[-1,.6]] as const)for(let i=0;i<=face;i++){const [s,y]=i<=n?edge(o,i/n,.05):[mix(o.half+.05,-o.half-.05,(i-n)/4),sill(o)-.05];k.wood.point(p.copy(inGap(o,s,bark(o.deg,o.y)+q,y)),c,q,i*.3,a)}
      k.wood.join(first,face,2)
      if(!o.round)k.wood.beam(inGap(o,-o.half-.3,bark(o.deg,o.y)+.05,sill(o)-.03),inGap(o,o.half+.3,bark(o.deg,o.y)+.05,sill(o)-.03),.06,.2,oak,0,1)
   }
}
// ------------------------------------------------------- what grows on bark
// Old cherry trees flower straight from the trunk. Between the sprays sit
// lichens, cushions of moss and small shelves of fungus, and here and there
// a window: those who live in the walls like to look out, too.
const homes:[deg:number,y:number,size:number,door?:boolean][]=[[285,75.1,.95],[274,75.9,.7],[262,75.6,1.05,true],[249,74.9,.8],[238,75.9,.9],[226,75.3,.75],[212,74.9,1.05,true],[199,75.6,.8],[186,74.2,.9],[171,73.4,.75],[157,72.9,1.05,true],[143,73.4,.8],[128,74,.9],[112,75.2,.75],[98,76.1,.95],[82,75.6,1,true],[69,76.3,.75],[292,68.4,.8],[250,69.6,.9],[232,68.9,.7],[176,67.9,.85],[133,67.6,.9],[84,69.6,.8],[8,72.6,.85],[352,74.8,.95],[0,76.9,.75],[341,78,.8],[19,78.4,.8]]
function overgrowth(k:Kit){
   const {r}=k,at=(deg:number,y:number)=>seat(deg,hideAt(deg,y),y)
   const place=(deg:number,y:number)=>{const p=at(deg,y),a=at(deg+.9,y).sub(p),b=at(deg,y+.14).sub(p),out=new V().crossVectors(b,a).normalize();if(out.dot(p.clone().setY(0))<0)out.negate();return {p,out,up:b.normalize()}}
   const free=(deg:number,y:number,pad:number)=>!gaps.some(o=>Math.abs(y-o.y)<o.tall+pad+1.4&&Math.hypot(turn(o.deg,deg)*rad*8.4/(o.half+pad+.5),(y-o.y)/(o.tall+pad+.3))<1)&&!homes.some(o=>Math.hypot(turn(o[0],deg)*rad*8.4,(y-o[1]-.3)*.9)<.5*o[2]+pad*.5)
   const kit={wood:k.wood,glass:k.paper,metal:k.metal,paper:k.paper,r}
   for(const [deg,y,s,door] of homes){
      const {p}=place(deg,y),w=p.clone().sub(seat(deg,0,y)).setY(0).normalize(),v=new V(w.z,0,-w.x),q=seat(deg,Math.max(...[-3,-1.5,0,1.5,3].map(d=>hideAt(deg+d*s,y+.25)))-.02,y),g=(a:number,h:number,o=0)=>q.clone().addScaledVector(v,a).addScaledVector(w,o).add(new V(0,h,0))
      // A board behind it, so that it sits flat on wood that is not.
      for(let i=0;i<4;i++){const x=mix(-.42,.42,i/3)*s;k.wood.beam(g(x,-.12*s,-.16),g(x,(door?1.1:.72)*s,-.16),.17,.145*s,[oak,grey][i%2],0,1)}
      if(door){
         smallDoor(kit,g,0,s*.9,[0xa4634a,0x5f7d86,0x6f7d5c][Math.floor(r(0,2.99))]);smallPane(kit,g,.72*s,.34*s,.15*s,.32*s)
         for(let i=0;i<6;i++)k.wood.beam(g(mix(-.62,.62,(i+.5)/6)*s,-.07,-.3),g(mix(-.62,.62,(i+.5)/6)*s,-.07,.5*s),.025,.10*s,i%2?oak:grey,0,1)
         for(const o of [-1,1]){k.wood.beam(g(o*.5*s,-.1,.42*s),g(o*.44*s,-.52*s,-.1),.035,.04,dark);k.wood.beam(g(o*.62*s,-.08,.46*s),g(o*.62*s,.32*s,.46*s),.022,.022,dark)}
         for(const h of [.17,.32])k.wood.beam(g(-.62*s,h*s,.46*s),g(.62*s,h*s,.46*s),.016,.016,dark)
      }else{
         smallPane(kit,g,0,0,.22*s,.46*s);for(const o of [-1,1])k.wood.beam(g(o*.33*s,-.02,.08),g(o*.36*s,.48*s,.13),.02,.095*s,0x7f8f6a,0,1)
         // A slip of roof, and a box with something in it.
         k.wood.beam(g(-.46*s,.70*s,.10),g(.46*s,.70*s,.10),.035,.17*s,dark,0,1);k.wood.beam(g(-.3*s,-.11*s,.14),g(.3*s,-.11*s,.14),.055,.075,oak,0,1)
         for(let i=0;i<5;i++)blossom(k.bloom,g(mix(-.26,.26,i/4)*s,-.02*s+r(0,.05),.17),w.clone().add(new V(r(-.4,.4),r(.2,.9),r(-.4,.4))).normalize(),r(.04,.06),r,0)
      }
   }
   // Sprays of blossom on fingers of new wood. They come in drifts.
   for(let i=0;i<26;i++){
      const d0=i*137.5%360,y0=65+15*((i*.618)%1)
      for(let m=Math.round(r(3,6));m>0;m--){
         const deg=d0+r(-9,9),y=y0+r(-1.1,1.1),s=r(.12,.20)
         if(!free(deg,y,.45))continue
         const {p,out,up:along}=place(deg,y),bend=out.clone().addScaledVector(along,r(.1,.9)).addScaledVector(new V(out.z,0,-out.x),r(-.7,.7)).normalize(),long=r(.2,.62),tip=p.clone().addScaledVector(bend,long)
         sweep(k.cords,[ring(p.clone().addScaledVector(out,-.05),.04),ring(p.clone().addScaledVector(bend,long*.55).add(new V(0,-.02,0)),.026),ring(tip,.012)],new T.Color(0x6d5144),{sides:5,divisions:5})
         const n=Math.round(r(5,12))
         for(let j=0;j<n;j++){const f=r(.2,1.05),d=new V(r(-1,1),r(-.6,1),r(-1,1)).normalize().add(out).normalize();blossom(k.bloom,p.clone().addScaledVector(bend,long*f).addScaledVector(d,s*.8),d,s*r(.7,1.1),r,0)}
         for(let j=0;j<2;j++)leaf(k.bloom,tip,out,bend.clone().add(new V(r(-.6,.6),r(-.2,.6),r(-.6,.6))).normalize(),s*1.5,r,0)
      }
   }
   // Ferns and grass where rain has left a little earth.
   for(let i=0;i<150;i++){
      const deg=r(0,360),y=r(63,80)
      if(noise(deg*.11+21,y*.27+5)<.5||!free(deg,y,.3))continue
      const {p,out}=place(deg,y)
      for(let j=0;j<4;j++){
         const a=r(-1.1,1.1),d=out.clone().applyAxisAngle(up,a),l=r(.14,.34),q=p.clone().add(new V(r(-.10,.10),r(-.06,.06),r(-.10,.10)))
         petal(k.leaf,q,q.clone().addScaledVector(d,l*.8).add(new V(0,l*.62,0)),new V(d.z,0,-d.x).multiplyScalar(l*.15),[0x6f8a48,0x87a052,0x5b7a44][(i+j)%3],new V(0,l*.22,0))
      }
   }
}
// ------------------------------------------------------------- in the crown
// The hollow top of the bole, between the boughs: bark that closes up round
// the chimney, and moss where rain has stood.
function crownTop(b:Draft){
   const cols=72,rows=9,p=new V(),c=new T.Color(1,1,1),k=b.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const deg=(i%cols)*5,f=j/rows,far=bark(deg,93.6)+.25,q=mix(gullet(95.2)-.12,far,f),y=mix(95.45,93.7,smooth(.2,1,f))-.2*Math.sin(deg*rad*5)*Math.sin(f*3)+.25*fbm(deg*.07,f*3,2),[x,n]=about(deg,q,92)
      b.point(p.set(x,y,-n),c,deg*rad*6,q,mix(.7,1,f),.6,.4)
   }
   b.join(k,cols,rows,true)
}
export function porch(u:Fields,shades?:Shades){
   const root=new T.Group(),k:Kit={wood:new Carpenter(5521,8),roof:new Carpenter(5523,8),metal:new Draft(),paper:new Draft(),cords:new Draft(),leaf:new Draft(),stone:new Draft(),moss:new Draft(),bloom:new Draft(),r:rng(7741)}
   // What is no bigger than a hand is only there for those who are near.
   const small={...k,wood:new Carpenter(5522,8)}
   root.name='Porches'
   shelter(k,balconies[0],1);shelter(k,balconies[1],-1)
   road(k);frames(k);overgrowth(small)
   const stem=wisteria(k),arch=doorway(k)
   crownTop(arch)
   const paint=hide(u)
   // Roofs open up for the lens, posts and rails need not.
   const airy=joinery(u,sheer)
   root.add(k.wood.mesh(joinery(u,shy),'Porch timber'),k.roof.mesh(airy,'Porch roofs'),small.wood.mesh(airy,'Small houses'),k.metal.mesh(celPaint(u,sheer+'rim=.18;'),'Porch metal'),k.paper.mesh(glowing(u),'Porch lanterns'),k.cords.mesh(celPaint(u,shy+'rim=.14;wrap=.2;'),'Porch cords'),
      k.leaf.mesh(celPaint(u,shy+'rim=.2;wrap=.34;spice=.2;add=base*.10*day;',{},'P.xz+=A.y*vec2(sin(t*1.7+P.x*1.3),cos(t*1.4+P.z*1.1))*(.4+1.4*wind);'),'Porch leaves'),k.stone.mesh(cliff(u),'Trunk stair'),k.moss.mesh(celPaint(u,'rim=.16;wrap=.24;'),'Porch flowers'),k.bloom.mesh(celPaint(u,shy+'ao=1.;wrap=.42;spice=.3;rim=.2;add=base*vec3(.20,.12,.095)*mix(.5,1.,day);'),'Bark blossoms'),
      stem.mesh(paint,'Old wisteria'),arch.mesh(paint,'Root arch'))
   for(const m of root.children)if(['Porch lanterns','Porch cords','Porch leaves','Porch flowers','Bark blossoms'].includes(m.name))m.userData.noClip=true
   for(const m of root.children)if(['Small houses','Porch metal','Porch cords','Porch leaves','Porch flowers','Bark blossoms','Trunk stair'].includes(m.name))m.userData.viewDistance=38
   // Nobody misses the shadow of a leaf.
   for(const m of root.children)if(['Porch metal','Porch cords','Porch leaves','Porch flowers','Bark blossoms'].includes(m.name))m.userData.noShade=true
   shades?.register(root,STILL)
   return root
}
// What of it a shoulder, a head or the lens meets: posts, roofs, the roots
// over the door, and the top of the bole.
export function porchBodies(){
   const root=new T.Group(),plain=new T.MeshBasicMaterial({side:T.DoubleSide}),b=new Draft(),roots=new Draft(),white=new T.Color(1,1,1)
   const slab=(top:V[],thick:number)=>{
      const k=b.count
      for(const p of top)b.point(p,white)
      for(const p of top)b.point(p.clone().add(new V(0,-thick,0)),white)
      b.quad(k,k+1,k+2,k+3);b.quad(k+7,k+6,k+5,k+4)
      for(let i=0;i<4;i++){const j=(i+1)%4;b.quad(k+j,k+i,k+4+i,k+4+j)}
   }
   for(const {deck,side,out} of posts){const w=.1;slab([[-w,-w],[w,-w],[w,w],[-w,w]].map(([s,a])=>inGap(deck.gap,side+s,out+a,deck.y+3)),3.2)}
   for(const o of balconies)for(let i=0,s=0;i<lengths.length;s+=lengths[i++])
      slab(([[-1,i+1,s+lengths[i]],[1,i+1,s+lengths[i]],[1,i,s],[-1,i,s]] as const).map(([u,j,q])=>inGap(o.gap,u*spread(q),hood[j][0],o.y+hood[j][1]+.1)),.16)
   for(const {line} of arches())sweep(roots,line,white,{sides:9,divisions:22})
   crownTop(roots)
   const roofs=b.mesh(plain,'Porch')
   roofs.userData.sheer=true
   root.add(roofs,roots.mesh(plain,'Root arches'))
   root.updateMatrixWorld(true)
   return root
}
