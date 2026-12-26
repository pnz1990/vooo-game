import * as T from 'three'
import {limb} from '../../src/art/limb'
import {loft,oval,type Lathe} from '../../src/art/loft'
import {Draft} from '../../src/art/mesh'
import {blade} from '../../src/art/petals'
import {ring,sweep} from '../../src/art/sweep'
import {Eye} from '../../src/cast/gaze'
import {celPaint} from '../../src/cast/paint'
import {V,TAU,clamp,damp,mix,noise,smooth,up} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {hide,horn as hornOf} from '../../src/render/scales'
import type {Point2} from '../../src/world/contour'
import {onBack} from '../stage/hill'

// Grapezilla, on her feet. The hill is her back and stays where it is, with the
// temple on it; here is everything of her that the lake had hidden: a belly, four
// legs, a neck with a head that has Zilly's face, and a tail that never keeps
// still. She looks to the east. All of it in metres.
export const ink={skin:0x76549f,light:0x9f7fc9,dark:0x44305f,belly:0xc9d07c,leg:0x5c8a58,claw:0xe9dcb6,mouth:0x7e2c48}
const skin=new T.Color(ink.skin),light=new T.Color(ink.light),dark=new T.Color(ink.dark),lime=new T.Color(ink.belly),green=new T.Color(ink.leg)
/** How far below the lake her soles are. */
export const sole=-17.5
const patchy=(x:number,y:number)=>noise(x*.31+5,y*.31)
// ------------------------------------------------------------------ the neck
export const neckAt=new V(17.4,1.4,0)
const spine=[[-3,-1.6,9.2,6.0],[3,1.6,6.7,5.0],[8.6,4.7,4.6,4.1],[13.8,7.9,4.0,3.5],[18.4,10.3,3.9,3.3],[21,11.0,3.4,2.8]] as const
export const headAt=new V(19.6,10.6,0)
// ------------------------------------------------------------------ the tail
export const tailAt=new V(-17.6,1.0,.2)
/** Three pieces, each hung on the one before: where it begins, and its joints. The end of one dives into the next, and the
 * next begins inside of it, so that no open rim is ever to be seen however far it bends. It gets wide where it grows out of
 * her, and only wide: up there he walks. */
