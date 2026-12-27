import * as T from 'three'
import {oval} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {V,clamp,damp,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'

// A frog of jelly, wide as it is high, that chews all day. It looks along z; one unit is how high it sits.
export interface FrogLook{skin:number;belly:number;spots:number;bow?:number}
export class Frog{
   readonly root=new T.Group()
   private readonly body=new T.Group()
   private readonly throat:T.Mesh
   private readonly lids:T.Mesh
   private puff=0
   constructor(u:Fields,{skin,belly,spots,bow}:FrogLook){
      const b=new Draft(),f=new Draft(),s=new T.Color(skin),dark=s.clone().multiplyScalar(.72),pale=new T.Color(belly)
      oval(b,new V(0,.40,-.04),.52,.42,.48,skin,{segments:40,steps:26,pigment:(c,_a,_y)=>{void _a;void _y;return c}})
      for(let i=0;i<b.count;i++){const y=b.p[3*i+1],z=b.p[3*i+2],k=smooth(.10,.36,z)*smooth(.60,.36,y);b.c[3*i]+=(pale.r-b.c[3*i])*k;b.c[3*i+1]+=(pale.g-b.c[3*i+1])*k;b.c[3*i+2]+=(pale.b-b.c[3*i+2])*k}
      for(const e of [-1,1]){
         oval(b,new V(e*.25,.80,.10),.155,.155,.15,skin,{segments:28,steps:18})
         // Folded hind legs, and hands on the ground between them.
         oval(b,new V(e*.47,.19,-.06),.17,.20,.29,skin,{segments:28,steps:18});oval(b,new V(e*.53,.045,.21),.12,.045,.17,skin,{segments:22,steps:12})
         sweep(b,[ring(new V(e*.27,.34,.30),.075),ring(new V(e*.30,.17,.42),.062),ring(new V(e*.28,.05,.47),.058)],s,{sides:14,divisions:12});for(const k of [-1,0,1])oval(b,new V(e*.28+k*.055,.028,.53),.030,.026,.055,skin,{segments:14,steps:8})
         oval(f,new V(e*.265,.825,.215),.085,.095,.042,0xfff6e6,{segments:26,steps:14});oval(f,new V(e*.260,.82,.250),.045,.060,.016,0x3a2440,{segments:22,steps:12});oval(f,new V(e*.247,.848,.262),.014,.016,.006,0xffffff,{segments:12,steps:8})
         oval(f,new V(e*.36,.55,.335),.062,.036,.018,0xf08aa8,{segments:18,steps:8})
      }
      for(const [x,y,z,r] of [[-.22,.74,-.26,.075],[.12,.80,-.20,.055],[.34,.58,-.30,.07],[-.40,.50,-.24,.055],[.02,.62,-.46,.08]] as const)oval(b,new V(x,y,z).multiplyScalar(.985),r,r*.6,r,spots,{segments:16,steps:8})
      sweep(f,Array.from({length:11},(_,i)=>{const a=i/10*2-1;return ring(new V(a*.29,.575+.055*a*a,.425-.13*a*a),.0125*(1-.4*a*a))}),dark,{sides:8,divisions:22})
      if(bow){for(const e of [-1,1])oval(f,new V(.25+e*.085,.985,.07),.080,.052,.034,bow,{segments:18,steps:10});oval(f,new V(.25,.985,.085),.03,.03,.03,bow,{segments:14,steps:8})}
      const jelly=celPaint(u,'vec4 g_=texture(randomField,P.xz*.9+P.y*.6);base*=.86+.26*g_.r;rim=.42;wrap=.32;add=C*.05;'),plain=celPaint(u)
      const t=new Draft();oval(t,new V(0,0,0),.27,.20,.17,belly,{segments:30,steps:18});this.throat=t.mesh(jelly,'Throat');this.throat.position.set(0,.43,.32)
      const l=new Draft();for(const e of [-1,1])oval(l,new V(e*.265,.825,.222),.094,.104,.040,skin,{segments:26,steps:14});this.lids=l.mesh(jelly,'Lids')
      this.body.add(b.mesh(jelly,'Frog'),f.mesh(plain,'Face of the frog'),this.throat,this.lids);this.root.add(this.body)
   }
   /** `blow`: how hard it blows, 0 to 1. */
   render(t:number,dt:number,blow:number,seed=0){
      this.puff=damp(this.puff,blow,7,dt);const {body,throat,lids,puff}=this,b=Math.sin(t*2.1+seed)
      body.scale.set(1+.02*b+.06*puff,1-.025*b-.07*puff,1+.02*b+.05*puff);throat.scale.setScalar(.75+.10*b+.75*puff)
      const wink=clamp(1-Math.abs(((t*.31+seed)%1)-.5)*40);lids.visible=wink>.1||puff>.6;lids.scale.set(1,1,1)
   }
}
