import * as T from 'three'
import {V,TAU,clamp,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,grainPaint} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import {panel,petal,piping} from '../../src/cast/form'
import {archRing} from '../../src/environment/arches'
import type {Fields} from '../../src/render/field'
import {bronze,honey,indigo,sigil,wheat} from '../../src/environment/keepsakes'
import {Course} from '../../src/environment/course'
import {Flags} from '../../src/environment/flags'
import type {Hung} from '../../src/gameplay/boughs'
import {crystal,obsidian} from '../render/props'
import {braziers,hang,props,type Prop} from './lamps'
import {mine,relief} from './mountain'

// The camera walks through the same tunnels as Vooo. Whatever hangs in
// its way only goes when the lens is about to touch it.
export const thin='if(smoothstep(.16,.42,distance(P,cameraPosition))<sift(gl_FragCoord.xy))discard;\n'
const oak=0x7d5334,iron=0x4a4148
const spot=(o:{x:number;n:number;y:number;dx:number;dn:number},side:number,up:number,ahead=0)=>
   new V(o.x+o.dn*side+o.dx*ahead,o.y+up,-(o.n-o.dx*side+o.dn*ahead))

function lantern(metal:Draft,glass:Draft,p:V,s=1){
   loft(glass,[[-.2,.075,.075],[-.15,.112,.112],[.05,.13,.13],[.16,.112,.112],[.2,.085,.085]].map(([y,a,b])=>[y*s,a*s,b*s] as [number,number,number]),0xffb648,
      {origin:p,segments:12,steps:1,pigment:(c,_a,y)=>{c.lerp(new T.Color(0xd8501c),.55*smooth(.05,.2,Math.abs(y)/s))}})
   loft(metal,[[.17,.12,.12],[.185,.17,.17],[.215,.16,.16],[.31,.055,.055],[.35,.03,.03],[.36,0,0]].map(([y,a,b])=>[y*s,a*s,b*s] as [number,number,number]),indigo,{origin:p,segments:10,steps:1})
   loft(metal,[[-.27,0,0],[-.25,.06,.06],[-.215,.115,.115],[-.185,.115,.115],[-.18,.07,.07]].map(([y,a,b])=>[y*s,a*s,b*s] as [number,number,number]),bronze,{origin:p,segments:10,steps:1})
   for(let k=0;k<5;k++){
      const a=k*TAU/5,at=(y:number,r:number)=>p.clone().add(new V(r*s*Math.cos(a),y*s,r*s*Math.sin(a)))
      piping(metal,[at(-.19,.1),at(-.05,.135),at(.17,.125)],.01*s,bronze,4,1)
   }
}
// Two battered posts, a lintel wedged into the rock and a pair of knees.
function frame(w:Carpenter,metal:Draft,glass:Draft,p:Prop,r:ReturnType<typeof rng>){
   const {half,tall}=p,post=.125
   for(const s of [-1,1]){
      w.beam(spot(p,s*(half+.06),-.3),spot(p,s*(half-.09),tall-.04),post,post*.94,oak,r(-.1,.1),.9)
      w.beam(spot(p,s*(half-.02),tall-.98,.02),spot(p,s*(half-.72),tall-.02,.02),.072,.066,0x6e462c)
      w.lash(spot(p,s*(half-.07),tall-.34),.15,.014,3)
   }
   const sag=r(-.05,.05)
   w.beam(spot(p,-half-.34,tall+.06+sag),spot(p,half+.34,tall+.06-sag),.135,.12,0x8a5d3a,0,.97)
   for(const s of [-.42,.36])w.beam(spot(p,s*half,tall+.2,-.62),spot(p,s*half+r(-.1,.1),tall+.2,.62),.095,.035,0x6f4a30)
   if(p.lantern){
      const h=hang(p),at=new V(h.x,h.y,-h.n)
      piping(metal,[at.clone().add(new V(0,.62,0)),at.clone().add(new V(.02,.47,0)),at.clone().add(new V(0,.34,0))],.014,iron,5,2)
      lantern(metal,glass,at)
   }
}
// Narrow rails on short sleepers. They run where the carts ran, and do not follow every bump: iron does not bend like that.
function rails(w:Carpenter,metal:Draft,road:Course,from=0,to=road.length){
   const y=(p:V)=>relief(p.x,-p.z)
   const p=new V(),q=new V(),lines:[V[],V[]]=[[],[]]
   const level=(s:number)=>{let sum=0,top=-1e9;for(let k=-4;k<=4;k++){road.at(clamp(s+k*.25,from,to),0,p);const h=y(p);sum+=h;if(Math.abs(k)<2)top=Math.max(top,h)}return Math.max(sum/9,top-.03)}
   for(let s=from;s<=to;s+=.4){
      const h=level(s)+.10
      for(const [i,side] of [[0,-.29],[1,.29]] as const){road.at(s,side,p);lines[i].push(new V(p.x,h,p.z))}
   }
   // A head that the wheels have polished, on a narrow foot.
   for(const line of lines){sweep(metal,line.map(o=>hoop(o,.030,.026)),new T.Color(0xa79a98),{sides:8,divisions:line.length*2,length:1});sweep(metal,line.map(o=>hoop(o.clone().setY(o.y-.042),.046,.016)),new T.Color(0x6d5a56),{sides:8,divisions:line.length*2,length:1})}
   for(let s=from+.1;s<to;s+=.62){
      const skew=w.dice(-.05,.05),h=level(s)+.028
      road.at(s,-.46,p);road.at(s+skew,.46,q)
      p.y=q.y=h
      w.beam(p.clone(),q.clone(),.082,.045,0x6a4a33,skew,1-Math.abs(skew))
   }
}
const track=(...at:[number,number][])=>new Course(at.map(([x,n])=>[x,n,0]),.5)
export const lines=[
   {road:track([29.4,122.6],[25.6,127.2],[20.6,132.4],[16,136.6],[11.4,140.2],[7.4,142.5],[3,143.4],[-1.2,141.7],[-6,140.2],[-12.4,139.2],[-17,137],[-22.4,134.3]),from:0,to:99},
   {road:track([4.4,143.4],[7,145.2],[10.2,147.7],[14.6,150],[17.6,151.8]),from:.6,to:99},
   {road:track([2.4,143.3],[3.4,145.6],[3.5,148.4]),from:.6,to:99}
]
// A tub on four wheels, heaped with what they were digging for.
function cart(w:Carpenter,metal:Draft,glass:Draft,at:V,yaw:number,r:ReturnType<typeof rng>){
   const c=Math.cos(yaw),s=Math.sin(yaw),p=(x:number,y:number,z:number)=>new V(at.x+c*x+s*z,at.y+y,at.z-s*x+c*z)
   for(const z of [-1,1])for(let i=0;i<4;i++)w.beam(p(-.62-.03*i,.34+i*.15,z*(.36+.035*i)),p(.62+.03*i,.34+i*.15,z*(.36+.035*i)),.03,.078,i%2?0x7f5535:0x8e6240,0,1)
   for(const x of [-1,1])for(let i=0;i<4;i++)w.beam(p(x*(.6+.03*i),.34+i*.15,-.36-.035*i),p(x*(.6+.03*i),.34+i*.15,.36+.035*i),.03,.078,0x85593a,0,1)
   w.beam(p(-.6,.27,0),p(.6,.27,0),.05,.36,0x5f3f2b,0,1)
   for(const x of [-.62,.62])for(const z of [-.4,.4])piping(metal,[p(x*1.02,.28,z*.94),p(x*1.12,.86,z*1.12)],.03,iron,5,1)
   for(const x of [-.36,.36])for(const z of [-.31,.31]){
      const ring=Array.from({length:17},(_,k)=>p(x+.15*Math.sin(k*TAU/16),.17+.15*Math.cos(k*TAU/16),z))
      piping(metal,ring,.035,0x5b5057,5,1)
      oval(metal,p(x,.17,z),.05,.05,.05,bronze,{segments:7,steps:3})
   }
   // Heaped up with what grows on the walls here, broken off and thrown in as it came.
   for(let i=0;i<54;i++)r()
   const q=rng(77);for(let i=0;i<20;i++){const a=i*2.4+q(-.5,.5),far=Math.sqrt((i+.5)/20);crystal(glass,p(.45*far*Math.sin(a),.60+.10*(1-far)+q(0,.05),.25*far*Math.cos(a)),q(.17,.31),q(.055,.10),new V(Math.sin(a+q(-1,1))*q(.3,1.5),0,Math.cos(a+q(-1,1))*q(.3,1.5)),new T.Color(i%3?0x7b52c4:0xa877e6))}
}
function basket(iron_:Draft,o:{x:number;n:number;y:number;s:number}){
   const at=(x:number,y:number,z:number)=>new V(o.x+x*o.s,o.y+y*o.s,-o.n+z*o.s)
   for(let i=0;i<3;i++){
      const a=i*TAU/3+.4
      piping(iron_,[at(Math.sin(a)*.34,-.05,Math.cos(a)*.34),at(Math.sin(a)*.13,.44,Math.cos(a)*.13),at(Math.sin(a)*.2,.84,Math.cos(a)*.2)],.032,iron,6,3)
   }
   loft(iron_,[[.72,.05,.05],[.76,.19,.19],[.9,.29,.29],[1.02,.33,.33],[1.05,.35,.35],[1.06,.31,.31],[.93,.22,.22],[.9,0,0]].map(([y,a,b])=>[y*o.s,a*o.s,b*o.s] as [number,number,number]),0x57494d,{origin:at(0,0,0),segments:14,steps:1})
   loft(iron_,[[1,.335,.335],[1.03,.362,.362],[1.06,.35,.35]].map(([y,a,b])=>[y*o.s,a*o.s,b*o.s] as [number,number,number]),bronze,{origin:at(0,0,0),segments:14,steps:1})
   for(let i=0;i<8;i++){
      const a=i*TAU/8
      piping(iron_,[at(Math.sin(a)*.33,1.03,Math.cos(a)*.33),at(Math.sin(a)*.37,1.17,Math.cos(a)*.37),at(Math.sin(a)*.31,1.27,Math.cos(a)*.31)],.016,iron,4,2)
   }
}
// Tongues of flame, all in one mesh. A.z is the phase, uv.y the height.
function flames(u:Fields,at:{x:number;n:number;y:number;s:number}[]){
   const b=new Draft(),r=rng(1207),pale=new T.Color(0xffe28a),deep=new T.Color(0xf4501a)
   for(const o of at)for(let i=0;i<6;i++){
      const a=i*TAU/5,w=i?.13*o.s:.02,high=(i?r(.34,.56):.78)*o.s,wide=(i?.11:.17)*o.s,first=b.count,phase=r()
      for(let j=0;j<=6;j++)for(let k=0;k<=7;k++){
         const f=j/6,q=k*TAU/7,m=wide*Math.sin(Math.PI*Math.min(1,f*.86+.14))**.8*(1-f*.35)
         b.point(new V(o.x+Math.sin(a)*w+Math.sin(q)*m,o.y+1*o.s+f*high,-o.n+Math.cos(a)*w+Math.cos(q)*m),pale.clone().lerp(deep,smooth(.1,.95,f)),k/7,f,1,f*high,phase)
      }
      b.join(first,7,6)
   }
   const m=b.mesh(celPaint(u,'add=C*(1.35+.9*(1.-patchUV.y));diffuseOnly=1.;',{},`
      float lick=t*7.+A.z*40.;
      P.x+=A.y*(.2*sin(lick+P.y*7.)+.09*sin(lick*1.9));P.z+=A.y*.19*cos(lick*1.13+P.y*6.);P.y+=A.y*.2*sin(lick*1.6);
   `),'Basket flames')
   m.userData.noShade=m.userData.noClip=true
   return m
}
function chain(b:Draft,top:V,length:number,s=1){
   const links=Math.floor(length/(.17*s))
   for(let i=0;i<links;i++){
      const p=top.clone();p.y-=i*.17*s
      const q=i%2,ring=Array.from({length:9},(_,k)=>{const a=k*TAU/8;return p.clone().add(new V(q?0:Math.sin(a)*.062*s,Math.cos(a)*.11*s,q?Math.sin(a)*.062*s:0))})
      piping(b,ring,.02*s,i%5?0x54484d:0x7b5a48,4,1)
   }
   const end=top.clone();end.y-=links*.17*s
   piping(b,[end,end.clone().add(new V(.02,-.16*s,0)),end.clone().add(new V(.17*s,-.33*s,0)),end.clone().add(new V(.09*s,-.5*s,0)),end.clone().add(new V(-.1*s,-.43*s,0))],.034*s,0x6d5b58,6,4)
}

