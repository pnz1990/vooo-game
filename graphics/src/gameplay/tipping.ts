import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {crown,drips,spout} from '../environment/spout'
import {celPaint} from '../cast/paint'
import {V,clamp,mix,smooth} from '../math'
import type {Fields} from '../render/field'
import {material} from '../render/surface'
import type {Placed} from './directory'
import type {Wet} from './fire'
import type {Part} from './parts'
import type {Sfx} from '../../../src/audio/audio'

// A plant that drinks more than it can hold: its big leaf fills, sags, drips,
// and tips over, and all of it comes down at once. Then it swings back and begins again.
export interface Tipper{
   /** Where the water lands. */
   at:V
   /** Which way the leaf points, and from how far beside the stalk comes. */
   yaw:number;stalk?:number
   high?:number
   period:number;offset:number
   /** How wide a puddle it makes. */
   wide?:number
}
const falls=.70,done=.90
export class TippingLeaf<P extends Placed=Placed> implements Part<P>{
   readonly node=new T.Group()
   private readonly cup=new T.Group()
   private readonly gush
   private readonly ringed:T.Mesh
   private readonly pond:T.Mesh
   private readonly drops:T.Mesh
   private readonly high:number
   private landed=false
   constructor(readonly r:{t:number;readonly hero:{p:V};cue(kind:Sfx,at:V):void},u:Fields,readonly o:Tipper){
      const {at,yaw,stalk=2.1,high=3.3}=o,b=new Draft(),c=new Draft(),green=new T.Color(0x3f6f42),light=new T.Color(0xa9c95a),p=new V();this.high=high
      this.node.name='Tipping leaf';this.node.position.copy(at);this.node.rotation.y=yaw
      // It stands behind, arches over, and holds the leaf at the tip.
      sweep(b,[ring(new V(0,-.5,-stalk),.13),ring(new V(.10,high*.5,-stalk*1.05),.10),ring(new V(.04,high*.93,-stalk*.86),.075),ring(new V(0,high*1.03,-stalk*.55),.055)],new T.Color(0x587a45),{sides:9,divisions:20,ribs:a=>1+.06*Math.sin(a*5)})
      const n=16,rows=18,L=2.05,W=.86
      for(const under of [0,1]){
         const first=c.count
         for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
            const f=j/rows,s=i/n*2-1,w=W*Math.pow(Math.sin(Math.PI*Math.pow(clamp(f*.97+.015),.70)),.62),deep=.46*Math.sin(Math.PI*Math.min(1,f*1.08))*(1-s*s)
            p.set(s*w*(1-.12*(1-s*s)),-deep+.20*f*f+.045*Math.cos(s*21)*f*(1-Math.abs(s))-under*.035,f*L)
            c.point(p,green.clone().lerp(light,.25+.45*f+.25*Math.exp(-s*s*60)).multiplyScalar(under?.72:1),s*2,f*3,under?.6:.92,0,.3)
         }
         c.join(first,n,rows)
      }
      const leaf=material(u,'vec4 g=texture(randomField,patchUV*vec2(.35,.22));base*=.80+.36*g.r;thin=.5;rim=.3;rough=.72;ao=A.x;')
      this.cup.add(c.mesh(leaf,'Leaf cup'));this.cup.position.set(0,high*1.03,-stalk*.55)
      // What stands in the leaf rises, and shows the sky.
      const w=new Draft(),blue=new T.Color(0x7fb4d8);w.point(p.set(0,0,L*.5),blue);for(let i=0;i<=28;i++){const a=i/28*Math.PI*2;w.point(p.set(Math.cos(a)*W*.80,0,L*.5+Math.sin(a)*L*.40),blue,1)}
      for(let i=1;i<=28;i++)w.triangle(0,i+1,i)
      this.pond=w.mesh(celPaint(u,'float g_=texture(randomField,P.xz*.9+vec2(t*.05,-t*.03)).g;base=mix(dye(vec3(.20,.36,.56)),dye(vec3(.72,.90,1.)),smoothstep(.45,.62,g_));add=base*.12*day;rim=.4;'),'Water in the leaf');this.pond.userData.noShade=true;this.cup.add(this.pond)
      const tip=high*1.03-.2;this.drops=drips(u,[-.10,.02,.11].map((x,i)=>({at:new V(x,tip,-stalk*.55+L-.06+i*.03),high:tip})),.017)
      this.gush=spout(u,high+.1,.46,.24);this.gush.mesh.position.set(0,high+.1,0)
      this.ringed=crown(u,(o.wide??1.05)*.9)
      this.node.add(b.mesh(leaf,'Stalk'),this.cup,this.drops,this.gush.mesh,this.ringed)
      this.draw()
   }
   get phase(){const {period,offset}=this.o;return ((this.r.t/period+offset)%1+1)%1}
   readonly wet=(p:V):Wet=>{const {at,wide=1.05}=this.o,f=this.phase;return f>falls&&f<done&&Math.hypot(p.x-at.x,p.z-at.z)<wide&&p.y<at.y+this.high-.4&&p.y>at.y-1?2:0}
   step(){
      const down=this.phase>falls&&this.phase<done
      if(down&&!this.landed&&this.r.hero.p.distanceTo(this.o.at)<13)this.r.cue('splash',this.o.at)
      this.landed=down
   }
   draw(){
      const f=this.phase,full=smooth(0,.60,f)*(1-smooth(.66,.80,f)),shiver=smooth(.50,.60,f)*smooth(.66,.62,f)*Math.sin(f*this.o.period*46)*.035,tip=smooth(.625,.70,f)*(1-smooth(.86,.99,f)),spring=smooth(.86,.93,f)*smooth(1,.93,f)
      this.pond.visible=full>.04;this.pond.position.y=-.46+.40*full;this.pond.scale.set(.35+.65*Math.sqrt(full),1,.45+.55*Math.sqrt(full));this.pond.position.z=(1-this.pond.scale.z)*1.02
      this.drops.visible=f>.36&&f<.66
      this.cup.rotation.x=.06+.20*full+shiver+1.12*tip-.12*spring
      const a=mix(-.4,this.high+.6,clamp((f-.655)/.05)),b=mix(-.4,this.high+.8,clamp((f-.80)/.09)),on=f>.65&&f<.90
      this.gush.mesh.visible=on;this.gush.span.set(b,a)
      const s=smooth(falls-.01,falls+.05,f)*smooth(done+.05,done-.05,f);this.ringed.visible=s>.02;this.ringed.scale.set(.5+.6*smooth(falls,done,f),s*1.1,.5+.6*smooth(falls,done,f))
   }
}
