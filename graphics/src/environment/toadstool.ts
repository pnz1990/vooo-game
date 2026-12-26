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
   /** How high the ground lies before the door, seen from the house: x to the side, z away from it. */
   lie?(x:number,z:number):number
}
/** A worn stone before the door, and two more on the way to it: to the side, how far from the door, half as wide and as
 * deep as this, and how much of it stands out of the ground. */
const doorstones=[[0,.45,.82,.47,.13],[.15,1.37,.56,.38,.065],[-.13,2.13,.43,.33,.04]] as const,sill=1.06
/** How far it is to the nearest of them, below zero on a stone. What lies between the first and the door counts as stone. */
export function toDoorstone({radius=1.55}:Cottage,x:number,z:number){
   return doorstones.reduce((d,[a,far,w,deep],i)=>{const c=z-radius*sill-far;return Math.min(d,(Math.hypot((x-a)/w,(i||z<0?c:Math.max(0,c))/deep)-1)*(w+deep)/2)},9)
}
// A.y: 0 the frames, .5 the boards of a door, with patchUV from side to side and from the ground up, 1 stone. A.z: the
// rim of a stone, where the moss creeps up.
const joinery=/*glsl*/`
   if(A.y>.75){
      vec4 g_=texture(randomField,P.xz*.71+P.y*.4),h_=texture(randomField,P.xz*2.3-P.y*1.1);
      base*=.70+.46*g_.r+.34*(h_.g-.5);
      base=mix(base,mix(dye(vec3(.18,.25,.13)),dye(vec3(.44,.50,.20)),h_.r),smoothstep(.60,.86,g_.g*.46+h_.b*.20+A.z*.46)*sat(n.y+.5)*.80);
      n=normalize(n+(h_.rgb-.5)*.42);
   }else{
      float board_=(patchUV.x+1.)*3.5,own_=A.y>.25?fract(sin(floor(board_)*12.99)*437.5):.5;
      vec4 g_=texture(randomField,vec2(patchUV.x+own_*.37,patchUV.y*.13+own_)),h_=texture(randomField,vec2(patchUV.x*3.,patchUV.y*.38+own_));
      base*=.72+.36*g_.r+.32*(h_.g-.5)+.26*(own_-.5);
      base*=1.-.34*smoothstep(.56,.68,h_.r*.6+g_.b*.4);
      if(A.y>.25)base*=1.-.52*smoothstep(.40,.49,abs(fract(board_)-.5));
      n=normalize(n+(h_.rgb-.5)*.2);
   }
   ao=A.x;rim=.22;`
