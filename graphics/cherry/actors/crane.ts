import * as T from 'three'
import {V,TAU,clamp,damp,mix,rng,smooth,wrap} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval,type Lathe} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {seat} from '../stage/terraces'

// The great crane. She is as long as a boat and as light as a letter. Every
// quill of her wings is a sheet of its own that hangs on one of three bones,
// so when the bones fold the feathers slide over each other like a fan, and
// when they open there is a wing. Built looking along +z, and the middle of
// her body is the origin. Her left is +x.
const snow=new T.Color(0xd8cec8),pearl=new T.Color(0xbfb3bd),ink=new T.Color(0x262230),slate=new T.Color(0x322d3c),red=new T.Color(0xbe3a30)

// ------------------------------------------------------------------ the body
// Along z: half its width, half its height, and how far its middle is lifted.
type Hull=[number,number,number,number][]
const hull:Hull=[[-3.05,.02,.02,.46],[-2.85,.26,.18,.44],[-2.3,.62,.46,.34],[-1.5,.98,.82,.14],[-.5,1.22,1.06,.02],[.45,1.26,1.13,0],[1.3,1.09,1.02,.10],[1.9,.84,.84,.28],[2.35,.60,.62,.46],[2.62,.36,.38,.55],[2.72,.02,.02,.58]]
// The black sash that hangs over her tail.
const skirt:Hull=[[-3.75,.05,.04,.20],[-3.5,.36,.22,.20],[-3.0,.66,.46,.20],[-2.3,.86,.70,.26],[-1.4,.98,.86,.24],[-.6,1.02,.90,.16]]
// Below its middle she is flat, or she would roll away in her sleep.
const keel=.80
const on=(h:Hull,z:number)=>{let i=1;while(i<h.length-1&&h[i][0]<z)i++;const a=h[i-1],b=h[i],f=clamp((z-a[0])/(b[0]-a[0]));return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f)]}
// A point on a hull, `a` round from the top, and `off` away from it.
const skin=(h:Hull,z:number,a:number,off:number,out:V)=>{
   const [w,h0,y]=on(h,z),t=h0*(Math.cos(a)<0?keel:1),nx=Math.sin(a)/Math.max(.05,w),ny=Math.cos(a)/Math.max(.05,t),l=Math.hypot(nx,ny)
   return out.set(Math.sin(a)*w+nx/l*off,y+Math.cos(a)*t+ny/l*off,z)
}
// Feathers are laid from the tail forwards, so that each laps over the next.
const pa=new V(),pb=new V()
function plume(b:Draft,h:Hull,z:number,angle:(z:number)=>number,off:(z:number)=>number,long:number,wide:number,lift:number,tone:T.Color,shade=0,tip=.55){
   const k=b.count
   for(let j=0;j<=5;j++)for(const s of [-1,-.5,0,.5,1]){
      const f=j/5,zz=Math.max(h[0][0]+.02,z-f*long),half=wide*Math.sqrt(Math.max(0,1-(1-Math.min(1,f*2.6+.35))**2))*Math.sqrt(Math.max(0,1-Math.max(0,(f-tip)/(1-tip))**2.3))
      const a=angle(zz),q=skin(h,zz,a,off(zz)+.03+lift*f-.05*s*s*wide*3,pa),e=skin(h,zz,a+.05,off(zz),pb).sub(skin(h,zz,a-.05,off(zz),new V())).normalize()
      b.point(q.addScaledVector(e,s*half),tone,s,f,1,1,shade)
   }
   b.join(k,4,5)
}
function body(){
   const b=new Draft(),r=rng(4407),c=new T.Color(),lie=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)
   loft(b,hull.map(([z,w,h,y])=>[z,w,h,0,-y] as Lathe),0xffffff,{segments:36,steps:3,rotation:lie,deform:(p,a,z)=>{const y=on(hull,z)[2];if(Math.cos(a)>0)p.z=-y+(p.z+y)*keel},pigment:(k,a)=>k.copy(snow).lerp(pearl,.55*smooth(-.1,1,Math.cos(a))),mask:()=>[1,0,0]})
   for(let i=0;i<330;i++){
      const z=mix(-2.55,2.42,(i/329)**.92),a=i*2.39996
      c.copy(snow).lerp(pearl,clamp(.06+.50*smooth(.2,-1,Math.cos(a))+r(0,.14)))
      plume(b,hull,z,()=>a,()=>0,r(.86,1.16)*(z>2?.66:1),r(.17,.23)*(z>2?.8:1),r(.02,.06),c,r(0,.35))
   }
   // A short white tail under everything.
   for(let i=0;i<11;i++){
      const f=i/5-1,d=new V(f*.62,-.10-.10*f*f,-1).normalize(),p=new V(f*.34,.26-.03*Math.abs(f),-2.55),q=new V().crossVectors(new V(0,1,0),d).normalize()
      petal(b,p,p.clone().addScaledVector(d,1.5-.22*f*f),q.multiplyScalar(.21),i%2?0xcdc2be:0xd8cec8,new V(0,.05,0))
   }
   return b
}
// Her wings as they lie on her flanks, white to the elbow and black behind it,
// and the plumes of the sash between them. When she opens the real wings, this
// slips away under the first feathers.
const top=(z:number)=>mix(.16,.50,smooth(-2.9,1.7,z)),foot=(z:number)=>mix(.62,1.98,smooth(-3,-.2,z))*mix(1,.80,smooth(1.1,2.1,z))
function folded(){
   const b=new Draft(),r=rng(311),c=new T.Color()
   for(let i=0;i<76;i++){
      const z=mix(-2.1,-.75,i/75),a=mix(-1.5,1.5,(i*.618034)%1)
      plume(b,skirt,z,()=>a,()=>.05,r(1.35,1.7),r(.17,.22),r(.02,.07),c.copy(i%5===2?slate:ink),r(0,.35),.45)
   }
   for(const s of [-1,1]){
      const at=(v:number)=>(z:number)=>s*mix(top(z),foot(z),v),off=(v:number)=>(z:number)=>.06+.25*Math.sqrt(Math.max(0,1-(2*v-1)**2))*smooth(-3.05,-1.2,z)*smooth(2.25,1.2,z)
      for(let i=0;i<34;i++){const v=.04+.92*((i*.618034)%1);plume(b,hull,mix(-1.55,-.2,i/33),at(v),off(v),r(1.35,1.6),r(.15,.19),r(.02,.05),c.copy(i%4===1?slate:ink),r(0,.35),.4)}
      for(let i=0;i<118;i++){
         const v=.03+.94*((i*.618034)%1),z=mix(-.35,2.02,(i/117)**.95)
         c.copy(snow).lerp(pearl,.34*v+r(0,.12))
         plume(b,hull,z,at(v),off(v),mix(1.25,.62,i/117)*r(.92,1.06),mix(.20,.155,i/117),r(.02,.05),c,r(0,.35))
      }
   }
   return b
}
// ------------------------------------------------------------------ the neck
// A tube round a curve that is laid anew every time she moves. Black in front
// and white behind, as it should be.
const rows=34,cols=16
function neck(){
   const b=new Draft(),c=new T.Color(1,1,1)
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=j/rows,a=(i/cols-.5)*TAU,back=Math.abs(a)/Math.PI
      // The black ends in a point on her breast, and the white behind runs up
      // to her cheeks.
      const front=smooth(.20,.32,f-.16*back),stripe=smooth(mix(.70,.60,smooth(.3,.95,f)),mix(.62,.52,smooth(.3,.95,f)),back)
      c.copy(snow).lerp(ink,front*stripe)
      b.point(new V(0,0,0),c,i/cols,f,1,Number(front*stripe>.5),0)
   }
   b.join(0,cols,rows)
   return b
}
// ------------------------------------------------------------------ the head
function head(u:Fields){
   const root=new T.Group(),b=new Draft(),bill=new Draft(),low=new Draft(),jaw=new T.Group(),c=new T.Color()
   oval(b,new V(0,.07,.42),.44,.45,.64,snow,{segments:32,steps:20,pigment:(k,a,y)=>{
      const w=Math.sqrt(Math.max(0,1-(y/.45)**2)),z=.64*w*Math.cos(a)
      // Black cheeks and a black chin, white from behind the eyes.
      k.copy(snow).lerp(ink,smooth(.15,.07,y-.10*z)*smooth(-.42,-.26,z+.35*Math.max(0,-y)))
   }})
   // The red crown is bare skin, as rough as a strawberry.
   oval(b,new V(0,.335,.50),.33,.235,.46,red,{segments:28,steps:14,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),.20),pigment:(k,a,y)=>k.copy(red).lerp(c.set(0x8a2830),.55*smooth(.10,-.06,y)+.12*Math.sin(a*9+y*40)*Math.cos(y*61)),mask:()=>[1,0,.5]})
   // A few plumes stand off from the back of her head.
   for(let i=0;i<13;i++){const f=i/6-1,d=new V(f*.55,.16-.30*Math.abs(f),-1).normalize(),p=new V(f*.32,.30-.22*Math.abs(f),.05);petal(b,p,p.clone().addScaledVector(d,.40),new V().crossVectors(new V(0,1,0),d).normalize().multiplyScalar(.10),0xd8cec8,new V(0,.03,0))}
   sweep(bill,[ring(new V(0,.055,.90),.21,.18),ring(new V(0,.03,1.3),.14,.13),ring(new V(0,-.03,1.95),.085,.08),ring(new V(0,-.10,2.62),.036,.034),ring(new V(0,-.13,2.80),.010)],new T.Color(0x84795a),{sides:12,divisions:18,cavity:.86})
   sweep(low,[ring(new V(0,-.03,0),.16,.11),ring(new V(0,-.05,.45),.105,.07),ring(new V(0,-.09,1.1),.06,.045),ring(new V(0,-.145,1.70),.012)],new T.Color(0x6b6342),{sides:10,divisions:14,cavity:.8})
   for(const s of [-1,1])oval(bill,new V(.128*s,.08,1.24),.012,.02,.10,0x342c30,{segments:8,steps:5})
   jaw.position.set(0,-.05,.98)
   jaw.add(low.mesh(celPaint(u,'rim=.18;wrap=.2;'),'Lower bill'))
   root.add(b.mesh(celPaint(u,feathered),'Head'),bill.mesh(celPaint(u,'base*=.86+.26*brush(vec2(patchUV.x,patchUV.y*.6)).r;base=mix(base,dye(vec3(.80,.66,.40)),smoothstep(.4,1.9,patchUV.y)*.6);rim=.18;wrap=.2;'),'Bill'),jaw)
   return {root,jaw}
}
// An eye as large as a plate. The lids are painted on, so they can close to a
// single line. The outer corner hangs a little, which makes her look kind.
interface Look{open:{value:number};gaze:{value:T.Vector2};shine:{value:number}}
function eyeball(u:Fields,look:Look,sign:number){
   const b=new Draft(),c=new T.Color(1,1,1),n=28,m=18
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,s=j/m*1.72,q=new V(Math.sin(s)*Math.cos(a),Math.sin(s)*Math.sin(a),Math.cos(s));b.point(q.clone().multiplyScalar(.315),c,q.x*sign,q.y,1,q.z,0,q)}
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i;b.quad(k,k+n+1,k+n+2,k+1)}
   // Three lashes at the outer corner.
   const p=celPaint(u,/*glsl*/`
      // q.x runs from the bill to the back of her head.
      vec2 q=patchUV;
      float d=length(q-gaze*.30),fibre=texture(randomField,vec2(atan(q.y-gaze.y*.3,q.x-gaze.x*.3)*.6366,d*.2)).r;
      base=mix(dye(vec3(.70,.34,.16)),dye(vec3(.93,.68,.30)),smoothstep(.76,.44,d+.2*(fibre-.5)));
      base=mix(base,dye(vec3(.09,.05,.11)),max(smoothstep(.47,.44,d),smoothstep(.76,.82,d)));
      float glint=max(smoothstep(.170,.145,length(q-vec2(-.17,.31))),smoothstep(.085,.065,length(q-vec2(.20,-.18))));
      add=base*(.10+.45*shine)*(1.-smoothstep(.47,.42,d))+glint*vec3(.98,.94,.88)*mix(.5,1.,day);
      base=mix(base,vec3(0.),glint);
      float bend=q.x*q.x,droop=.20*q.x*(1.-.6*open);
      // The upper lid comes down to a line that sags like a hammock.
      float line=mix(-.34+.40*bend,.90-.62*bend,open)-droop,lower=mix(-.34+.40*bend,-.94+.42*bend,smoothstep(0.,.5,open))-droop*(1.-smoothstep(0.,.5,open));
      float shut=max(smoothstep(line-.02,line+.02,q.y),smoothstep(lower+.02,lower-.02,q.y));
      float lash=smoothstep(.10,.06,abs(q.y-line+.02))*(1.-.45*open)+smoothstep(.05,.025,abs(q.y-lower))*.55;
      float crease=smoothstep(.05,.02,abs(q.y-line-.17+.10*bend))*smoothstep(.95,.5,abs(q.x))*.32;
      vec3 lid=mix(dye(vec3(.77,.64,.66)),dye(vec3(.84,.79,.78)),smoothstep(-.4,.7,q.y));
      base=mix(base,lid,shut);add*=1.-shut;
      base=mix(base,base*dye(vec3(.62,.48,.56)),crease*shut);
      base=mix(base,dye(vec3(.14,.09,.15)),min(1.,lash*step(-.05,A.y)));
      rim=.12;wrap=.40;spice=.1;`,{open:look.open,gaze:look.gaze,shine:look.shine})
   p.fragmentShader='uniform float open,shine;uniform vec2 gaze;\n'+p.fragmentShader
   return b.mesh(p,'Eye of the crane')
}
// Painted like down: soft strokes that follow the lay of the feathers, lilac
// in the shade and cream in the light. Black stays black against the sun: the
// light through the edge of a feather takes the colour of the feather.
const down_=/*glsl*/`
   float turned=smoothstep(-.30,.45,dot(n,keyLight)),facing=1.-sat(dot(n,normalize(cameraPosition-P))),against=smoothstep(.1,.95,dot(normalize(P-cameraPosition),sun));
   base*=mix(vec3(.93,.90,1.07),vec3(1.03,1.,.955),turned);
   wrap=.20;rim=.13;spice=.10;
   add=base*mix(.03,.05,day)+base*day*vec3(1.,.80,.62)*(.10+.95*against)*facing*facing*facing*.8;`
