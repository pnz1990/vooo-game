import * as T from 'three'
import {loft,oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {V,TAU,clamp,mix,noise,rng,smooth,wrap} from '../math'
import type {Fields} from '../render/field'
import {material} from '../render/surface'

// Houses that have grown. A thick stalk with a round door, one or two windows
// that are lit in the evening, and a spotted cap for a roof.
export interface Cottage{
   seed?:number;radius?:number;high?:number;cap?:number
   roof?:number;walls?:number;dots?:number;door?:number
   /** Bearings of the windows, seen from the door. */
   windows?:readonly number[]
   chimney?:boolean
}
export function cottage(u:Fields,{seed=1,radius=1.55,high=2.35,cap=3.1,roof=0x7a3fa6,walls=0xe9dccb,dots=0xf4e4f2,door=0x5e8a4a,windows=[1.15,-1.25],chimney=true}:Cottage={}){
   const r=rng(seed*977+3),root=new T.Group(),wall=new Draft(),top=new Draft(),trim=new Draft(),glass=new Draft(),phase=r(0,TAU),lean=new V(r(-.18,.18),0,r(-.12,.12)),c=new T.Color(),p=new V()
   root.name='Toadstool house'
   const n=48,rows=20,skin=(a:number,f:number)=>radius*(1.16-.30*Math.sin(f*2.1)+.10*smooth(.85,1,f)+.26*smooth(.20,0,f)*(1-Math.exp(-((wrap(a)/.62)**2)))-.10*smooth(.42,.05,f)*Math.exp(-((wrap(a)/.62)**2)))*(1+.035*Math.sin(3*a+phase)+.02*Math.sin(7*a+f*4))
   const on=(a:number,y:number,out:number,to=new V())=>{const f=clamp(y/high),w=skin(a,f)+out;return to.set(Math.sin(a)*w+lean.x*f,y,Math.cos(a)*w+lean.z*f)}
   for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
      const f=j/rows,a=i%n/n*TAU,y=mix(-.5,high+.25,f)
      on(a,Math.max(0,y),0,p).setY(y)
      c.set(walls).multiplyScalar(.84+.22*noise(a*5+seed,y*.6)-.10*smooth(.5,0,y))
      wall.point(p,c,i/n*12,y,mix(.62,1,smooth(0,.7,y))*mix(1,.62,smooth(high*.72,high,y)),smooth(.75,.05,y),seed*.31%1)
   }
   wall.join(0,n,rows,true)
   // The cap: gills below, a rim that hangs, and spots that are a bit raised.
   const spots=Array.from({length:17},(_,k)=>[k*2.4+r(-.3,.3),.18+.74*Math.sqrt((k+.6)/17),r(.11,.21)] as const),tall=cap*.62,m=54,ribs=30,edge=10
   const dome=(a:number,f:number,to:V)=>{ // f: 0 the middle below, .34 the rim, 1 the top
      const under=f<.34,g=under?f/.34:(f-.34)/.66,w=(under?mix(radius*.72,cap,g):cap*Math.cos(g*Math.PI/2)**.72)*(1+.03*Math.sin(3*a+phase)+.022*Math.sin(5*a+1)),y=under?.10-.34*g*g+.03*Math.sin(a*18)*Math.sin(g*Math.PI):-.24+tall*Math.sin(g*Math.PI/2)**.92
      return to.set(Math.sin(a)*w+lean.x,high+y+.06*Math.sin(2*a+phase)*g*Number(!under)+.16*Math.sin(a*2+phase*2)*(under?g:1-g),Math.cos(a)*w+lean.z)
   }
   for(let j=0;j<=ribs;j++)for(let i=0;i<=m;i++){
      const f=j<=edge?j/edge*.34:.34+(j-edge)/(ribs-edge)*.66,a=i%m/m*TAU;dome(a,f,p)
      const under=f<.34
      if(under)c.set(0xd9b9cf).multiplyScalar(.62+.18*Math.sin(a*36)+.2*f);else c.set(roof).multiplyScalar(.80+.30*noise(a*2+seed,f*5)+.12*smooth(.7,1,f))
      top.point(p,c,a/TAU*18,f*4,under?.50+.4*(f/.34):mix(.86,1,f),under?0:smooth(.62,.34,f)*.4,seed*.17%1)
   }
   top.join(0,m,ribs,true)
   // Every spot is a small cushion that follows the dome.
   {
      const q=new V(),o=new V(),tone=new T.Color(dots)
      for(const [da,dl,dr] of spots){
         const k=top.count,rings=5,seg=20
         for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
            const e=j/rings,g=i%seg/seg*TAU,w=dr*e*(1+.10*Math.sin(g*2+da*3)+.06*Math.sin(g*3+dl*9)),x=dl*Math.cos(da)+w*Math.cos(g),z=dl*Math.sin(da)+w*Math.sin(g),l=Math.min(.995,Math.hypot(x,z))
            dome(Math.atan2(z,x),.34+.66*(1-l),q);o.set((q.x-lean.x)/cap,(q.y-high)/tall*.8+.15,(q.z-lean.z)/cap).normalize()
            q.addScaledVector(o,.085*Math.sqrt(Math.max(0,1-e*e))-.03*smooth(.86,1,e))
            top.point(q,c.copy(tone).multiplyScalar(mix(1,.80,smooth(.6,1,e))),da+e,i/seg*2,.95,.2,seed*.17%1)
         }
         top.join(k,seg,rings,true)
      }
   }
   // Door and windows are rounds with a frame of wood. They stand proud of the wall.
   const wood=new T.Color(0x7d553c)
   const disc=(b:Draft,a:number,y:number,half:number,tallness:number,out:number,ink:(c:T.Color,s:number,t:number)=>void)=>{
      const first=b.count,k=12,ro=9;for(let j=0;j<=ro;j++)for(let i=0;i<=k;i++){const s=i/k*2-1,t_=j/ro,w=half*Math.sqrt(Math.max(0,1-Math.max(0,(t_-.52)/.48)**2)),yy=y+t_*tallness;on(a+s*w/radius/1.02,yy,out,p);ink(c,s,t_);b.point(p,c,s,t_,.9,0,0)}
      b.join(first,k,ro)
   }
   const arch=(a:number,y:number,half:number,tallness:number,w:number)=>{
      const line=[];for(let i=0;i<=18;i++){const q=i/18*Math.PI,s=-Math.cos(q),t_=i<=0||i>=18?0:.52+.48*Math.sin(q);line.push(ring(on(a+s*half/radius/1.02,y+t_*tallness,.05),w))}
      sweep(trim,line,wood,{sides:7,divisions:44})
   }
   disc(trim,0,.02,.56,1.62,.035,(k,s)=>k.set(door).multiplyScalar(.86+.16*Math.sin(Math.floor((s+1)*3.5)*2.3)-.35*Number(Math.abs(((s+1)*3.5)%1-.5)>.45)))
   arch(0,.02,.60,1.70,.085);oval(trim,on(.23,.82,.10),.055,.055,.055,0xf0c85a,{segments:10,steps:7})
   for(const a of windows){
      disc(glass,a,1.02,.30,.62,.03,k=>k.set(0xffd98a));arch(a,1.0,.33,.68,.06)
      sweep(trim,[ring(on(a,1.0,.055),.024),ring(on(a,1.62,.055),.024)],wood,{sides:5,divisions:4});sweep(trim,[ring(on(a-.21,1.30,.055),.022),ring(on(a+.21,1.30,.055),.022)],wood,{sides:5,divisions:5})
      sweep(trim,[ring(on(a-.27,.98,.10),.05),ring(on(a+.27,.98,.10),.05)],wood,{sides:6,divisions:6})
   }
   for(let i=0;i<3;i++){const w=.92-.16*i;loft(trim,[[-.2,w,.42],[.0,w,.42],[.09-.0*i,w*.97,.40],[.10,0,0]],0x8f8599,{origin:new V(0,.02+.0*i,radius*1.30+.46-.0*i-.24*i),segments:18,steps:2})}
   if(chimney){const a=2.4,q=new V();dome(a,.72,q);loft(trim,[[-.5,.20,.20],[.5,.19,.19],[.62,.25,.25],[.74,.25,.25],[.76,.14,.14],[.60,.13,.13]],0x8f7f92,{origin:q,segments:12,steps:2})}
   const rough=material(u,/*glsl*/`
      vec4 g=texture(randomField,vec2(patchUV.x*.34,patchUV.y*.12)),h=texture(randomField,vec2(patchUV.x*1.4,patchUV.y*.30));
      base*=.72+.40*g.r+.24*(h.g-.5);
      base=mix(base,mix(dye(vec3(.16,.24,.13)),dye(vec3(.52,.58,.21)),g.g),sat(A.y*1.1*smoothstep(.35,.62,h.r+.3*A.y)));
      n=normalize(n+(h.rgb-.5)*.24);ao=A.x;thin=.12;rim=.2;rough=.95;`)
   const paint=celPaint(u,'vec4 g_=texture(randomField,P.xz*.6+P.y*.3);base*=.84+.30*g_.r;rim=.24;')
   const lit=celPaint(u,'float f_=.93+.07*sin(t*2.7+P.x*3.);add=C*vec3(1.15,.86,.50)*mix(1.25,.22+.30*gold,day)*f_;rim=0.;')
   root.add(wall.mesh(rough,'House walls'),top.mesh(paint,'House roof'),trim.mesh(celPaint(u),'House trim'),glass.mesh(lit,'House windows'))
   return root
}
