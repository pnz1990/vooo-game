import * as T from 'three'
import {Crown} from '../art/foliage'
import {loft,oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {blade,leaf as leafOf,outlines} from '../art/petals'
import {ring,sweep} from '../art/sweep'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../math'

// What grows in a jungle, each as a shape one can put up a hundred times. All
// sizes are metres, all of it stands with its foot at the origin.
type Dice=ReturnType<typeof rng>
const white=new T.Color(1,1,1)
export interface GiantStyle{
   tall?:number;girth?:number
   /** Roots like walls, and how far out they run. */
   fins?:number;reach?:number
   /** From where on it has branches, as a share of its height. */
   first?:number;spread?:number;boughs?:number
   /** Leaf cards per head, how big a head is, and of one far away how many heads there are. */
   thick?:number;head?:number;heads?:number
   bark?:number;sides?:number
}
/** The width of a trunk at a height, in the direction `a`: a fluted pole on
 * roots that stand out from it like the fins of a rocket. */
export function giantRadius(a:number,y:number,s:Required<Pick<GiantStyle,'girth'|'fins'|'reach'|'tall'>>,phase:number){
   const f=clamp(y/s.tall),pole=s.girth*(1-.52*f)*(1+.06*Math.sin(3*a+y*.35+phase)+.045*Math.sin(5*a-y*.6+phase*2))
   const k=((a+phase)/TAU*s.fins)%1,near=Math.abs((k+1)%1-.5)*2,fin=Math.pow(1-near,2.4)*(.75+.5*noise(Math.floor((a+phase)/TAU*s.fins)*7.3+phase,3))
   const flare=Math.exp(-Math.max(0,y+.2)/(s.girth*1.25))
   return pole*(1+.30*Math.exp(-Math.max(0,y)/(s.girth*1.8)))+s.reach*fin*flare
}
export function giant(seed:number,{tall=19,girth=1.15,fins=6,reach=2.6,first=.52,spread=6.6,boughs=6,thick=15,head=1.55,bark=0x6d5560,sides=40}:GiantStyle={}){
   const r=rng(seed),wood=new Draft(),crown=new Crown(),phase=r(0,TAU),s={girth,fins,reach,tall}
   const lean=(y:number)=>new V(.55*Math.sin(y*.13+phase)*smooth(2,tall,y),y,.55*Math.cos(y*.11+phase*1.7)*smooth(2,tall,y))
   const base=new T.Color(bark),c=new T.Color(),p=new V(),rows=30,top=tall*.86
   for(let j=0;j<=rows;j++){
      const f=Math.pow(j/rows,1.7),y=mix(-.7,top,f),m=lean(Math.max(0,y))
      for(let i=0;i<=sides;i++){
         const a=i%sides/sides*TAU,w=giantRadius(a,y,s,phase),fold=clamp((w/giantRadius(a+.12,y,s,phase)-.8)*2.4)
         p.set(m.x+Math.cos(a)*w,y,m.z+Math.sin(a)*w)
         c.copy(base).multiplyScalar(.80+.34*noise(a*2+phase,y*.5))
         wood.point(p,c,i/sides*Math.round(girth*4),y,mix(.52,1,smooth(-.2,1.8,y))*mix(.74,1,fold),smooth(5,0,y),seed*.137%1)
      }
   }
   wood.join(0,sides,rows,true)
   const tint=(y:number)=>clamp(.56+.44*(y/tall-.55)*2.2,.42,1)
   const leafy=(at:V,size:number,k=1)=>crown.add(at,size,white,r,Math.round(thick*k),r(.1,.5),tint(at.y))
   for(let i=0;i<boughs;i++){
      const a=phase+TAU*(i*.618+r(-.05,.05)),y=tall*mix(first,.84,(i+.3)/boughs),root=lean(y),out=new V(Math.cos(a),0,Math.sin(a)),l=spread*r(.72,1.12)*(1-.30*i/boughs),w=girth*r(.26,.36)*(1-.35*i/boughs)
      const knee=root.clone().addScaledVector(out,l*.42);knee.y+=l*r(.05,.22)
      const end=root.clone().addScaledVector(out,l);end.y+=l*r(.28,.46)
      sweep(wood,[ring(root,w*1.35),ring(root.clone().lerp(knee,.4).add(new V(0,.12,0)),w),ring(knee,w*.78),ring(end,w*.26)],base,{sides:8,divisions:9,length:1,ribs:(q,v)=>1+.09*Math.sin(3*q+v*7+i)})
      for(const [f,side] of [[.55,1],[.72,-1],[.88,1]] as const){
         const from=knee.clone().lerp(end,(f-.42)/.58),b=a+side*r(.5,1.05),tip=from.clone().add(new V(Math.cos(b)*l*r(.30,.46),l*r(.10,.24),Math.sin(b)*l*r(.30,.46)))
         sweep(wood,[ring(from,w*.36),ring(from.clone().lerp(tip,.5).add(new V(0,-.08,0)),w*.24),ring(tip,.03)],base,{sides:5,divisions:4,length:1})
         leafy(tip,head*r(.82,1.16));leafy(tip.clone().add(new V(r(-1,1),r(.3,1),r(-1,1))),head*r(.7,1))
      }
      leafy(end,head*r(.95,1.25),1.2);leafy(end.clone().add(new V(r(-1.1,1.1),r(.5,1.2),r(-1.1,1.1))),head*r(.8,1.1))
   }
   const peak=lean(top)
   for(let i=0;i<7;i++){const a=i*2.4+phase,d=i?spread*.36*r(.7,1.2):0;leafy(peak.clone().add(new V(Math.cos(a)*d,tall*.10*r(.5,1.2)+(i?0:head*.6),Math.sin(a)*d)),head*r(1,1.3),1.15)}
   // Ivy that has gone up on one side, and shelves of mushrooms on the other.
   const ivy=new Draft(),dark=new T.Color(0x214a38),light=new T.Color(0x86a84a),turn=r(0,TAU),q=new V(),out=new V(),along=new V()
   const skin=(a:number,y:number,to:V)=>{const m=lean(Math.max(0,y)),w=giantRadius(a,y,s,phase);return to.set(m.x+Math.cos(a)*w,y,m.z+Math.sin(a)*w)}
   for(let i=0;i<760;i++){
      const y=tall*.44*Math.pow(r(),1.25),a=turn+r(-1.25,1.25)*(1.1-.55*y/(tall*.44))
      if(noise(a*2.1+seed,y*.42)<.40+.16*y/(tall*.44))continue
      skin(a,y,p);skin(a+.05,y,along).sub(p).normalize();out.set(-along.z,0,along.x);if(out.x*Math.cos(a)+out.z*Math.sin(a)<0)out.negate()
      const l=r(.13,.27),way=q.copy(along).multiplyScalar(r(-.8,.8)).add(new V(0,r(-1,.1),0)).addScaledVector(out,r(.25,.6)).normalize()
      p.addScaledVector(out,.015)
      leafOf(ivy,p.clone(),p.clone().addScaledVector(way,l),out.clone().multiplyScalar(l*.30),new V().crossVectors(way,out).normalize().multiplyScalar(l*.52),dark,light.clone().multiplyScalar(r(.72,1.15)),outlines.ivy,{wind:.05,weight:r()})
   }
   for(let i=0;i<7;i++){
      const y=r(.9,tall*.26),a=turn+Math.PI+r(-1.1,1.1),k=r(.16,.36)
      skin(a,y,p)
      loft(ivy,[[-.02,k*.5,k*.42],[.0,k,k*.86],[.05,k*.96,k*.82],[.11,k*.55,k*.45],[.13,0,0]],[0xd98a3a,0xe8a65a,0xb9683a][i%3],{origin:p.clone(),segments:16,steps:2,mask:(_a,_y,t)=>[.6+.4*t,0,0]})
   }
   return {wood:wood.geometry(),canopy:crown.geometry(),ivy:ivy.geometry(),style:s,phase}
}
/** What hangs down over the edge of a cliff: strands side by side, with leaves,
 * some long and some short. The edge is at the origin, and it faces +z. */
export function drape(seed:number,{wide=2.8,long=3.4,strands=9,dark=0x23503a,light=0x8fae4c}:{wide?:number;long?:number;strands?:number;dark?:number;light?:number}={}){
   const r=rng(seed),b=new Draft(),low=new T.Color(dark),high=new T.Color(light),p=new V(),stem=new T.Color(0x4f5a34)
   for(let i=0;i<strands;i++){
      const x=mix(-.5,.5,(i+r(.2,.8))/strands)*wide,l=long*r(.34,1)*(1-.5*Math.abs(x/wide)),many=Math.round(l/.105),ph=r(0,9)
      // It comes out of the ground behind the edge, and arches over it.
      const at=(f:number,to:V)=>{const back=smooth(.42,0,f*l);return to.set(x+.10*Math.sin(f*4+ph),-l*f+.10*Math.sin(Math.min(1,f*9)*Math.PI)-.20*back,.10+.20*Math.sin(Math.min(1,f*3)*1.57)+.05*Math.sin(f*7+ph)-.40*back)}
      sweep(b,[0,.10/l,.26/l,.5/l,...[.2,.36,.52,.68,.84,1].map(f=>mix(.5/l,1,f))].map(f=>ring(at(f,new V()),.019*(1-.62*f)*(f?1:.3))),stem,{sides:5,divisions:16})
      for(let k=0;k<many;k++){
         const f=(k+r(.1,.9))/many,a=r(-1.9,1.9),s=r(.13,.25)*(1.05-.45*f),way=new V(Math.sin(a),r(-1.1,-.1),.35+.65*Math.max(0,Math.cos(a))).normalize()
         at(f,p)
         leafOf(b,p.clone(),p.clone().addScaledVector(way,s),new V(0,s*.10,s*.26),new V(way.z,0,-way.x).normalize().multiplyScalar(s*.46),low,high.clone().multiplyScalar(r(.72,1.14)),outlines.heart,{wind:f*.7,weight:r()})
      }
   }
   return b.geometry()
}
/** One bay of a trellis, two metres and a bit wide, with the vine on it. */
export function trellis(seed:number,{wide=2.3,high=1.75}:{wide?:number;high?:number}={}){
   const r=rng(seed),wood=new Draft(),vine=new Draft(),pole=new T.Color(0x8a6a52),dark=new T.Color(0x2c5f3a),light=new T.Color(0xa4c052),p=new V()
   for(const x of [-wide/2,wide/2])sweep(wood,[ring(new V(x+r(-.03,.03),-.3,0),.062),ring(new V(x,high*.6,r(-.02,.02)),.054),ring(new V(x+r(-.03,.03),high+.12,0),.050)],pole,{sides:7,divisions:5})
   for(const y of [.72,1.26,high])sweep(wood,[ring(new V(-wide/2-.12,y+r(-.02,.02),.05),.028),ring(new V(0,y-.03,.05),.026),ring(new V(wide/2+.12,y+r(-.02,.02),.05),.028)],pole,{sides:5,divisions:4})
   sweep(vine,[ring(new V(r(-.2,.2),-.1,.02),.05),ring(new V(r(-.15,.15),.6,.07),.040),ring(new V(-.4,1.2,.06),.030),ring(new V(.5,high,.06),.018)],new T.Color(0x6a4d3e),{sides:6,divisions:12})
   for(let i=0;i<118;i++){
      const y=mix(.55,high+.16,Math.pow(r(),.7)),x=r(-.54,.54)*wide,e=r()<.5?-1:1,s=r(.15,.29),way=new V(r(-.7,.7),r(-.8,.35),e*r(.4,1)).normalize()
      p.set(x,y,.05+e*r(.02,.10))
      leafOf(vine,p.clone(),p.clone().addScaledVector(way,s*1.08),new V(0,s*.22,0),new V(way.z,0,-way.x).normalize().multiplyScalar(s*.60),dark,light.clone().multiplyScalar(r(.72,1.16)),outlines.vine,{wind:.16,weight:r()})
   }
   return {wood:wood.geometry(),vine:vine.geometry()}
}
/** The same tree from afar, one of the wall of trees behind the island. */
export function farGiant(seed:number,{tall=17,spread=5.4,thick=11,heads=13,bark=0x5f4c5a}:GiantStyle={}){
   const r=rng(seed),wood=new Draft(),crown=new Crown(),a0=r(0,TAU),big=Math.pow(13/heads,.42)
   sweep(wood,[ring(new V(0,-1,0),.95),ring(new V(0,1.4,0),.55),ring(new V(r(-.4,.4),tall*.45,r(-.4,.4)),.42),ring(new V(r(-.7,.7),tall*.82,r(-.7,.7)),.16)],new T.Color(bark),{sides:7,divisions:6,length:1,from:40})
   for(let i=0;i<heads;i++){
      const a=a0+i*2.4,f=i/(heads-1),d=spread*Math.sqrt(1-f*.86)*r(.55,1),y=tall*mix(.52,1.02,f)
      crown.add(new V(Math.cos(a)*d,y,Math.sin(a)*d),r(1.9,2.9)*big,white,r,thick,r(.1,.5),clamp(.45+.6*f,.4,1))
   }
   return {wood:wood.geometry(),canopy:crown.geometry()}
}
/** A long bough that reaches across from the side of +z and lies in the way, a
 * good knee high: the wood, and the leaves on it. */
export function bough(seed:number,{long=5.6,high=.42,bark=0x6d5560}:{long?:number;high?:number;bark?:number}={}){
   const r=rng(seed),wood=new Draft(),crown=new Crown(),tint=new T.Color(bark),h=long/2
   const line=[new V(.9,-15,h+9.5),new V(.5,-8.6,h+7),new V(.1,-2.2,h+3.2),new V(-.05,high*.4,h+.7),new V(.12,high,h*.3),new V(-.08,high*1.05,-h*.35),new V(.1,high*.8,-h)]
   sweep(wood,line.map((p,i)=>ring(p,[.52,.42,.27,.20,.15,.11,.04][i])),tint,{sides:9,divisions:44,length:1,ribs:(q,v)=>1+.10*Math.sin(3*q+v*17)})
   for(let i=0;i<9;i++){const f=i/8,at=new V(mix(.1,.6,f)+r(-1.2,1.2),mix(-2.4,-9,f)+r(-.6,1.0),h+mix(3.2,7.2,f)+r(-.7,.7));crown.add(at,r(.8,1.25),white,r,22,r(.1,.4),mix(.9,.5,f))}
   for(let i=0;i<21;i++){
      const f=i/20,z=mix(h+1.9,-h-.1,f),y=high*(f<.2?.1:1)+r(-.12,.16),x=r(-.62,.62),root=new V(0,Math.min(high,y),z+r(.1,.4)),tip=new V(x,y+.1,z)
      sweep(wood,[ring(root,.055),ring(root.clone().lerp(tip,.5).add(new V(0,.06,0)),.04),ring(tip,.012)],tint,{sides:5,divisions:5,length:1})
      crown.add(tip,r(.42,.60),white,r,18,r(.1,.4),r(.72,1))
   }
   return {wood:wood.geometry(),leaves:crown.geometry()}
}
/** Fronds in a rosette, each with its leaflets: close by, and the same one with half of them for where nobody can count. */
export function fern(seed:number,{size=.95,fronds=9,dark=0x1f5a3c,light=0x9cbf52}:{size?:number;fronds?:number;dark?:number;light?:number}={}){
   const low=new T.Color(dark),high=new T.Color(light),p=new V(),tan=new V(),out=new V(),side=new V(),c=new T.Color(),q=new V()
   const grow=(pairs:number,fine:boolean)=>{
      const r=rng(seed),b=new Draft()
      for(let i=0;i<fronds;i++){
         const a=TAU*(i*.382+r(-.04,.04)),l=size*r(.72,1.15),rise=l*r(.55,1.0),droop=l*r(.35,.7),wide=9.4/(pairs+.4)
         out.set(Math.cos(a),0,Math.sin(a));side.set(-out.z,0,out.x)
         const at=(f:number,to:V)=>to.copy(out).multiplyScalar(l*f).setY(rise*Math.sin(f*2.0)*.92-droop*f*f*f-.03)
         if(fine){
            // The stalk down the middle of it, paler than the rest.
            const first=b.count
            for(let k=0;k<=8;k++){const f=k/8,w=l*mix(.014,.003,f);at(f,p);p.y+=.004*l;c.copy(low).lerp(high,.55+.4*f);for(const s of [-1,1])b.point(q.copy(p).addScaledVector(side,s*w),c,0,f,.7+.3*f,f*.7)}
            b.join(first,1,8)
         }
         for(let k=0;k<pairs;k++){
            const f=(k+.7)/(pairs+.4),w=l*.30*Math.sin(Math.PI*Math.pow(f,.72))*(1-.25*f)+.012,h=(l*.040*(1-.4*f)+.004)*wide
            at(f,p);at(Math.min(1,f+.07),tan).sub(p).normalize()
            c.copy(low).lerp(high,clamp(f*.9+.3*(noise(i*3.1+seed,k*1.7)-.5)))
            for(const s of [-1,1]){
               const o=b.count,put=(t:number,off:number,u:number)=>{
                  // They bow towards the tip of the frond, and down.
                  q.copy(p).addScaledVector(side,s*w*t).addScaledVector(tan,w*.46*t*t+h*off);q.y-=w*(.30*t*t-.06*t)
                  b.point(q,t>.95?c.clone().lerp(high,.4):c,u,f,.45+.3*t+.25*f,f*(.7+.3*t))}
               put(0,-.8,.1);put(0,1.1,.3)
               if(fine){put(.34,1.42,.4);put(.70,.92,.6);put(1.04,.1,1);put(.70,-.62,.6);put(.34,-1.0,.4)}else{put(.45,1.35,.5);put(1.04,.1,1);put(.45,-1.0,.5)}
               const many=b.count-o
               for(let e=1;e<many-1;e++)if(s>0)b.triangle(o,o+e+1,o+e);else b.triangle(o,o+e,o+e+1)
            }
         }
      }
      return b.geometry()
   }
   return {near:grow(13,true),far:grow(8,false)}
}
/** Leaves as big as Vooo, some of them split: close by, and the same with fewer points for further off. */
export function broadleaf(seed:number,{size=1.25,many=7,dark=0x1c5a48,light=0x7fb35a,split=true}:{size?:number;many?:number;dark?:number;light?:number;split?:boolean}={}){
   const grow=(rows:number,cols:number)=>{
   const r=rng(seed),b=new Draft(),low=new T.Color(dark),high=new T.Color(light),stem=new T.Color(0x5f7a3a)
   for(let i=0;i<many;i++){
      const a=TAU*(i*.382+r(-.05,.05)),l=size*r(.62,1.1),out=new V(Math.cos(a),0,Math.sin(a)),side=new V(-out.z,0,out.x),high_=l*r(.55,1.15)
      const heel=out.clone().multiplyScalar(l*.30).setY(high_)
      sweep(b,[ring(new V(0,-.05,0),.018*l+.008),ring(out.clone().multiplyScalar(l*.12).setY(high_*.62),.014*l+.006),ring(heel,.008*l+.004)],stem,{sides:cols>4?7:5,divisions:cols>4?9:5})
      const k0=b.count,p=new V(),c=new T.Color(),fall=r(.30,.72)
      for(let j=0;j<=rows;j++){
         const f=j/rows,w=l*.36*Math.pow(Math.sin(Math.PI*Math.pow(clamp(f*.97+.02),.62)),.82),cut=split?.58*Math.max(Math.exp(-(((f-.364)/.05)**2)),Math.exp(-(((f-.636)/.05)**2))):0
         for(let i=0;i<=cols;i++){
            const u=i/cols*2-1,e=1-cut*smooth(.45,.95,Math.abs(u))
            p.copy(heel).addScaledVector(out,l*f*.92).addScaledVector(side,u*w*e).add(new V(0,l*(.10*Math.sin(f*2.4)-fall*f*f*.62)-Math.abs(u)*w*.22+.03*Math.sin(f*17+u*3)*l*Math.abs(u),0))
            c.copy(low).lerp(high,clamp(.18+.62*f+.2*Math.abs(u)+.1*(noise(f*9+i*.7+seed,u*4)-.5)))
            b.point(p,c,u,f,.55+.45*f,.25+.75*f)
         }
      }
      b.join(k0,cols,rows,true)
   }
   return b.geometry()
   }
   return {near:grow(24,6),far:grow(11,4)}
}
/** A bunch of grapes that hangs from the origin. `from`: how near one gets to it, as everywhere. */
export function grapes(seed:number,{long=.95,wide=.34,berry=.088,inks=[0x6a2f9c,0x7d3fb4,0x54248a,0x8f56c4],leaf=true,round=[8,6],from}:{long?:number;wide?:number;berry?:number;inks?:readonly number[];leaf?:boolean;round?:readonly [number,number];from?:number}={}){
   const r=rng(seed),b=new Draft(),tone=new T.Color()
   sweep(b,[ring(new V(0,.02,0),.018),ring(new V(r(-.02,.02),-.10,r(-.02,.02)),.014),ring(new V(0,-long*.5,0),.008)],new T.Color(0x6f7a3a),{sides:5,divisions:3})
   const rows=Math.round(long/(berry*1.45))
   for(let j=0;j<rows;j++){
      const f=j/(rows-1),w=wide*Math.pow(Math.sin(Math.PI*clamp(.20+.76*f)),.8)*(1-.35*f),n=Math.max(1,Math.round(TAU*w/(berry*1.85)))
      for(let i=0;i<n;i++){
         const a=TAU*(i+j*.5)/n+r(-.1,.1),q=berry*r(.88,1.14)
         tone.set(inks[Math.floor(r()*inks.length)]).multiplyScalar(r(.85,1.2))
         oval(b,new V(Math.cos(a)*(w-berry*.4),-.12-f*long+r(-.02,.02),Math.sin(a)*(w-berry*.4)),q,q*1.06,q,tone,{segments:round[0],steps:round[1],from,mask:(_a,_y,t)=>[.55+.45*t,f*.8,0]})
      }
   }
   if(leaf)for(let i=0;i<3;i++){
      const a=r(0,TAU),out=new V(Math.cos(a),0,Math.sin(a)),l=r(.26,.40)
      leafOf(b,new V(0,.02,0),out.clone().multiplyScalar(l*1.08).setY(-.05),new V(0,.07,0),new V(-out.z,0,out.x).multiplyScalar(l*.60),new T.Color(0x3f6e38),new T.Color(0x9db84e),outlines.vine,{wind:.2})
   }
   return b.geometry()
}
/** A hanging vine with its leaves, thinner towards the end, and a little curl. */
export function liana(seed:number,long:number,{thick=.045,leaves:every=.22,bunch=false,ink=0x5e5a36}:{thick?:number;leaves?:number;bunch?:boolean;ink?:number}={}){
   const r=rng(seed),b=new Draft(),n=Math.max(3,Math.round(long/1.1)),line=Array.from({length:n+1},(_,i)=>{const f=i/n;return new V(.16*Math.sin(f*5+seed)*f,-long*f,.16*Math.cos(f*4.3+seed*2)*f)})
   sweep(b,line.map((p,i)=>ring(p,thick*(1-.72*i/n))),new T.Color(ink),{sides:5,divisions:n*3,bend:1})
   const curve=new T.CatmullRomCurve3(line,false,'centripetal'),p=new V(),low=new T.Color(0x2c5f3a),high=new T.Color(0x9cba4d)
   const many=Math.round(long/every)
   for(let i=0;i<many;i++){
      const f=(i+r(.1,.9))/many,a=r(0,TAU),l=r(.13,.27)*(1-.35*f),out=new V(Math.cos(a),r(-.75,-.15),Math.sin(a))
      curve.getPoint(f,p)
      leafOf(b,p.clone(),p.clone().addScaledVector(out,l),new V(0,l*.22,0),new V(-out.z,0,out.x).multiplyScalar(l*.44),low,high.clone().multiplyScalar(r(.8,1.15)),outlines.heart,{wind:f,weight:r()})
   }
   for(let i=0;i<b.count;i++)b.mask[i*3+1]=clamp(-b.p[i*3+1]/long)*.9
   void bunch
   return b.geometry()
}
/** A flower of light on the water. The cup glows, and its rim more. */
export function lotus(b:Draft,at:V,size:number,r:Dice,cool=0x3fb8ff,core=0xe8fbff){
   for(const [n,open,l,h] of [[8,.95,1,.30],[7,.70,.86,.62],[5,.42,.62,.80]] as const)for(let i=0;i<n;i++){
      const a=TAU*(i+r(-.08,.08))/n+open*2,out=new V(Math.cos(a)*open,h,Math.sin(a)*open),tip=at.clone().addScaledVector(out,size*l),side=new V(-Math.sin(a),0,Math.cos(a)).multiplyScalar(size*.24*l)
      blade(b,at.clone().add(new V(0,size*.05,0)),tip,new V(Math.cos(a)*size*.16,-size*.02,Math.sin(a)*size*.16),side,new T.Color(core),new T.Color(cool),{rows:4,cols:2,taper:.62,crease:-.16,curl:.05})
   }
   oval(b,at.clone().add(new V(0,size*.24,0)),size*.17,size*.15,size*.17,0xfff3c0,{segments:8,steps:5})
}
/** Mushrooms with pale spots, in a family. */
export function toadstools(b:Draft,at:V,size:number,many:number,r:Dice,caps:readonly number[]=[0x7b3fa8,0x9550bc,0x5f3392],stalk=0xe6d6cf){
   for(let i=0;i<many;i++){
      const a=r(0,TAU),d=i?size*r(.5,1.5):0,s=size*(i?r(.35,.75):1),p=at.clone().add(new V(Math.cos(a)*d,0,Math.sin(a)*d)),lean=new V(r(-.12,.12),0,r(-.12,.12)).multiplyScalar(s),cap=caps[Math.floor(r()*caps.length)]
      loft(b,[[-.12*s,.15*s,.15*s],[.10*s,.12*s,.12*s],[.62*s,.085*s,.085*s,lean.x*.6,lean.z*.6],[.92*s,.10*s,.10*s,lean.x,lean.z]],stalk,{origin:p,segments:9,steps:2,mask:(_a,_y,t)=>[.6+.4*t,0,0]})
      const top=p.clone().add(new V(lean.x,.86*s,lean.z)),dots=Array.from({length:9},(_,k)=>[r(0,TAU),.25+.6*Math.sqrt((k+.5)/9),r(.10,.19)] as const)
      loft(b,[[-.06*s,.12*s,.12*s],[-.08*s,.46*s,.46*s],[.02*s,.56*s,.56*s],[.20*s,.46*s,.46*s],[.36*s,.24*s,.24*s],[.42*s,0,0]],cap,{origin:top,segments:20,steps:3,
         pigment:(c,q,_y,t)=>{if(t<.24){c.set(0xc9a9c4);return}const l=1.16*(1-t);for(const [da,dl,dr] of dots)if(Math.hypot(l*Math.cos(q)-dl*Math.cos(da),l*Math.sin(q)-dl*Math.sin(da))<dr){c.set(0xf1ddf2);return}c.multiplyScalar(.82+.42*t)}})
   }
}
/** A fallen trunk, open at both ends, that one can go through or over. */
export function hollowLog(from:V,to:V,radius:number,{wall=.16,seed=3,bark=0x6b5058,inside=0xb98a62,sag=0,worn=0}:{wall?:number;seed?:number;bark?:number;inside?:number;sag?:number;worn?:number}={}){
   const b=new Draft(),r=rng(seed),axis=new V().subVectors(to,from),long=axis.length();axis.normalize()
   const side=new V().crossVectors(axis,new V(0,1,0)).normalize(),rise=new V().crossVectors(side,axis).normalize(),n=52,rows=Math.max(8,Math.round(long*3)),phase=r(0,TAU),c=new T.Color(),p=new V()
   const skin=(a:number,f:number)=>radius*(1+.07*Math.sin(3*a+f*5+phase)+.05*Math.sin(7*a-f*9)+.06*(noise(a*3+phase,f*long*.7)-.5))
   const end=(a:number,f:number)=>f*long+(f<.5?1:-1)*(noise(a*2.2+phase,f<.5?1:9)-.35)*.85*smooth(.22,0,Math.min(f,1-f))
   for(const inner of [false,true]){
      const first=b.count
      for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
         const f=j/rows,a=i%n/n*TAU,w=skin(a,f)*(inner?1-wall:1)
         p.copy(from).addScaledVector(axis,end(a,f)).addScaledVector(side,Math.cos(a)*w).addScaledVector(rise,Math.sin(a)*w-sag*4*f*(1-f))
         c.set(inner?inside:bark).multiplyScalar(.78+.4*noise(a*3,f*long))
         // Where a road goes over it: in the middle of its back, `worn` metres to either side, and wider where they step on to it.
         const bare=inner||!worn||Math.sin(a)<0?0:-smooth(worn*1.7,worn*.55,Math.abs(Math.cos(a)*w)-.5*smooth(.25,0,Math.min(f,1-f)))
         b.point(p,c,i/n*4,f*long,inner?.42+.3*Math.abs(f-.5)*2:.72+.28*Math.sin(a),bare,phase%1)
      }
      b.join(first,n,rows,!inner)
   }
   // The rim at either end, pale where it broke.
   const ringOf=(1+n)*(rows+1)
   for(const j of [0,rows])for(let i=0;i<n;i++){const o=j*(n+1)+i,q=ringOf+o;b.quad(o,o+1,q+1,q,j===0)}
   return b
}