const feathered=/*glsl*/`
   vec3 g=brush(P.xz*.34+P.y*.27),h=brush(P.xy*1.3+P.z*.9);
   base*=.90+.13*g.r+.09*h.g;
   base=mix(base,base*dye(vec3(.84,.79,.91)),.5*smoothstep(.45,1.,abs(patchUV.x))*A.y*smoothstep(.05,.4,patchUV.y));
   base*=1.+.08*A.y*smoothstep(.66,.95,patchUV.y);
   base=mix(base,base*(.72+.42*brush(P.xy*7.+P.z*5.).r),step(.4,A.z)*(1.-A.y));`+down_

// ----------------------------------------------------------------- the wings
// One quill: broad after a hand's breadth, with a round tip and a slight sag.
function quill(){
   const b=new Draft(),c=new T.Color(1,1,1),n=9
   for(let j=0;j<=n;j++)for(let i=0;i<=4;i++){
      const f=j/n,s=i/2-1,half=.5*Math.sqrt(Math.max(0,1-(1-Math.min(1,f*5.5+.22))**2))*Math.sqrt(Math.max(0,1-Math.max(0,(f-.70)/.30)**2.2))
      b.point(new V(s*half,.055*(1-s*s)*Math.sqrt(half*2)-.02,f),c,s,f,1,f,0)
   }
   b.join(0,4,n,true)
   return b.geometry()
}
interface Quill{bone:0|1|2;at:number;open:number;shut:number;long:number;wide:number;up:number;low:number;tone:T.Color;fore:number}
const bones=[1.95,2.65,2.05]
const deg=Math.PI/180
const quills:Quill[]=(()=>{
   const list:Quill[]=[],r=rng(99),tint=(c:T.Color,k:number)=>c.clone().multiplyScalar(k)
   const add=(bone:0|1|2,at:number,open:number,shut:number,long:number,wide:number,up:number,low:number,tone:T.Color,fore=0)=>list.push({bone,at,open:open*deg,shut:shut*deg,long,wide,up,low,tone:tint(tone,r(.95,1.03)),fore})
   // Ten white fingers on the hand, thirteen black quills on the forearm, and
   // the long black plumes of the arm that hang over her tail when she folds.
   for(let i=0;i<10;i++){const f=i/9;add(2,.04+.95*f,mix(80,9,f**1.2),mix(99,94,f),[2.75,2.9,3.05,3.2,3.3,3.34,3.3,3.15,2.9,2.5][i],.46,.004*i,mix(.16,-.12,f),f>.62?tint(pearl,1.02):snow)}
   for(let i=0;i<13;i++){const f=i/12;add(1,1-f*.98,mix(82,94,f),mix(93,100,f),mix(2.86,3.02,f),.50,.05+.004*i,mix(.02,.50,f),i%4===3?slate:ink)}
   for(let i=0;i<7;i++){const f=i/6;add(0,1-.98*f,mix(95,101,f),mix(96,100,f),mix(3.05,3.1,f),.62,.10+.006*i,mix(-.12,.40,f),i%3===2?slate:ink)}
   // Three rows of white coverts over their roots.
   for(const [n,long,wide,up,fore] of [[27,1.66,.46,.15,.02],[27,1.10,.44,.20,.08],[27,.72,.40,.25,.16]] as const)for(let i=0;i<n;i++){
      const f=i/(n-1)*2.98,bone=Math.min(2,Math.floor(f)) as 0|1|2,q=f-bone,ang=bone===2?mix(84,24,q**1.15):bone===1?mix(94,84,q):mix(100,95,q)
      add(bone,bone===2?.02+.90*q:q,ang,mix(97,92,f/3),long*(bone===2?mix(.92,.62,q):1),wide,up,-.22+1.02*(i*.618%1),i%3?snow:tint(snow,.97),fore)
   }
   for(let i=0;i<3;i++)add(1,.985,mix(34,58,i/2),92,.92,.24,.27,.02,snow,.14)
   return list
})()
// What the bones do at the moment. Everything in radians, and `open` between
// nothing and one.
export interface Wing{open:number;lift:[number,number,number];twist:number}
const o0=[1.50,-1.46,1.62],o1=[.34,-.30,.30],shoulder=new V(.92,.70,1.42)
const dir=new V(),out=new V(),chord=new V(),nor=new V(),f0=new V(),x0=new V(),p0=new V(),m0=new T.Matrix4(),knots=[new V(),new V(),new V(),new V()]
function lay(mesh:T.InstancedMesh,arms:T.InstancedMesh,from:number,sign:number,w:Wing){
   const fold=1-w.open
   knots[0].copy(shoulder).setX(shoulder.x*sign)
   const elev:number[]=[]
   for(let i=0;i<3;i++){
      const a=mix(o1[i],o0[i],fold),e=w.lift[i]*w.open-.10*fold
      elev.push(e)
      dir.set(sign*Math.cos(a)*Math.cos(e),Math.sin(e),-Math.sin(a)*Math.cos(e))
      // Folded, the hand lies on the forearm, and the forearm on the arm.
      knots[i+1].copy(knots[i]).addScaledVector(dir,bones[i]*mix(1,.93,fold))
      knots[i+1].x+=sign*fold*[.20,.02,.06][i];knots[i+1].y+=fold*[.05,-.02,-.10][i]
      const a0=knots[i],b0=knots[i+1],d=f0.subVectors(b0,a0),l=d.length(),r0=[.20,.17,.12][i]
      d.normalize();nor.set(0,1,0).addScaledVector(d,-d.y).normalize();x0.crossVectors(nor,d)
      m0.makeBasis(x0.multiplyScalar(r0*mix(1,.8,fold)),nor.multiplyScalar(r0*mix(.72,.9,fold)),d.multiplyScalar(l*1.08)).setPosition(a0)
      arms.setMatrixAt(from*3+i,m0)
   }
   chord.set(0,-Math.sin(w.twist),-Math.cos(w.twist))
   for(let i=0;i<quills.length;i++){
      const q=quills[i],k=q.bone,e=mix(k<2?mix(elev[k],elev[k+1],smooth(.5,1,q.at)*.5):elev[2],mix(-.62,-1.42,smooth(-.2,.65,q.low)),fold),ang=mix(q.open,q.shut,fold)
      out.set(sign*Math.cos(e),Math.sin(e),0)
      nor.crossVectors(out,chord).multiplyScalar(sign)
      f0.copy(out).multiplyScalar(Math.cos(ang)).addScaledVector(chord,Math.sin(ang))
      x0.crossVectors(nor,f0)
      p0.lerpVectors(knots[k],knots[k+1],q.at).addScaledVector(nor,q.up*mix(.8,1.25,fold)-.02).addScaledVector(chord,-q.fore)
      // Folded, they lie round her flank like tiles on a roof.
      p0.x+=sign*q.low*fold*.52;p0.y-=q.low*fold*.92
      m0.makeBasis(x0.multiplyScalar(q.wide*mix(1,.86,fold)),nor,f0.multiplyScalar(q.long*mix(1,q.up<.05?.74:.92,fold))).setPosition(p0)
      mesh.setMatrixAt(from*quills.length+i,m0)
   }
}
// ------------------------------------------------------------------- the legs
function legs(u:Fields){
   const b=new Draft(),c=new T.Color(0x3d3742)
   for(const s of [-1,1]){
      const x=.42*s
      sweep(b,[ring(new V(x,-.5,-.6),.30,.34),ring(new V(x,-.95,-1.35),.17,.2),ring(new V(x*.9,-1.12,-2.3),.095)],snow.clone().multiplyScalar(.92),{sides:12,divisions:14,cavity:.9})
      sweep(b,[ring(new V(x*.9,-1.12,-2.25),.092),ring(new V(x*.85,-1.16,-2.5),.12),ring(new V(x*.8,-1.14,-2.8),.075),ring(new V(x*.7,-1.12,-4.9),.07),ring(new V(x*.7,-1.12,-5.1),.10)],c,{sides:9,divisions:24,cavity:.86})
      for(const f of [-1,0,1])sweep(b,[ring(new V(x*.7,-1.12,-5.05),.06),ring(new V(x*.7+.16*f,-1.20,-5.55),.045),ring(new V(x*.7+.26*f,-1.30,-6.0+.12*Math.abs(f)),.02)],c,{sides:7,divisions:9,cavity:.84})
   }
   return b.mesh(celPaint(u,'base*=.86+.24*brush(vec2(patchUV.x,patchUV.y*1.4)).r;rim=.24;wrap=.2;'),'Legs of the crane')
}
// --------------------------------------------------------------------- moods
// Where the neck goes: the two handles of its curve and its end, and how the
// head sits on it.
interface Bow{a:V;b:V;end:V;tilt:number}
const root0=new V(0,.62,2.12)
const bows:Record<'doze'|'tall'|'fly'|'bow',Bow>={
   doze:{a:new V(0,3.05,3.35),b:new V(0,2.45,4.85),end:new V(0,.78,5.55),tilt:.40},
   tall:{a:new V(0,1.75,4.45),b:new V(0,3.8,2.35),end:new V(0,5.35,3.2),tilt:.10},
   fly:{a:new V(0,1.22,4.0),b:new V(0,1.0,6.0),end:new V(0,1.30,7.5),tilt:-.02},
   bow:{a:new V(0,2.9,4.0),b:new V(0,3.6,5.4),end:new V(0,2.35,6.3),tilt:.44}
}
export type Bearing=keyof typeof bows
export interface Mood{
   // Shares of the four ways to hold her neck. They add up to one.
   neck:Record<Bearing,number>
   // Where she looks: to the left, and up. And how far her bill is open.
   turn:number;nod:number;call:number
   lids:[number,number]
   left:Wing;right:Wing
   // 0 tucked in, 1 straight down, 2 trailing behind.
   legs:number
   breath:number
   flex:number
}
const wing=():Wing=>({open:0,lift:[0,0,0],twist:.05})
export const calm=():Mood=>({neck:{doze:1,tall:0,fly:0,bow:0},turn:0,nod:0,call:0,lids:[0,0],left:wing(),right:wing(),legs:0,breath:0,flex:0})
const e0=new T.Euler(),q0=new T.Quaternion(),tan=new V(),side=new V(),front=new V(),mid=new V(),axis=new V(1,0,0)
export class Crane{
   readonly root=new T.Group()
   readonly mood=calm()
   private frame=new T.Group()
   private throat:T.Mesh
   private head:T.Group
   private jaw:T.Group
   private looks:Look[]
   private feathers:T.InstancedMesh
   private arms:T.InstancedMesh
   private legs:T.Mesh
   private sash:T.Mesh
   private flex={value:0}
   private last=''
   constructor(u:Fields){
      const {root,frame}=this
      root.name='Great crane'
      const down=celPaint(u,feathered)
      this.throat=neck().mesh(celPaint(u,'base*=.84+.30*brush(vec2(patchUV.x*2.,patchUV.y*5.)).r;'+down_),'Neck of the crane')
      for(const k of ['position','normal'])(this.throat.geometry.getAttribute(k) as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
      const h=head(u)
      this.head=h.root;this.jaw=h.jaw
      this.looks=[1,-1].map(s=>{
         const look:Look={open:{value:0},gaze:{value:new T.Vector2()},shine:{value:0}},g=new T.Group()
         g.position.set(.30*s,.13,.60);g.rotation.y=1.18*s
         g.add(eyeball(u,look,s));this.head.add(g)
         return look
      })
      const vane=celPaint(u,/*glsl*/`
         float shaft=smoothstep(.09,.02,abs(patchUV.x)),barb=.5+.5*sin((patchUV.y*1.9+abs(patchUV.x)*.34)*120.);
         vec3 g=brush(vec2(patchUV.x*.5+C.r*7.,patchUV.y*.8));
         base*=.90+.16*g.r+.035*barb*detail;
         base*=mix(vec3(1.),vec3(.66,.62,.74),smoothstep(.60,1.,abs(patchUV.x))*.8);
         base*=1.+.16*shaft;
         base*=mix(.74,1.,smoothstep(0.,.35,patchUV.y));
`+down_+/*glsl*/`
         // Held against the sun a wing glows.
         add+=base*day*vec3(1.,.84,.70)*.42*against*(1.-turned);`,{flex:this.flex},'C*=instanceColor;P+=N*A.y*A.y*flex;')
      vane.vertexShader='uniform float flex;\n'+vane.vertexShader
      const n=quills.length
      this.feathers=new T.InstancedMesh(quill(),vane,n*2);this.feathers.name='Quills'
      for(let s=0;s<2;s++)quills.forEach((q,i)=>this.feathers.setColorAt(s*n+i,q.tone))
      const bar=new Draft();loft(bar,[[-.04,0,0],[0,.62,.62],[.10,.95,.95],[.5,.96,.96],[.92,.80,.80],[1,.5,.5],[1.03,0,0]],0xffffff,{segments:14,steps:2,rotation:new T.Quaternion().setFromAxisAngle(axis,Math.PI/2),pigment:k=>k.copy(snow)})
      this.arms=new T.InstancedMesh(bar.geometry(),down,6);this.arms.name='Wing arms'
      for(const m of [this.feathers,this.arms]){m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
      this.legs=legs(u)
      this.sash=folded().mesh(down,'Folded wings')
      frame.add(this.sash,body().mesh(down,'Body of the crane'),this.throat,this.head,this.feathers,this.arms,this.legs)
      root.add(frame)
      root.traverse(o=>{o.frustumCulled=false;o.userData.noClip=true})
      this.pose()
   }
   // Where a point on her back is in the world, for whoever sits there.
   seat(out:V){return out.copy(seat).applyMatrix4(this.root.matrixWorld)}
   pose(){
      const {mood:m,frame,throat,head,jaw,looks,feathers,arms,legs:l}=this,key=JSON.stringify(m)
      if(key===this.last)return
      this.last=key
      // ------------------------------------------------- neck and head
      const mix4=(k:'a'|'b'|'end',o:V)=>{o.set(0,0,0);for(const n of Object.keys(bows) as Bearing[])o.addScaledVector(bows[n][k],m.neck[n]);return o}
      const a=mix4('a',new V()),b=mix4('b',new V()),end=mix4('end',new V())
      let tilt=0;for(const n of Object.keys(bows) as Bearing[])tilt+=bows[n].tilt*m.neck[n]
      const s=Math.sin(m.turn*.62),swing=mix(1.7,.8,m.neck.fly)
      end.x+=s*swing;b.x+=s*swing*.62;end.y+=.5*m.nod;end.z-=.25*Math.abs(s)
      const pos=throat.geometry.getAttribute('position') as T.BufferAttribute,nrm=throat.geometry.getAttribute('normal') as T.BufferAttribute
      for(let j=0;j<=rows;j++){
         const f=j/rows,g=1-f
         mid.set(0,0,0).addScaledVector(root0,g*g*g).addScaledVector(a,3*g*g*f).addScaledVector(b,3*g*f*f).addScaledVector(end,f*f*f)
         tan.set(0,0,0).addScaledVector(root0,-3*g*g).addScaledVector(a,3*g*g-6*g*f).addScaledVector(b,6*g*f-3*f*f).addScaledVector(end,3*f*f).normalize()
         side.copy(axis).addScaledVector(tan,-tan.x).normalize();front.crossVectors(side,tan)
         const r=.225+.36*(1-f)**2.6+.09*smooth(.84,1,f)
         for(let i=0;i<=cols;i++){
            const w=(i/cols-.5)*TAU,x=Math.sin(w),y=Math.cos(w),k=j*(cols+1)+i
            pos.setXYZ(k,mid.x+r*(side.x*x+front.x*y),mid.y+r*(side.y*x+front.y*y),mid.z+r*(side.z*x+front.z*y))
            nrm.setXYZ(k,side.x*x+front.x*y,side.y*x+front.y*y,side.z*x+front.z*y)
         }
      }
      pos.needsUpdate=nrm.needsUpdate=true
      head.position.copy(end);head.rotation.set(tilt-m.nod*.8,m.turn,.10*m.turn,'YXZ')
      jaw.rotation.x=.34*m.call
      m.lids.forEach((v,i)=>{looks[i].open.value=v;looks[i].shine.value=smooth(.5,1,v)})
      // ---------------------------------------------------------- wings
      lay(feathers,arms,0,1,m.left);lay(feathers,arms,1,-1,m.right)
      feathers.instanceMatrix.needsUpdate=arms.instanceMatrix.needsUpdate=true
      this.flex.value=m.flex
      const open=Math.max(m.left.open,m.right.open),shut=smooth(.30,.03,open)
      this.sash.visible=shut>.02;this.sash.position.set(0,.36*(1-shut),.9*(1-shut));this.sash.scale.set(mix(.78,1,shut),mix(.60,1,shut),mix(.30,1,shut))
      feathers.visible=arms.visible=open>.004
      // ----------------------------------------------------------- legs
      l.visible=m.legs>.02
      const down=clamp(m.legs),trail=clamp(m.legs-1)
      // They hinge where they leave the body.
      q0.setFromEuler(e0.set(-1.35*(1-trail)*down-.12*(1-down),0,0));l.quaternion.copy(q0)
      p0.set(0,-.55,-.5);l.position.copy(p0).sub(new V(0,-.55,-.5).applyQuaternion(q0));l.scale.set(1,1,mix(.16,1,down))
      frame.scale.set(1+.012*m.breath,1+.022*m.breath,1+.006*m.breath)
   }
}
// A beat of her wings, from its phase and how hard she works.
export function beatOf(m:Mood,phase:number,power:number,open=1){
   const up=Math.max(0,Math.cos(phase)),s=Math.sin(phase)
   for(const w of [m.left,m.right]){
      w.open=open*(1-.16*power*up)
      w.lift[0]=.10+.62*power*s
      w.lift[1]=.06+.40*power*Math.sin(phase-.55)-.10*power
      w.lift[2]=.05+.52*power*Math.sin(phase-1.15)-.06*power
      w.twist=.06-.26*power*Math.cos(phase)
   }
   m.flex=.10+.42*power*Math.max(0,-Math.cos(phase))-.16*power*up
}
export const settle=(m:Mood,to:Partial<Record<Bearing,number>>,rate:number,dt:number)=>{for(const k of Object.keys(m.neck) as Bearing[])m.neck[k]=damp(m.neck[k],to[k]??0,rate,dt)}
export {wrap}
