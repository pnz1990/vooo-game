import * as T from 'three'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {crown,drips,pour} from '../environment/spout'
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
   /** Which way is up from the ground there, if it slopes. */
   lean?:V
   high?:number
   period:number;offset:number
   /** How wide a puddle it makes. */
   wide?:number
}
const falls=.70,done=.90
// The leaf from where it is held (0) to its tip (1): how wide it is, how deep its hollow, and how
// high the middle of it lies when it hangs by an angle. The rest is water that wants to be level.
const long=1.9,reach=2.30
const wide=(f:number)=>.84*Math.pow(Math.sin(Math.PI*Math.pow(clamp(f*.97+.015),.70)),.62),deep=(f:number)=>.46*Math.sin(Math.PI*Math.min(1,f*1.08)),keel=(f:number)=>.20*f*f-deep(f)
const low=(f:number,a:number)=>keel(f)*Math.cos(a)-f*long*Math.sin(a),lowest=(a:number)=>{let y=9;for(let f=.2;f<1;f+=.05)y=Math.min(y,low(f,a));return y}
const rows=34,cols=8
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
      // It stands behind, bends its neck, and holds the leaf at the end of it.
      sweep(b,[ring(new V(0,-.5,-stalk),.13),ring(new V(.10,high*.42,-stalk-.34),.11),ring(new V(.07,high*.86,-stalk-.48),.09),ring(new V(.03,high*1.13,-reach-.26),.068),ring(new V(0,high*1.03,-reach+.05),.05)],new T.Color(0x587a45),{sides:9,divisions:26,ribs:a=>1+.06*Math.sin(a*5)})
      const n=34,m=30
      for(const under of [0,1]){
         const first=c.count
         for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
            const f=j/m,s=i/n*2-1
            p.set(s*wide(f)*(1-.12*(1-s*s)),-deep(f)*(1-s*s)+.20*f*f+.020*Math.cos(s*21)*f*(1-Math.abs(s))*smooth(1,.55,f)-under*.035,f*long)
            c.point(p,green.clone().lerp(light,.25+.45*f+.25*Math.exp(-s*s*60)).multiplyScalar(under?.72:1),s*2,f*3,under?.6:.92,0,.3)
         }
         c.join(first,n,m,!under)
      }
      const leaf=material(u,'vec4 g=texture(randomField,patchUV*vec2(.35,.22));base*=.80+.36*g.r;thin=.5;rim=.3;rough=.72;ao=A.x;')
      // One rib along the middle, and from it veins that bend forward to the rim.
      const veined=material(u,`vec4 g=texture(randomField,patchUV*vec2(.35,.22));float s_=abs(patchUV.x)*.5,bow_=patchUV.y*2.6-s_*1.5-.5*s_*s_+.05*g.g,line_=abs(fract(bow_)-.5),w_=fwidth(bow_);
         float vein_=max(1.-smoothstep(.012,.034+fwidth(s_),s_),.62*(1.-smoothstep(.030,.075+w_,line_))*smoothstep(1.,.3,s_)*smoothstep(.9,.3,w_));
         base*=(.80+.36*g.r)*(1.-.10*smoothstep(.28,.07,line_));base=mix(base,dye(vec3(.66,.76,.40)),.52*vein_);thin=.5;rim=.3;rough=.72;ao=A.x;`)
      this.cup.add(c.mesh(veined,'Leaf cup'));this.cup.position.set(0,high*1.03,-reach)
      // What stands in the leaf shows the sky.
      const w=new Draft(),blue=new T.Color(0x7fb4d8);for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)w.point(p.set(0,0,0),blue,i/cols*2-1,0,1,0,0,new V(0,1,0));w.join(0,cols,rows,true)
      this.pond=w.mesh(celPaint(u,`vec4 g_=texture(randomField,P.xz*.42+vec2(t*.05,-t*.03));vec3 v_=normalize(P-cameraPosition),r_=reflect(v_,normalize(vec3((g_.r-.5)*.5,1.,(g_.g-.5)*.5)));r_.y=abs(r_.y);
         float skin_=.10+.62*pow(1.-abs(v_.y),3.);base=dye(mix(vec3(.19,.33,.42),vec3(.30,.47,.55),g_.g));add=(horizonTint(r_)*.85-base*.3)*skin_+vec3(.10,.13,.15)*smoothstep(.60,.72,g_.r)*day;
         // Where it is shallow one sees the leaf through it, and the very edge of it is bright.
         float thin_=1.-smoothstep(0.,.13,patchUV.y);base=mix(base,dye(vec3(.25,.42,.24)),.72*thin_);add=add*(1.-.6*thin_)+vec3(.16,.20,.20)*smoothstep(.030,.008,patchUV.y)*mix(.2,1.,day);rim=.1;`),'Water in the leaf');this.pond.userData.noShade=true;this.pond.frustumCulled=false;this.cup.add(this.pond)
      this.gush=pour(u,.24,.24)
      const {y,z}=this.edge(.26);this.drops=drips(u,[-.10,.02,.11].map((x,i)=>({at:new V(x,y-.03,z-.05+i*.03),high:y-.03})),.017)
      this.ringed=crown(u,(o.wide??1.05)*.9);if(o.lean)this.ringed.quaternion.setFromUnitVectors(new V(0,1,0),o.lean.clone().applyAxisAngle(new V(0,1,0),-yaw).normalize())
      this.node.add(b.mesh(leaf,'Stalk'),this.cup,this.drops,this.gush.mesh,this.ringed)
      this.draw()
   }
   /** Where its tip is while it hangs by `a`, as seen from the place the water falls to. */
   private edge(a:number){const y=keel(.98),z=.98*long;return tip.set(0,this.high*1.03+y*Math.cos(a)-z*Math.sin(a),-reach+y*Math.sin(a)+z*Math.cos(a))}
   /** The water stands level at `h` in a leaf that hangs by `a`: as wide as the hollow is there. */
   private fill(h:number,a:number){
      const {position:at,uv}=this.pond.geometry.attributes as Record<string,T.BufferAttribute>
      let some=false
      for(let j=0,k=0;j<=rows;j++){
         const f=j/rows,z=f*long,y=(h+z*Math.sin(a))/Math.cos(a),d=deep(f),over=y-keel(f),s=over<=0?0:d<.02?1:Math.sqrt(clamp(over/d)),half=s*wide(f)*(1-.12*(1-s*s));if(over>.01)some=true
         // A little further than it reaches: there the leaf itself hides the end of it.
         for(let i=0;i<=cols;i++,k++){const q=i/cols*2-1;at.setXYZ(k,q*(half+(over<=0?0:.02)),over<=0?keel(f)-.02:y,z);uv.setY(k,Math.max(0,over*(1-q*q)))}
      }
      at.needsUpdate=uv.needsUpdate=true;this.pond.visible=some
   }
   get phase(){const {period,offset}=this.o;return ((this.r.t/period+offset)%1+1)%1}
   readonly wet=(p:V):Wet=>{const {at,wide=1.05}=this.o,f=this.phase;return f>falls&&f<done&&Math.hypot(p.x-at.x,p.z-at.z)<wide&&p.y<at.y+this.high-.4&&p.y>at.y-1?2:0}
   step(){
      const down=this.phase>falls&&this.phase<done
      if(down&&!this.landed&&this.r.hero.p.distanceTo(this.o.at)<13)this.r.cue('splash',this.o.at)
      this.landed=down
   }
   draw(){
      const {gush,high,o:{period}}=this,f=this.phase,T_=f*period
      // Water that is to land at `falls` has to leave the leaf a moment before that, and so with the last of it.
      const go=falls*period-.74,end=done*period-.70,full=smooth(.02,.48,f)
      const shiver=smooth(go-.75,go-.35,T_)*(1-smooth(go-.05,go+.1,T_))*Math.sin(T_*46)*.03,back=smooth(end+.30,period*.985,T_),spring=smooth(end+.55,end+.95,T_)*smooth(period,end+1.0,T_)
      const a=(.06+.20*Math.min(full,1)+.36*smooth(go-.05,end,T_)+.42*smooth(end-.12,end+.22,T_))*(1-back)+.06*back+shiver-.10*spring
      this.cup.rotation.x=a
      // It rises until it stands at the tip. Then the tip sinks, and the water after it.
      const brim=low(1,a),floor=lowest(a),pouring=T_>go-.03&&T_<end
      if(T_<end+.05)this.fill(T_<go?mix(floor,brim-.012,Math.sqrt(full)):brim+.018,a);else this.pond.visible=false
      this.drops.visible=f>.34&&T_<go
      // How far down something is that long after it left.
      const fell=(age:number)=>age<0?-.5:.3*age+4.905*age*age
      gush.lip.copy(this.edge(a));if(pouring||T_<go)this.last=a;else gush.lip.copy(this.edge(this.last))
      const v=.35+1.1*Math.sin(this.last);gush.push.set(0,-Math.sin(this.last)*v,Math.cos(this.last)*v)
      gush.fall.value=(gush.push.y+Math.sqrt(gush.push.y**2+19.62*(gush.lip.y+.30)))/9.81
      const from=fell(T_-end),to=fell(T_-go);gush.mesh.visible=to>0&&from<high+.4;gush.span.set(from,Math.min(to,gush.lip.y+.02))
      const s=smooth(falls-.01,falls+.05,f)*smooth(done+.05,done-.05,f),grown=.82+.34*smooth(falls,done,f);this.ringed.visible=s>.02;this.ringed.scale.set(grown,s*1.1,grown);this.ringed.position.z=gush.lip.z+gush.push.z*(gush.push.y+Math.sqrt(gush.push.y**2+19.62*gush.lip.y))/9.81+.07
   }
   private last=.26
}
const tip=new V()
