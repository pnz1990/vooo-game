import * as T from 'three'
import {V,TAU,clamp,mix} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import type {Kit,Stuffs} from './kit'
import {eater,feedY,landingY} from './plan'
import {at,brass,copper,cream,ink} from './smith'

// Where the great belt begins and where it ends. The parcels come out of one
// mouth, high over the water, and at the landing another one eats them: a good
// old machine with two gauges for eyes, that has been hungry for eighty years.
const teal=0x2f7f78,deep=0x215c58,red=0xc8442f,leather=0x6b4327,night=0x1d1512
// The opening: half its width, where its arch begins, and how far that rises.
export const mouth={half:1.14,spring:1.02,rise:.46} as const
type Place=(u:number,y:number,q:number)=>V
// `u` to the east, `y` up from the belt, `q` into the machine.
export const atEater:Place=(u,y,q)=>at(eater.x+u,eater.n1-q,landingY+y)
export const atHopper:Place=(u,y,q)=>at(35+u,56.96+q,feedY+y)
// Round such an arch, from the foot in the west to the foot in the east.
type Arch={half:number;spring:number;rise:number}
const round=({half,spring,rise}:Arch,o=0)=>(f:number):[number,number]=>{
   const h=half+o,r=rise+o,bow=Math.PI*Math.sqrt((h*h+r*r)/2),whole=2*spring+bow,s=f*whole
   if(s<spring)return [-h,s]
   if(s>spring+bow)return [h,whole-s]
   const g=(s-spring)/bow*Math.PI;return [-Math.cos(g)*h,spring+Math.sin(g)*r]
}
const steps=44
// A skin over a row of such arches, each [how much wider, how deep].
function skin(d:Draft,p:Place,a:Arch,rows:readonly (readonly [number,number])[],tone:number,flip:boolean,ao=(_:number):number=>1){
   const k=d.count,c=ink(tone)
   rows.forEach(([o,q],j)=>{const line=round(a,o);for(let i=0;i<=steps;i++){const [u,y]=line(i/steps);d.point(p(u,y,q),c,i/steps*5,q,ao(j/(rows.length-1)),0,0)}})
   d.join(k,steps,rows.length-1,flip)
}
const loop=(d:Draft,p:Place,a:Arch,o:number,q:number,r:number,tone:number,flat=r)=>sweep(d,Array.from({length:33},(_,i)=>{const [u,y]=round(a,o)(i/32);return hoop(p(u,y,q),r,flat)}),ink(tone),{sides:9,divisions:64,length:1})
// The lips, and the dark behind them.
function lips(k:Kit,p:Place,flip:boolean,far:number){
   skin(k.enamel,p,mouth,[[.24,.0],[.25,-.09],[.20,-.15],[.10,-.16],[.02,-.12],[0,-.04],[0,far]],red,flip,f=>f>.9?.35:1)
   loop(k.brass,p,mouth,.245,-.03,.045,brass)
   // The night in there has a back, and a floor of the same belt.
   const d=k.enamel,n=d.count,c=ink(night);d.point(p(0,.5,far),c,0,0,.4,0,0)
   for(let i=0;i<=steps;i++){const [u,y]=round(mouth)(i/steps);d.point(p(u,y,far),c,u,y,.4,0,0)}
   for(let i=0;i<steps;i++)flip?d.triangle(n,n+2+i,n+1+i):d.triangle(n,n+1+i,n+2+i)
   for(let i=0;i<9;i++){const f=(i+.5)/9,[u,y]=round(mouth,.13)(f);oval(k.brass,p(u,y,-.165),.034,.034,.034,brass,{segments:10,steps:5})}
}
export function hopperMouth(k:Kit){
   const p:Place=(u,y,q)=>atHopper(u,y,q)
   lips(k,p,true,.01)
   // A little roof of tin, against the rain, and two brackets that carry it.
   const n=k.enamel.count,c=ink(teal),m=20
   for(const [o,q,y] of [[.42,0,.10],[.46,-.34,.06],[.50,-.62,-.02],[.49,-.64,-.06],[.44,-.34,.01],[.40,0,.05]] as const)for(let i=0;i<=m;i++){const g=mix(.10,.90,i/m)*Math.PI;k.enamel.point(p(-Math.cos(g)*(mouth.half+o),mouth.spring+Math.sin(g)*(mouth.rise+o)+y,q),c,i/m*4,q,1,0,0)}
   k.enamel.join(n,m,5,false)
   for(const s of [-1,1])sweep(k.iron,[p(s*1.50,.62,-.02),p(s*1.54,.72,-.26),p(s*1.50,1.02,-.44),p(s*1.44,1.24,-.50)].map(o=>hoop(o,.045)),ink(0x4b3a30),{sides:8,divisions:18,length:1})
}
export function eaterOf(k:Kit){
   const p=atEater,{enamel,iron,brass:b}=k,H:Arch={half:1.52,spring:1.18,rise:1.44},L=eater.long
   lips(k,p,false,1.5)
   // The front, a little rounder than flat, and the drum of its body.
   {
      const d=enamel,n=d.count,rows=7,c=ink(cream);for(let j=0;j<=rows;j++){const f=j/rows,out=round(H,-.10),in_=round(mouth,.22);for(let i=0;i<=steps;i++){const [a,y]=in_(i/steps),[e,z]=out(i/steps);d.point(p(mix(a,e,f),mix(y,z,f),-.05*Math.sin(f*Math.PI)),c,mix(a,e,f),mix(y,z,f),mix(.7,1,clamp(Math.min(f,1-f)*5)),0,0)}}
      d.join(n,steps,rows,false)
   }
   skin(enamel,p,H,[[-.10,0],[-.03,.02],[.0,.08],[.01,.6],[.01,L*.5],[.01,L-.5],[-.02,L-.16],[-.14,L-.04],[-.42,L],[-1.0,L+.04],[-1.40,L+.05]],teal,false,f=>f<.1?.8:1)
   loop(b,p,H,-.03,.02,.062,brass)
   for(const q of [.52,L*.5,L-.42]){loop(iron,p,H,.02,q,.045,0x4b3a30,.11);for(let i=1;i<16;i++){const [u,y]=round(H,.07)(i/16);oval(b,p(u,y,q),.036,.036,.036,brass,{segments:9,steps:5})}}
   // It stands on two runners.
   for(const s of [-1,1])sweep(iron,[p(s*1.36,.07,-.10),p(s*1.36,.07,L*.5),p(s*1.36,.07,L+.08)].map(o=>hoop(o,.10,.15)),ink(0x4b3a30),{sides:8,divisions:6,length:1})
   // Two gauges look at whoever comes along. One of them has a tired lid.
   for(const s of [-1,1]){
      const c=(q:number,h=0,v=0)=>p(s*.54+h,2.00+v,q),r=.30
      b.drum(c(.03),c(-.13),r*1.06,brass,{sides:26});sweep(b,Array.from({length:25},(_,i)=>{const g=i/24*TAU;return hoop(c(-.14,Math.cos(g)*r,Math.sin(g)*r),.052)}),ink(brass),{sides:8,divisions:40,length:1})
      {const n=k.bulb.count,tone=ink(0xffdf9f);k.bulb.point(c(-.150),tone,0,0,1,1,0);for(let i=0;i<=24;i++){const g=i/24*TAU;k.bulb.point(c(-.138,Math.cos(g)*r*.94,Math.sin(g)*r*.94),tone,0,0,1,1,0)}for(let i=0;i<24;i++)k.bulb.triangle(n,n+1+i,n+2+i)}
      for(let i=0;i<9;i++){const g=mix(-.7,Math.PI+.7,i/8);iron.beam(c(-.156,Math.cos(g)*r*.62,Math.sin(g)*r*.62),c(-.156,Math.cos(g)*r*.80,Math.sin(g)*r*.80),.011,.014,0x3a2a22)}
      const w=s>0?2.35:1.75;iron.beam(c(-.17,-Math.cos(w)*.05,-Math.sin(w)*.05),c(-.17,Math.cos(w)*r*.66,Math.sin(w)*r*.66),.018,.02,0xa83a28);oval(iron,c(-.18),.04,.04,.03,0x3a2a22,{segments:12,steps:6})
      // The lid, and a brow of brass.
      const n=enamel.count,tone=ink(deep),low=s>0?.10:-.02;for(let j=0;j<=5;j++)for(let i=0;i<=14;i++){const g=mix(low,Math.PI-low,i/14),f=j/5;enamel.point(c(mix(-.10,-.27,Math.sin(f*1.4)),Math.cos(g)*r*1.13,mix(Math.sin(g)*r*1.13,Math.max(low>0?-.02:.10,.0)+Math.sin(g)*r*(low>0?.30:.55),f)),tone,i/14,f,mix(1,.6,f),0,0)}
      enamel.join(n,14,5,false)
   }
   // A nose: the valve, with a small red wheel.
   {const c=p(0,1.92,-.05),o=p(0,1.92,-.30);iron.drum(c,o,.07,0x6a4636,{sides:12});sweep(enamel,Array.from({length:17},(_,i)=>{const g=i/16*TAU;return hoop(p(Math.cos(g)*.17,1.92+Math.sin(g)*.17,-.28),.032)}),ink(red),{sides:8,divisions:28,length:1});for(const g of [.3,.3+TAU/3,.3+TAU*2/3])enamel.beam(o,p(Math.cos(g)*.16,1.92+Math.sin(g)*.16,-.28),.022,.022,red);oval(b,p(0,1.92,-.31),.055,.055,.04,brass,{segments:12,steps:6})}
   // On its back a pipe as thick as a barrel goes down through the floor.
   {
      const x=eater.x,n=eater.pipe.n,r=eater.pipe.r;sweep(iron,[p(0,1.28,L-.05),p(0,1.30,L+.14),p(0,1.24,L+.42),p(0,.98,eater.n1-n-.10),p(0,.60,eater.n1-n),p(0,-.12,eater.n1-n)].map(o=>hoop(o,r)),ink(copper),{sides:22,divisions:26,length:1,level:false})
      iron.lathe(x,n,[[r+.02,landingY+.36],[r+.09,landingY+.34],[r+.09,landingY+.24],[r+.02,landingY+.22],[r+.03,landingY+.12],[r+.26,landingY+.10],[r+.30,landingY+.05],[r+.29,landingY]],brass,30);for(let i=0;i<10;i++){const g=i/10*TAU;oval(b,at(x+Math.sin(g)*(r+.18),n+Math.cos(g)*(r+.18),landingY+.115),.035,.03,.035,brass,{segments:9,steps:5})}
      loop(b,(u,y,q)=>p(u,y+1.28,q),{half:r+.04,spring:0,rise:r+.04},0,L+.03,.05,brass);loop(b,(u,y,q)=>p(u,1.28-y,q),{half:r+.04,spring:0,rise:r+.04},0,L+.03,.05,brass)
   }
   // A whistle, and a pressure pot beside it.
   {
      const [x,n]=[eater.x-.62,eater.n1-.95],y=landingY+2.42;b.lathe(x,n,[[.17,y],[.16,y+.10],[.09,y+.14],[.08,y+.34],[.14,y+.38],[.15,y+.62],[.10,y+.70],[.04,y+.74],[.05,y+.80],[0,y+.82]],brass,18)
      const [z,m]=[eater.x+.50,eater.n1-1.9],w=landingY+2.50;iron.lathe(z,m,[[.36,w-.14],[.38,w+.05],[.40,w+.34],[.30,w+.56],[.12,w+.66],[.09,w+.80],[.17,w+.86],[.17,w+.92],[0,w+.96]],copper,24);iron.lathe(z,m,[[.40,w+.09],[.435,w+.11],[.435,w+.17],[.40,w+.19]],brass,24)
      sweep(iron,[at(x,n-.10,y+.05),at(x+.20,n-.45,y+.24),at(z-.45,m+.25,w+.20),at(z-.36,m,w+.18)].map(o=>hoop(o,.045)),ink(copper),{sides:9,divisions:26,length:1})
   }
   // Coal is long out of fashion: it turns by a wheel at its side.
   {
      const c=(q:number,y:number,o=0)=>p(1.62+o,y,q),q0=1.55,y0=1.02;iron.drum(p(1.48,y0,q0),p(1.84,y0,q0),.09,0x6a4636,{sides:12});sweep(enamel,Array.from({length:33},(_,i)=>{const g=i/32*TAU;return hoop(c(q0+Math.cos(g)*.62,y0+Math.sin(g)*.62,.12),.05,.085)}),ink(red),{sides:9,divisions:56,length:1})
      for(let i=0;i<6;i++){const g=i/6*TAU+.2;sweep(enamel,[c(q0+Math.cos(g)*.10,y0+Math.sin(g)*.10,.12),c(q0+Math.cos(g+.16)*.36,y0+Math.sin(g+.16)*.36,.12),c(q0+Math.cos(g)*.60,y0+Math.sin(g)*.60,.12)].map((o,j)=>hoop(o,[.06,.045,.055][j])),ink(red),{sides:7,divisions:8,length:1})}
      oval(b,c(q0,y0,.22),.05,.12,.12,brass,{segments:14,steps:7})
   }
}
// Strips of leather before each mouth. A parcel lifts them, and they fall
// back behind it and swing for a while.
const many=6,wide=2*mouth.half/many
export class Flaps{
   readonly root=new T.Group()
   private hung:{node:T.Object3D;a:number;v:number;i:number}[]=[]
   constructor(m:Stuffs,p:Place,deep:number){
      this.root.name='Flaps'
      for(let i=0;i<many;i++){
         const u=(i+.5-many/2)*wide,top=mouth.spring+mouth.rise*Math.sqrt(Math.max(0,1-(u/mouth.half)**2))+.03,long=top-.09,d=new Draft(),c=ink(i%2?leather:0x75492b),w=wide*.5-.008
         for(const [z,s] of [[.014,1],[-.014,-1]] as const){const k=d.count,rows=8;for(let j=0;j<=rows;j++)for(let e=0;e<=4;e++){const f=j/rows,x=(e/4*2-1)*w,cut=f>.94?.02*Math.abs(e-2)*.5:0;d.point(new V(x,-long*f+cut,z*(1+.3*Math.cos(x/w*1.5))+.012*Math.sin(f*5+i*2)),c,x,f*long,mix(.55,1,clamp(f*3)),0,0)}d.join(k,4,rows,s>0)}
         const o=d.mesh(m.enamel,'Flap');o.position.copy(p(u,top,deep+.012*(i%2)));this.root.add(o);this.hung.push({node:o,a:0,v:0,i})
      }
   }
   // `near`: how far the middle of the next parcel is past the leather.
   step(dt:number,near:number){
      for(const o of this.hung){
         const late=.03*((o.i*5)%3),lifted=near>-.60+late&&near<.66+late,want=lifted?mix(.62,1.12,clamp((near+.6)*2.2)):0
         o.v+=((want-o.a)*(lifted?420:90)-o.v*(lifted?34:3.4))*dt;o.a+=o.v*dt;o.node.rotation.x=-o.a
      }
   }
}