export function workings(u:Fields){
   const root=new T.Group(),solid=new T.Group(),r=rng(60811)
   root.name='Workings';solid.name='Things left standing'
   const w=new Carpenter(4413),metal=new Draft(),glass=new Draft(),stones=new Draft(),trim=new Draft(),mark=new Draft()
   for(const p of props)frame(w,metal,glass,p,r)
   for(const l of lines)rails(w,metal,l.road,l.from,Math.min(l.to,l.road.length-.3))
   // The lens goes under the cross-beams of the mine with him, and not over them.
   const hung:Hung[]=[]
   const over=(o:Prop,ahead=0)=>{
      const many=Math.ceil(2*o.half/.42)
      for(let i=0;i<=many;i++){
         const at=spot(o,-o.half+2*o.half*i/many,0,ahead)
         hung.push({x:at.x,z:at.z,radius:.24,bottom:o.y+o.tall-.42,top:o.y+o.tall+.55,air:true})
      }
   }
   for(const p of props)over(p)
   // The mine's own front door: three frames and a roof of planks.
   const roofed=(x:number,n:number,y:number,tx:number,tn:number,half:number)=>{
      const l=Math.hypot(tx-x,tn-n),dx=(tx-x)/l,dn=(tn-n)/l,gate:Prop={x,n,y,dx,dn,half,tall:3.35,lantern:0}
      for(let i=0;i<3;i++){
         const at=spot(gate,0,0,i*.92)
         frame(w,metal,glass,{...gate,x:at.x,n:-at.z,tall:3.35-.12*i,lantern:0},r)
         over({...gate,tall:3.35-.12*i},i*.92);over({...gate,tall:3.35-.12*i},i*.92+.46)
      }
      for(let i=0;i<9;i++)w.beam(spot(gate,(i-4)*half/4.1,3.62-.035*Math.abs(i-4),-.46+r(-.12,.08)),spot(gate,(i-4)*half/4.1,3.46-.035*Math.abs(i-4),2.2+r(-.1,.2)),.29*half/2.3,.036,i%3?0x7a5335:0x916743,0,1)
      for(const s of [-1,1]){
         const at=spot(gate,s*(half-.44),2.34,-.24)
         piping(metal,[spot(gate,s*(half-.44),3.2,-.24),at.clone().add(new V(0,.34,0))],.014,iron,5,1)
         lantern(metal,glass,at,1.12)
      }
      // A crossed pick and hammer over the lintel.
      const c=spot(gate,0,3.36,-.2),side=new V(dn,0,-dx)
      for(const s of [-1,1]){
         const a=c.clone().addScaledVector(side,-s*.44),b=c.clone().addScaledVector(side,s*.44)
         a.y-=.3;b.y+=.34
         w.beam(a,b,.03,.03,0xa87848,0,1)
         if(s<0)piping(metal,[b.clone().addScaledVector(side,-.2).add(new V(0,-.13,0)),b.clone(),b.clone().addScaledVector(side,.22).add(new V(0,-.07,0))].map(p=>p.add(new V(-dx*.02,0,dn*.02))),.036,0x9a9096,6,3)
         else oval(metal,b,.1,.075,.075,0x9a9096,{segments:6,steps:4})
      }
   }
   roofed(26.1,126.6,21.05,20.6,132.4,2.18)
   roofed(-25.6,132.9,20.25,-19,136,2.14)
   // Berry's builders came here once. Their arch still holds the hill up.
   {
      const y=9.62,z=-43.95,p=new V(3,y,z)
      archRing(stones,p,2.74,2.5,2.42,.66,.92,0x7b6a6c,30)
      archRing(trim,p.clone().add(new V(0,0,.07)),2.68,2.5,2.36,.13,.2,0x574a52)
      archRing(trim,p.clone().add(new V(0,0,.1)),3.03,2.5,2.71,.17,.26,indigo)
      archRing(trim,p.clone().add(new V(0,0,.13)),3.08,2.5,2.76,.06,.2,honey)
      const seal=new V(3,y+5.3,z+.13)
      oval(trim,seal,.52,.58,.2,bronze);oval(trim,seal.clone().add(new V(0,0,.1)),.45,.5,.17,indigo)
      sigil(mark,seal.clone().add(new V(0,0,.29)),.4,wheat)
      for(const s of [-1,1]){
         // Four drums and a cap to each side, square to the road.
         for(let i=0;i<4;i++)loft(stones,[[i*.62,.56-.02*i,.56-.02*i],[i*.62+.05,.6-.02*i,.6-.02*i],[i*.62+.57,.59-.02*i,.59-.02*i],[i*.62+.62,.55-.02*i,.55-.02*i]],i%2?0x74646a:0x82716f,{origin:new V(3+s*3.28,y-.2,z+.1),segments:22,steps:1})
         panel(trim,new V(3+s*3.28,y+2.42,z+.1),1.36,.2,1.32,.1,.04,indigo);panel(trim,new V(3+s*3.28,y+2.55,z+.1),1.22,.08,1.2,.04,.02,honey)
         for(let k=0;k<3;k++)petal(mark,new V(3+s*3.28+(k-1)*.17,y+1.5,z+.73),new V(3+s*3.28+(k-1)*.24,y+1.95-.1*Math.abs(k-1),z+.74),new V(.075,0,0),honey,new V(0,0,.03))
      }

   }
   for(const o of braziers)basket(trim,o)
   // Hooks and hoists over the pool. Nothing hangs where a jump goes.
   for(const [x,n,y,l] of [[-3.6,57.6,28.4,8.2],[8.6,55.2,27.8,6.4],[10.2,66.6,28.2,9.4],[-2.2,67.9,28.3,5.6],[4.7,69.6,28.6,7.6],[-4.6,63.6,28.1,4.4]])chain(metal,new V(x,y,-n),l,1.7)
   for(const [x,n,y,l] of [[6.7,146.2,27.4,5.2],[1.2,147.3,27.2,3.4],[-.6,144.4,27.2,5.8],[8.8,143,26.6,3.8]])chain(metal,new V(x,y,-n),l,1.2)
   // A tub waits at the end of its line, with a few crates beside it.
   const box=new Carpenter(818),lump=new Draft(),tin=new Draft(),floor=(x:number,n:number)=>mine.floor(x,n)
   cart(box,tin,lump,new V(3.5,floor(3.5,147.7),-147.7),Math.PI/2+.05,r)
   const crate=(x:number,n:number,s:number,yaw:number,up=0)=>{
      const y=floor(x,n)+up,c=Math.cos(yaw),q=Math.sin(yaw),p=(a:number,h:number,b:number)=>new V(x+c*a+q*b,y+h,-n-q*a+c*b)
      for(const h of [0,1])for(const k of [-1,1]){
         box.beam(p(-s,h*2*s+.05*(1-2*h),k*s*.94),p(s,h*2*s+.05*(1-2*h),k*s*.94),.05,.05,0x6b452c,0,1);box.beam(p(k*s*.94,h*2*s+.05*(1-2*h),-s),p(k*s*.94,h*2*s+.05*(1-2*h),s),.05,.05,0x6b452c,0,1)
      }
      for(const k of [-1,1])for(let i=0;i<4;i++){
         const t=(i-1.5)*s*.48
         box.beam(p(t,.04,k*s*.88),p(t,2*s-.04,k*s*.88),s*.225,.026,i%2?0x8c613f:0x9c7049,0,1);box.beam(p(k*s*.88,.04,t),p(k*s*.88,2*s-.04,t),.026,s*.225,i%2?0x8c613f:0x9c7049,0,1)
      }
      for(let i=0;i<4;i++)box.beam(p((i-1.5)*s*.48,2*s-.02,-s*.9),p((i-1.5)*s*.48,2*s-.02,s*.9),s*.225,.026,0x94683f,0,1)
   }
   crate(6.1,148.35,.36,.3);crate(6.75,147.75,.3,-.4);crate(6.35,148.2,.25,.9,.74)

   const parts:[T.Object3D,T.Group][]=[
      [w.mesh(material(u,thin+grainPaint),'Pit props'),root],[metal.mesh(celPaint(u,thin+'rim=.14;'),'Iron and chain'),root],
      [glass.mesh(celPaint(u,thin+'add=C*(1.05+.12*sin(t*5.3+P.x*4.));diffuseOnly=.7;'),'Lantern glass'),root],
      [stones.mesh(material(u,masonry),'Arch stones'),root],[trim.mesh(celPaint(u,'rim=.3;'),'Bronze and indigo'),root],
      [mark.mesh(celPaint(u,'add=C*(.42+.08*sin(t*2.));'),'Star of the gate'),root],
      [box.mesh(material(u,grainPaint),'Tub and crates'),solid],[tin.mesh(celPaint(u,'rim=.34;'),'Wheels'),solid],
      [lump.mesh(obsidian(u),'Ore'),solid]
   ]
   for(const [m,to] of parts){if(to===root)m.userData.noClip=true;to.add(m)}

   const flags=new Flags(90177)
   for(const [x,n,a,c] of [[5.35,14.6,2.5,0x27709a],[-2.55,29.4,.5,0x27709a],[18.9,37.1,2.7,0xe39a2f],[-10.9,34.7,.6,0x27709a],[33.65,74.4,2.24,0xe39a2f],[39.2,107.6,.4,0xe39a2f],[-30.35,115.9,1.2,0x27709a],[-34.2,106.4,2.1,0xe39a2f]])flags.put(new V(x,relief(x,n),-n),a,2.4,c)
   const cloth=flags.group(u);cloth.traverse(o=>{o.userData.noClip=true})
   root.add(cloth,flames(u,braziers.map(o=>({x:o.x,n:o.n,y:o.y,s:o.s}))))
   root.userData.hung=hung
   return {root,solid}
}
// Dressed blocks: the courses follow the arch, so they read patchUV.
const masonry=`
   vec4 g=texture(randomField,vec2(P.x+P.z,P.y)*.33);
   vec3 s=brush(vec2(P.x+P.z*.7,P.y)*.36);
   float c=abs(fract(patchUV.y*13.)-.5)*2.;
   float gap=smoothstep(.86,.95,c);
   base=C*(.72+.5*g.r+.5*s.x)*(1.-.5*gap);
   base+=vec3(.05,.04,.032)*smoothstep(.7,.82,c)*(1.-gap)*g.b*2.;
   n=normalize(n+(g.gbr-.5)*.2*detail);
   rim=.22;rough=.9;`