/** Spots push each other aside until there is skin between any two, and none hangs over the rim. */
function apart(spots:{x:number;z:number;w:number}[]){
   const room=1.24
   for(let n=0;n<60;n++){
      for(const [i,o] of spots.entries())for(const q of spots.slice(0,i)){
         const x=o.x-q.x,z=o.z-q.z,d=Math.hypot(x,z)||.001,push=((o.w+q.w)*room-d)*.5
         if(push>0){o.x+=x/d*push;o.z+=z/d*push;q.x-=x/d*push;q.z-=z/d*push}
      }
      for(const o of spots){const far=Math.hypot(o.x,o.z),most=.92-o.w*1.16;if(far>most){o.x*=most/far;o.z*=most/far}}
   }
   // Where there is no more room, they are smaller.
   for(const [i,o] of spots.entries())for(const q of spots.slice(0,i)){const f=Math.hypot(o.x-q.x,o.z-q.z)/((o.w+q.w)*1.18);if(f<1){o.w*=f;q.w*=f}}
   return spots
}
export function cottage(u:Fields,{seed=1,radius=1.55,high=2.35,cap=3.1,roof=0x7a3fa6,walls=0xe9dccb,dots=0xf4e4f2,door=0x5e8a4a,windows=[1.15,-1.25],chimney=true,lie}:Cottage={}){
   const r=rng(seed*977+3),root=new T.Group(),wall=new Draft(),top=new Draft(),trim=new Draft(),glass=new Draft(),phase=r(0,TAU),lean=new V(r(-.18,.18),0,r(-.12,.12)),c=new T.Color(),p=new V()
   root.name='Toadstool house'
   const n=48,rows=30,low=18,skin=(a:number,f:number)=>radius*(1.16-.30*Math.sin(f*2.1)+.10*smooth(.85,1,f)+.26*smooth(.20,0,f)*(1-Math.exp(-((wrap(a)/.62)**2)))-.10*smooth(.42,.05,f)*Math.exp(-((wrap(a)/.62)**2)))*(1+.035*Math.sin(3*a+phase)+.02*Math.sin(7*a+f*4))
   // Below the cap it wears a collar, as such stalks do. Behind that it goes into the gills, and nobody sees how.
   const on=(a:number,y:number,out:number,to=new V())=>{const f=clamp(y/high),w=skin(a,f)+out+.085*Math.exp(-(((y-high+.02)/.075)**2));return to.set(Math.sin(a)*w+lean.x*f,y,Math.cos(a)*w+lean.z*f)}
   for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
      const a=i%n/n*TAU,y=j<low?mix(-.5,high-.42,j/low):mix(high-.42,high+.25,(j-low)/(rows-low))
      on(a,Math.max(0,y),0,p).setY(y)
      c.set(walls).multiplyScalar(.84+.22*noise(a*5+seed,y*.6)-.10*smooth(.5,0,y))
      wall.point(p,c,i/n*12,y,mix(.62,1,smooth(0,.7,y))*mix(1,.62,smooth(high*.72,high,y)),smooth(.75,.05,y),seed*.31%1)
   }
   wall.join(0,n,rows,true)
   // The cap: gills below, a rim that hangs, and spots that are a bit raised.
   const spots=apart(Array.from({length:17},(_,k)=>{const a=k*2.4+r(-.3,.3),d=.18+.74*Math.sqrt((k+.6)/17),w=r(.085,.205);return {x:d*Math.cos(a),z:d*Math.sin(a),w}})).map(o=>[Math.atan2(o.z,o.x),Math.hypot(o.x,o.z),o.w] as const),tall=cap*.62,m=90,ribs=38,edge=14,soft=new V()
   const dome=(a:number,f:number,to:V)=>{ // f: 0 the middle below, .34 the rim, 1 the top
      const under=f<.34,g=under?f/.34:(f-.34)/.66,w=(under?mix(radius*.72,cap,g):cap*Math.cos(g*Math.PI/2)**.72)*(1+.03*Math.sin(3*a+phase)+.022*Math.sin(5*a+1)),y=under?.10-.34*g*g+.03*Math.sin(a*18)*Math.sin(g*Math.PI)*smooth(.30,.55,g):-.24+tall*Math.sin(g*Math.PI/2)**.92
      return to.set(Math.sin(a)*w+lean.x,high+y+.06*Math.sin(2*a+phase)*g*smooth(1,.55,g)*Number(!under)+.16*Math.sin(a*2+phase*2)*(under?g:1-g),Math.cos(a)*w+lean.z)
   }
   // Its lip is rolled, not cut: near the rim every point is the mean of those beside it, and there the rows lie close.
   const lip=(a:number,f:number,to:V)=>{const d=.07-Math.abs(f-.34);if(d<=0)return dome(a,f,to);to.set(0,0,0);for(const [k,w] of [[-1,.17],[-.5,.22],[0,.22],[.5,.22],[1,.17]] as const)to.addScaledVector(dome(a,f+k*d*(k>0?1:1.25),soft),w);return to}
   for(let j=0;j<=ribs;j++)for(let i=0;i<=m;i++){
      const e=j/edge-1,g=(j-edge)/(ribs-edge),f=j<=edge?.34*(1-Math.pow(-e,1.5)):.34+.66*Math.pow(g,1.35),a=i%m/m*TAU;lip(a,f,p)
      const under=f<.34
      if(under)c.set(0xd9b9cf).multiplyScalar(.62+.18*Math.sin(a*36)+.2*f);else c.set(roof).multiplyScalar(.80+.30*noise(a*2+seed,f*5)+.12*smooth(.7,1,f))
      top.point(p,c,a/TAU*18,f*4,under?.50+.4*(f/.34):mix(.86,1,f),under?0:smooth(.62,.34,f)*.4,seed*.17%1)
   }
   top.join(0,m,ribs,true)
   // Every spot is a small cushion that follows the dome.
   {
      const q=new V(),o=new V(),tone=new T.Color(dots)
      // How far one has to walk from the very top: measured like that, a round spot stays round wherever it lies.
      const paces=[0],steps=96,side=(i:number)=>{const h=(1-i/steps)*Math.PI/2;return [cap*Math.max(0,Math.cos(h))**.72,tall*Math.sin(h)**.92] as const}
      for(let i=1;i<=steps;i++){const [x,y]=side(i-1),[x1,y1]=side(i);paces.push(paces[i-1]+Math.hypot(x1-x,y1-y))}
      const down=(l:number)=>{const s=l*paces[steps];let i=1;while(i<steps&&paces[i]<s)i++;return (i-1+(s-paces[i-1])/(paces[i]-paces[i-1]))/steps}
      for(const [da,dl,dr] of spots){
         const k=top.count,rings=7,seg=60
         for(let j=0;j<=rings;j++)for(let i=0;i<=seg;i++){
            // The rows lie close where it bends down.
            const e=Math.sin(j/rings*Math.PI/2),g=i%seg/seg*TAU,w=dr*e*(1+.10*Math.sin(g*2+da*3)+.06*Math.sin(g*3+dl*9)),x=dl*Math.cos(da)+w*Math.cos(g),z=dl*Math.sin(da)+w*Math.sin(g),l=Math.min(.995,Math.hypot(x,z))
            lip(Math.atan2(z,x),.34+.66*(1-down(l)),q);o.set((q.x-lean.x)/cap,(q.y-high)/tall*.8+.15,(q.z-lean.z)/cap).normalize()
            q.addScaledVector(o,.085*Math.sqrt(Math.max(0,1-e*e))-.045*smooth(.82,1,e))
            top.point(q,c.copy(tone).multiplyScalar(mix(1,.80,smooth(.6,1,e))),da+e,i/seg*2,.95,1,seed*.17%1)
         }
         top.join(k,seg,rings,true)
      }
   }
   // Door and windows are rounds with a frame of wood. They stand proud of the wall.
   const wood=new T.Color(0x7d553c)
   const disc=(b:Draft,a:number,y:number,half:number,tallness:number,out:number,ink:(c:T.Color,s:number,t:number)=>void,kind=0)=>{
      // Straight up to the arch, and then round it in even steps. Its boards stay upright all the way.
      const first=b.count,k=20,up=7,ro=up+13;for(let j=0;j<=ro;j++)for(let i=0;i<=k;i++){const s=i/k*2-1,q=Math.max(0,j-up)/(ro-up)*Math.PI/2,t_=j<up?.52*j/up:.52+.48*Math.sin(q),w=half*Math.cos(q),yy=y+t_*tallness;on(a+s*w/radius/1.02,yy,out,p);ink(c,s,t_);b.point(p,c,s*w/half,t_,.9,kind,0)}
      b.join(first,k,ro)
   }
   const arch=(a:number,y:number,half:number,tallness:number,w:number)=>{
      const line=[];for(let i=0;i<=18;i++){const q=i/18*Math.PI,s=-Math.cos(q),t_=i<=0||i>=18?0:.52+.48*Math.sin(q);line.push(ring(on(a+s*half/radius/1.02,y+t_*tallness,.05),w))}
      sweep(trim,line,wood,{sides:7,divisions:44})
   }
   disc(trim,0,.02,.575,1.655,.035,k=>k.set(door),.5)
   arch(0,.02,.60,1.70,.085);oval(trim,on(.23,.82,.10),.055,.055,.055,0xf0c85a,{segments:10,steps:7})
   for(const a of windows){
      disc(glass,a,1.02,.31,.645,.03,k=>k.set(0xffd98a));arch(a,1.0,.33,.68,.06)
      sweep(trim,[ring(on(a,1.0,.055),.024),ring(on(a,1.62,.055),.024)],wood,{sides:5,divisions:4});sweep(trim,[ring(on(a-.21,1.30,.055),.022),ring(on(a+.21,1.30,.055),.022)],wood,{sides:5,divisions:5})
      sweep(trim,[ring(on(a-.27,.98,.10),.05),ring(on(a+.27,.98,.10),.05)],wood,{sides:6,divisions:6})
   }
   doorstones.forEach(([x,far,w,d,out],i)=>{
      const z=radius*sill+far,low=lie?.(x,z)??0,top=i?out:Math.max(out,.13-low),own=seed*3.1+i*7
      loft(trim,[[-.34,w,d],[top-.075,w*1.03,d*1.04],[top-.022,w*.98,d*.97],[top,w*.90,d*.88],[top+.006,w*.55,d*.55],[top+.004,0,0]],[0x8f8599,0x9a8fa0,0x857b90][i],{origin:new V(x,low,z),segments:40,steps:3,
         deform:(p,a,y)=>{const k=1+.20*(noise(Math.cos(a)*1.5+own,Math.sin(a)*1.5+own*.7)-.5)+.07*(noise(Math.cos(a)*4.1+own,Math.sin(a)*4.1)-.5);p.x*=k;p.z*=k;p.y+=.030*(noise(p.x*2.6+own,p.z*2.6)-.5)*smooth(top-.08,top,y)},
         mask:(_,y,v)=>[mix(.42,1,smooth(top-.13,top-.01,y)),1,smooth(1,.55,v)]})
   })
   if(chimney){const a=2.4,q=new V();dome(a,.72,q);loft(trim,[[-.5,.20,.20],[.5,.19,.19],[.62,.25,.25],[.74,.25,.25],[.76,.14,.14],[.60,.13,.13]],0x8f7f92,{origin:q,segments:16,steps:2,mask:()=>[.95,1,0]})}
   const rough=material(u,/*glsl*/`
      vec4 g=texture(randomField,vec2(patchUV.x*.34,patchUV.y*.12)),h=texture(randomField,vec2(patchUV.x*1.4,patchUV.y*.30));
      base*=.72+.40*g.r+.24*(h.g-.5);
      base=mix(base,mix(dye(vec3(.16,.24,.13)),dye(vec3(.52,.58,.21)),g.g),sat(A.y*1.1*smoothstep(.35,.62,h.r+.3*A.y)));
      n=normalize(n+(h.rgb-.5)*.24);ao=A.x;thin=.12;rim=.2;rough=.95;calm=1.;`)
   // The steps in the light of small figures would be rings on something this round and this big.
   const paint=material(u,/*glsl*/`
      vec4 g_=texture(randomField,P.xz*.6+P.y*.3),h_=texture(randomField,vec2(patchUV.x*.42,patchUV.y*.16));
      vec3 s_=brush(P.xz*.34+P.y*vec2(.21,.17))*detail;
      float spot_=step(.9,A.y);
      base*=.86+.26*g_.r+.24*s_.x+mix(.30*(h_.g-.5),.10*(g_.g-.5),spot_);
      base*=mix(1.12,1.36,spot_)*(1.+.10*smoothstep(-.1,.9,n.y));
      n=normalize(n+(g_.gbr-.5)*.12);ao=A.x;thin=.16;rim=.24;rough=.9;calm=.35+.65*spot_;`)
   const lit=celPaint(u,'float f_=.93+.07*sin(t*2.7+P.x*3.);add=C*vec3(1.15,.86,.50)*mix(1.25,.22+.30*gold,day)*f_;rim=0.;')
   root.add(wall.mesh(rough,'House walls'),top.mesh(paint,'House roof'),trim.mesh(celPaint(u,joinery),'House trim'),glass.mesh(lit,'House windows'))
   return root
}