const tails=[
   {at:tailAt,joints:[[3,.4,10.4,4.9],[.2,.14,8.2,4.40],[-1.8,-.04,6.4,4.05],[-3.6,-.40,5.05,3.73],[-5.5,-.8,4.15,3.4],[-9.2,-1.42,3.32,2.82],[-10.5,-1.68,2.5,2.05]]},
   {at:new V(-9.2,-1.42,0),joints:[[1.3,.10,2.6,2.15],[-.1,.02,3.28,2.78],[-2.5,-.12,2.95,2.45],[-6,-.35,2.5,2.05],[-9.2,-.40,2.08,1.73],[-10.3,-.40,1.55,1.25]]},
   {at:new V(-9.2,-.40,0),joints:[[1.1,.02,1.55,1.25],[-.1,.03,2.06,1.71],[-2.5,.14,1.8,1.5],[-6,.62,1.45,1.25],[-9.2,1.75,1.05,.95],[-11.4,3.9,.70,.66],[-11.6,6.2,.42,.4],[-9.9,7.3,.24,.24],[-8.7,6.5,.10,.10]]}
] as const
// ------------------------------------------------------------------ the head
const S=28
const head_=(f:number,a:number,p:V)=>{
   const z=mix(-.165,.300,f),end=Math.pow(Math.max(0,1-Math.pow(Math.abs(f*2-1),3.4)),.5)
   const w=(.150-.026*smooth(.45,.75,f)+.010*smooth(.72,.95,f))*end,top=(.172-.072*smooth(.42,.70,f)+.012*Math.exp(-(((f-.86)/.09)**2)))*end,ca=Math.cos(a),sa=Math.sin(a)
   const x=Math.sign(ca)*Math.pow(Math.abs(ca),.80)*w;let y=sa>0?Math.pow(sa,.80)*top:sa*.030*end
   // Brows over the eyes, and a dent between them where the last knot sits.
   if(sa>0){y+=.020*Math.exp(-(((f-.60)/.09)**2)-(((Math.abs(x)-.092)/.030)**2));y-=.012*Math.exp(-(((f-.60)/.10)**2)-((x/.045)**2))}
   return p.set(x*S,y*S,z*S)
}
/** Where her skin is, seen from above, in the head's own measure: x to her left, z forward. */
export const browAt=new V(0,.148*S,.115*S)
export const noseAt=new V(0,.112*S,.262*S)
/** Where the rock of the hill ends on her, all the way round, and how much further her skin has to come to cover it. */
function girdle(){
   const many=200,mx=0,mn=0,at=(deep:number)=>Array.from({length:many},(_,i)=>{const a=TAU*i/many;let r=31;while(r>6&&onBack(mx-Math.cos(a)*r,mn+Math.sin(a)*r)<deep)r-=.08;return r})
   const wide=(q:number[],by:number,f:(...v:number[])=>number)=>q.map((_,i)=>f(...Array.from({length:2*by+1},(_,k)=>q[(i+k-by+many)%many])))
   // The highest of its neighbours first and then their mean, so that it is smooth and still outside of all of them.
   const mean=(...v:number[])=>v.reduce((a,b)=>a+b)/v.length,even=(q:number[],f:(...v:number[])=>number)=>wide(wide(wide(q,8,f),4,mean),4,mean)
   const from=even(at(-2.55),Math.min),to=even(at(-4.2),Math.max),i=Array.from({length:many+1},(_,k)=>k%many)
   return {mx,mn,line:i.map(k=>[mx-Math.cos(TAU*k/many)*from[k],mn+Math.sin(TAU*k/many)*from[k]] as Point2),lips:i.map(k=>Math.max(1.1,to[k]+.3-from[k]))}
}
export class Mama{
   readonly root=new T.Group()
   readonly neck=new T.Group()
   readonly head=new T.Group()
   readonly tail:T.Group[]=[]
   readonly legs:T.Group[]=[]
   readonly eyes:Eye[]=[]
   readonly jaw=new T.Group()
   private readonly crest:T.Group[]=[]
   private readonly apart:number[]=[]
   private readonly q=new V()
   /** Where the lake stood against her, all the way round. */
   readonly rim:V[]=[]
   private wide=0;private was=0
   constructor(u:Fields){
      const {root,neck,head,jaw}=this,flesh=hide(u,{moss:.85}),plain=hide(u,{size:1.0,solid:true}),face=hide(u,{size:1.45,moss:.30,solid:true}),paw=hide(u,{size:1.0,solid:true}),nail=hornOf(u),leaf=celPaint(u,'float rib_=smoothstep(.10,.0,abs(patchUV.x)),vein_=smoothstep(.10,.0,abs(fract(patchUV.y*7.-abs(patchUV.x)*1.6)-.5)-.40);base*=(1.+.30*rib_)*(1.-.16*vein_)*(.86+.28*texture(randomField,patchUV*vec2(.6,1.4)).r);wrap=.24;rim=.34;')
      root.name='Grapezilla'
      const back=(c:T.Color,a:number,x:number,y:number,low=.98)=>{const f=Math.abs(a);c.copy(skin).lerp(light,.45*smooth(.4,.75,patchy(x,y))).lerp(dark,.42*smooth(.55,.25,patchy(y+40,x))).lerp(lime,smooth(low+1.02,low+1.24,f+.10*Math.sin(x*.9)))}
      // -------- under the hill: what the lake used to cover
      const b=new Draft(),p=new V(),c=new T.Color(),rows=22
      // Her skin comes out from under the rock at once, as far as it takes to cover the ragged edge of it, and in one
      // line all the way round: over the corners of the stairs too. The seam is where the tail begins.
      const {line,lips,mx,mn}=girdle(),l=line.map(([x,n])=>Math.hypot(x-mx,n-mn))
      for(let i=0;i<line.length;i+=2){const [x,n]=line[i],k=1.0286+lips[i]/l[i];this.rim.push(new V(mx+(x-mx)*k,-2.5,-(mn+(n-mn)*k)))}
      const way=[0];for(let i=1;i<line.length;i++)way.push(way[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
      for(let j=0;j<=rows;j++)line.forEach(([x,n],i)=>{
         const f=j/rows,k=Math.pow(Math.max(0,1-Math.pow(f,3.4)),.5),lip=mix(-.6,lips[i],smooth(0,.085,f))*k/l[i],bulge=k*(1+.03*Math.sin(Math.min(1,f*3)*Math.PI))+lip
         p.set(mx+(x-mx)*bulge,-.7-10.4*f+.5*noise(x*.3,n*.3+f*4),-(mn+(n-mn)*bulge))
         const v=patchy(p.x,p.z+f*9);c.copy(skin).lerp(light,.4*smooth(.4,.75,v)).lerp(dark,.35*smooth(.5,.2,v)).lerp(lime,smooth(.22,.52,f+.09*Math.sin(i*.31)+.1*(v-.5)))
         b.point(p,c,way[i]*.8,f*13,mix(1,.72,f),0,.5)
      })
      b.join(0,line.length-1,rows,false);root.add(b.mesh(plain,'Belly'))
      // -------- the legs, green up to the hip
      for(const [x,n,fore] of [[12.6,-8.6,1],[13.2,8.6,1],[-12.6,-9,0],[-13,9,0]] as const){
         const leg=new T.Group(),l=new Draft(),h=sole+.4
         loft(l,[[2.4,1.2,1.2],[1.1,2.9,2.9],[-1.5,4.3,4.4],[-5.5,4.0,4.2,fore?-.3:.5],[-9.5,3.15,3.3,fore?-.5:.9],[-13,3.0,3.2,fore?0:.4],[h+3.2,3.4,3.8,.4],[h+1.5,3.7,4.2,.5],[h+.62,3.75,4.25,.5],[h+.20,3.5,4.0,.5],[h+.02,2.8,3.2,.5],[h-.05,1.4,1.7,.5],[h-.05,0,0,.5]] as Lathe[],ink.leg,{segments:64,steps:4,
            pigment:(k,a,y)=>{const v=patchy(a*3+x,y*.8);k.copy(green).lerp(light,.10).multiplyScalar(.82+.36*v).lerp(skin,smooth(-5.6,-1.2,y+2.4*(v-.5))).multiplyScalar(1-.22*smooth(-11,h,y))},mask:()=>[.95,0,.5]})
         // Three toes with a nail each, and each looks straight out from where it grows.
         const claws=new Draft(),q=new V(),up=new V(0,1,0)
         for(const k of [-1,0,1]){
            const a=k*.66,s=1-.08*Math.abs(k),yaw=-Math.atan2(Math.sin(a)/4.25,Math.cos(a)/3.75),from=claws.count,at=new V(.5+3.75*Math.cos(a),h+1.16,4.25*Math.sin(a)),nailAt=new V(1.52*s,-.40,0).applyAxisAngle(up,yaw).add(at),turned=(w:V)=>void w.applyAxisAngle(up,yaw)
            oval(l,at,1.95*s,1.24*s,1.46*s,ink.leg,{segments:44,steps:30,deform:turned,pigment:(w,_a,y)=>w.copy(green).lerp(light,.12).multiplyScalar((.88+.30*patchy(k*7+x,y))*(.72+.32*smooth(-1.2,.7,y)))})
            oval(claws,nailAt,.98*s,.70*s,.84*s,ink.claw,{segments:40,steps:26,deform:w=>{const t=clamp(w.x/.98*.5+.5);w.y=w.y*(1-.36*t*t)-.20*t*t;w.z*=1-.34*t*t;turned(w)},pigment:(w,_a,y)=>w.multiplyScalar(.80+.24*smooth(-.6,.5,y))})
            for(let i=from;i<claws.count;i++){q.set(claws.p[i*3]-nailAt.x,claws.p[i*3+1]-nailAt.y,claws.p[i*3+2]-nailAt.z).applyAxisAngle(up,-yaw);claws.uv[i*2]=Math.abs(Math.atan2(q.z,q.y))/TAU;claws.uv[i*2+1]=clamp(q.x/.98*.5+.5)}
         }
         leg.add(claws.mesh(nail,'Claws'),l.mesh(paw,'Leg'));leg.position.set(x,-.6,-n);root.add(leg);this.legs.push(leg)
      }
      // -------- the neck, with a row of plates on either side of the way up
      const tube=(to:T.Group,joints:readonly (readonly [number,number,number,number])[],name:string,rows_:number,round:readonly [number,number]=[0,0])=>{
         const d=new Draft();limb(d,joints.map(([x,y,w,h])=>({p:new V(x,y,0),w,h})),{sides:56,rows:rows_,round,ink:(k,a,_f,q)=>back(k,a,q.x+30,q.y+q.z)});const m=d.mesh(flesh,name);to.add(m);return m}
      tube(neck,spine,'Neck',84);neck.position.copy(neckAt);root.add(neck)
      const horn=(x:number,y:number,z:number,high:number,seed:number)=>{
         const d=new Draft();loft(d,[[-.5,high*.44,high*.22],[.1*high,high*.40,high*.20],[.55*high,high*.27,high*.13],[.88*high,high*.11,high*.06],[high,0,0]] as Lathe[],0x9a8cae,{segments:32,steps:6,origin:new V(x,y,z),rotation:new T.Quaternion().setFromEuler(new T.Euler(Math.sign(z)*.32,noise(seed,2)*.6-.3,.34)),
            pigment:(k,a,q)=>k.multiplyScalar(.74+.40*noise(a*2+seed,q*2.2)+.2*smooth(0,high,q))});return d.mesh(nail,'Plate')}
      for(let i=0;i<5;i++){const f=.24+.145*i,t=f*(spine.length-1),k=Math.floor(t),A=spine[k],B=spine[k+1],q=t-k,x=mix(A[0],B[0],q),y=mix(A[1],B[1],q)+mix(A[3],B[3],q);for(const s of [-1,1])neck.add(horn(x,y-.75,s*1.95,1.9-.12*i,i*3+s))}
      // -------- the tail
      tails.forEach((o,i)=>{const g=new T.Group();g.name='Tail '+(i+1);g.position.copy(o.at);(i?this.tail[i-1]:root).add(g);this.tail.push(g);tube(g,o.joints as never,'Tail',i===2?64:i?34:52,i===2?[0,0]:[0,0])})
      for(const [i,x,y,s] of [[0,-3.2,3.55,2.1],[0,-7.2,2.15,1.8],[1,-3.8,2.3,1.5],[1,-7.6,1.6,1.25]] as const)for(const e of [-1,1])this.tail[i].add(horn(x,y-.6,e*(1.55-.12*i-.05*s),s,x+e))
      // -------- the head: from here on +z is forward, like Zilly's
      head.position.copy(headAt);head.rotation.y=Math.PI/2;neck.add(head)
      const h=new Draft(),R=120,C=150
      for(let j=0;j<=R;j++)for(let i=0;i<=C;i++){
         const f=j/R,a=mix(-Math.PI/2,Math.PI*1.5,i/C),v=(head_(f,a,p),patchy(p.x*1.3+60,p.z*1.3)),sa=Math.sin(a)
         // Under the nostrils it gives way, or it would be seen at the bottom of them.
         if(sa>0)p.y-=.62*Math.exp(-(((Math.abs(p.x)-1.22)/.50)**2)-(((p.z-.262*S+.62)/.58)**2))
         c.copy(skin).lerp(light,.45*smooth(.6,4.6,p.y)*(.6+.8*v)).lerp(dark,.34*smooth(.5,.2,v)+.25*smooth(-1,-4.4,p.z))
         if(sa<0)c.lerp(new T.Color(ink.mouth),.8*smooth(0,-.4,sa))
         else c.lerp(new T.Color(ink.mouth),.5*smooth(.10,.0,sa)*smooth(.3,.4,f))
         h.point(p,c,a*4.2,p.z,sa<0?.6:1,0,.5)
      }
      h.join(0,C,R)
      // Nostrils: two bumps that look up and out, with a hole in each. And over each tooth her lip bulges a little.
      const N=.262*S,snout=new Draft()
      for(const s of [-1,1]){
         const turn=new T.Quaternion().setFromEuler(new T.Euler(-.10,s*.34,-s*.20)),at=new V(s*1.20,2.30,N-.62)
         // Rings round the way the hole looks out, close together where its rim is. One turn of them is one ring of the hole.
         const out=new V(.16*s,.90,.40).normalize(),fore=new V(0,0,1).addScaledVector(out,-out.z).normalize(),side=new V().crossVectors(out,fore),first=snout.count,many=72
         const rings=[...Array.from({length:17},(_,j)=>j/16*1.5),...Array.from({length:30},(_,j)=>1.5+(j+1)/30*(Math.PI/.47-1.5))]
         for(const e of rings)for(let i=0;i<=many;i++){
            const a=i/many*TAU,long=1+.30*Math.cos(a)**2-.10*Math.cos(a),q=e<=1.5?.47*e*long:mix(.47*1.5*long,Math.PI,(e-1.5)/(Math.PI/.47-1.5)),deep=smooth(1.0,.34,e)
            p.copy(out).multiplyScalar(Math.cos(q)).addScaledVector(fore,Math.sin(q)*Math.cos(a)).addScaledVector(side,Math.sin(q)*Math.sin(a));p.set(p.x*1.02*(1-.16*smooth(.1,.8,p.y*.8)),p.y*.80,p.z*1.20)
            p.addScaledVector(out,.055*Math.exp(-(((e-1.10)/.24)**2))-.64*deep)
            c.set(ink.skin).lerp(light,.34*smooth(-.2,.8,p.y)*(1-deep)).lerp(dark,.55*deep);p.applyQuaternion(turn).add(at);snout.point(p,c,i/many*4,e,1,deep,.5)
         }
         snout.join(first,many,rings.length-1)
      }
      const tooth=(d:Draft,x:number,y:number,z:number,l:number,dn:number,r:number)=>loft(d,[[-.42,0,0],[-.36,r*.72,r*.66],[-.1,r,r*.9],[l*.35,r*.86,r*.78],[l*.75,r*.42,r*.40],[l*.95,r*.12,r*.12],[l,0,0]] as Lathe[],ink.claw,{segments:22,steps:5,origin:new V(x,y,z),rotation:new T.Quaternion().setFromEuler(new T.Euler(dn>0?Math.PI:0,0,0)),pigment:(k,_a,y_)=>k.multiplyScalar(.76+.3*smooth(0,l,y_))})
      const upper=new Draft(),lower=new Draft(),lip=(f:number,s:number)=>{head_(mix(.40,.965,f),s>0?0:Math.PI,p);return new V(p.x*.90,0,p.z*.985)}
      for(const s of [-1,1])for(let i=0;i<9;i++){const q=lip(Math.pow(i/8.4,.9),s),big=i%2?.32:.42;tooth(upper,q.x,.05,q.z,i%2?.85:1.25,1,big)
         oval(snout,new V(q.x+s*.05,.20,q.z),big*1.62,big*1.34,big*1.75,ink.skin,{segments:26,steps:18,pigment:(k,_a,y)=>k.lerp(new T.Color(ink.mouth),.5*smooth(.05,-.45,y)).lerp(light,.18*smooth(.0,.5,y))})}
      const skull=h.mesh(face,'Head');head.add(skull,snout.mesh(face,'Nose and lips'),upper.mesh(nail,'Teeth'))
      const J=new Draft();for(let j=0;j<=70;j++)for(let i=0;i<=100;i++){
         const f=j/70,a=mix(-Math.PI/2,Math.PI*1.5,i/100),z=mix(-.06,.272,f),end=Math.pow(Math.max(0,1-Math.pow(Math.abs(f*2-1),3)),.5),w=(.130-.040*smooth(.4,.95,f))*end,ca=Math.cos(a),sa=Math.sin(a)
         p.set(Math.sign(ca)*Math.pow(Math.abs(ca),.85)*w*S,(sa<0?-Math.pow(-sa,.8)*.066*end:sa*.006)*S,z*S)
         c.copy(skin).lerp(lime,.85*smooth(-.1,-.8,sa));if(sa>0)c.set(ink.mouth)
         J.point(p,c,a*3.4,p.z,sa>0?.5:.9,0,.5)
      }
      J.join(0,100,70);oval(J,new V(0,.35,2.9),1.75,.6,3.3,0xd87b86,{segments:28,steps:14})
      for(const s of [-1,1])for(let i=0;i<7;i++){const q=lip(.06+i/8.2,s);tooth(lower,q.x*.90,.12,q.z-.5,i%2?.6:.85,-1,.3)}
      jaw.add(J.mesh(face,'Jaw'),lower.mesh(nail,'Teeth below'));jaw.position.set(0,-.34,-.14);head.add(jaw)
      for(const s of [-1,1]){
         const eye=new Eye(u,{size:1.42,lid:face,iris:[0x3f7a44,0xf0c552],wide:.62,ink:(k,y)=>k.copy(light).lerp(dark,.30*smooth(.5,-1,y)),lids:[-1.24,.40],roll:-s*.50})
         eye.root.position.set(s*2.92,3.02,2.62);eye.root.rotation.set(-.08,s*.60,0,'YXZ');head.add(eye.root);this.eyes.push(eye)
      }
      // The crest: leaves as long as boats, in two rows, with a way between them. Each stands on its stalk, and every stalk
      // comes out of her: out of the skull in front, out of the nape behind.
      const a0=new T.Color(0x2f6636),a1=new T.Color(0xa3bf57),on=(x:number,z:number)=>{
         const f=(z/S+.165)/.465,w=(head_(f,0,p),p.x),ca=Math.pow(Math.min(1,x/Math.max(.01,w)),1.25);head_(f,Math.acos(ca),p)
         return Math.max(p.y,2.85+.478*(z+1.2))}
      for(const s of [-1,1])for(let i=0;i<7;i++){
         const g=new T.Group(),d=new Draft(),f=i/6,l=mix(3.9,7.0,Math.sin(Math.PI*(f*.75+.2))),way=new V(s*(.52+.12*(i%2)),1.05-.62*f,-.55-1.05*f).normalize(),x=mix(1.75,1.15,f),z=mix(.9,-4.3,f)
         blade(d,new V(),way.clone().multiplyScalar(l),new V(0,l*.15,-l*.08),new V(-way.z,0,way.x).normalize().multiplyScalar(l*.20),a0,a1,{rows:24,cols:10,taper:.74,crease:.20,curl:-.12,stalk:.15,fine:true})
         g.add(d.mesh(leaf,'Leaf of the crest'));g.position.set(s*x,on(x,z)-.32,z);g.userData.middle=way.clone().multiplyScalar(l*.55).add(g.position);head.add(g);this.crest.push(g);this.apart.push(0)
      }
      // Grapes at the back of the neck, as big as houses' roofs, and two tendrils that come up between the leaves and curl.
      const g=new Draft();for(const [x,y,z,r] of [[1.9,3.6,-4.5,.95],[-1.9,3.6,-4.5,.95],[2.75,2.5,-4.3,.85],[-2.75,2.5,-4.3,.85],[2.5,3.0,-5.7,.8],[-2.5,3.0,-5.7,.8]] as const)oval(g,new V(x,y,z),r,r*1.05,r,0x5e3496,{segments:36,steps:26,pigment:(k,_a,y_)=>k.lerp(light,.5*smooth(-r,r,y_)).lerp(dark,.35*smooth(0,-r,y_))})
      head.add(g.mesh(celPaint(u,'vec4 g_=texture(randomField,patchUV*vec2(1.,.6)),h_=texture(randomField,patchUV*vec2(2.3,1.4)+.3);vec3 s_=brush(patchUV*vec2(.42,.30))*detail;base*=.80+.26*g_.g+.30*s_.x;base=mix(base,dye(vec3(.66,.60,.86)),.36*smoothstep(.46,.74,h_.r*.42+g_.b*.34+.26*sat(n.y)+.22*s_.y));wrap=.3;rim=.5;spice=.4;broad=.34;'),'Grapes'))
      const tn=new Draft();for(const s of [-1,1]){
         const from=new V(s*1.45,3.5,-.5),to=new V(s*2.5,6.7,-1.5),out=new V(s*.86,0,-.50).normalize(),side=new V(-out.z,0,out.x),wide=.98
         sweep(tn,Array.from({length:34},(_,i)=>{const f=i/33;if(f<.36){const g=f/.36;return ring(from.clone().lerp(to,g).addScaledVector(out,-.42*Math.sin(Math.PI*g)),mix(.21,.155,g))}
            const g=(f-.36)/.64,q=g*TAU*1.9,r=wide*(1-.86*g);return ring(to.clone().addScaledVector(out,wide-r*Math.cos(q)).addScaledVector(up,r*Math.sin(q)).addScaledVector(side,.42*g),mix(.155,.035,g))}),new T.Color(0x86ad4c),{sides:12,divisions:120})
      }
      head.add(tn.mesh(leaf,'Tendrils'))
      this.pose({t:0})
   }
   /** `stride` runs on with every step, `up` lifts the neck, `open` the eyes, `turn` brings the neck round to the south, and the tail with it. `dive` puts both under water. */
   pose({t,stride=0,step=0,up=1,open=0,sway=1,look,talk=0,lower=0,turn=0,dive=0}:{t:number;turn?:number;dive?:number;stride?:number;step?:number;up?:number;open?:number;sway?:number;look?:V;talk?:number;lower?:number}){
      const dt=clamp(t-this.was,0,.1);this.was=t
      const {legs,neck,head,tail,jaw,eyes,crest}=this
      legs.forEach((l,i)=>{const q=stride+[0,Math.PI,Math.PI*1.5,Math.PI*.5][i],lift=Math.max(0,Math.sin(q));l.rotation.z=.20*Math.cos(q)*step;l.position.y=-.6+2.1*lift*lift*step})
      // Under water it is drawn in as well: at its root it is so thick that it would stand beside the hill before anything has happened.
      neck.position.set(neckAt.x-6*dive,neckAt.y-7.5*dive,neckAt.z);
      neck.rotation.set(0,-turn,mix(-.50,0,smooth(0,1,up))-.05*lower-.62*dive);head.rotation.z=0;head.rotation.x=mix(.10,0,up)+.03*Math.sin(t*.9)*sway+.22*lower
      tail.forEach((g,i)=>{g.rotation.y=sway*[.13,.20,.26][i]*Math.sin(t*.74-i*.95)+turn*.55;g.rotation.z=.02*Math.sin(t*1.1+i)*sway+(i?0:.42*dive)})
      this.wide=damp(this.wide,talk?.10+.10*Math.abs(Math.sin(t*4.3))+.05*Math.sin(t*7.1):.012+.01*Math.sin(t*.8),9,dt);jaw.rotation.x=this.wide
      const blink=open>.6&&(t*.21)%1<.022?0:1;for(const e of eyes)e.pose(dt,open*blink,look)
      crest.forEach((g,i)=>{g.rotation.x=.05*Math.sin(t*1.3+i*.8);g.rotation.z=.04*Math.sin(t*1.1+i*1.7)+this.apart[i]})
   }
   /** Whoever looks over his shoulder while he stands at her brow stands in her crest. The leaves lean aside for them. */
   part(eye:V,dt:number){
      this.head.updateWorldMatrix(true,false);const q=this.head.worldToLocal(this.q.copy(eye))
      this.crest.forEach((g,i)=>{const s=Math.sign(g.position.x);this.apart[i]=damp(this.apart[i],-s*.95*smooth(5.2,2.2,q.distanceTo(g.userData.middle as V)),5,dt)})
   }
}
