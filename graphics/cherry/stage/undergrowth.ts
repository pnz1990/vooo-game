import * as T from 'three'
import {V,TAU,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {tuft} from '../../src/art/meadow'
import {blade,flower,pad} from '../../src/art/petals'
import {loft} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {aside,shy} from '../../src/render/shy'
import {globals,type Fields} from '../../src/render/field'
import type {Glow} from '../render/glow'
import {bearing,crawl,den,depth,fall,ground,ledge,ledgeOf,ledges,level,limbs,polar,shellAt,spot,stump,strands,sx,sn,taproot,turn,wall,within} from './hollows'
import {brink} from './cavern'
import {vestibule} from './isles'
import {lawnBlades} from './turf'

// What grows in the dark makes its own light. This list plants it, and the
// same list tells the volume of light where every glow comes from.
type Dice=ReturnType<typeof rng>
export interface Hue{top:number;rim:number;lit:number;ink:[number,number,number]}
export const teal:Hue={top:0x2f6f74,rim:0x8fd9c8,lit:0x8df5de,ink:[.30,1,.84]},rose:Hue={top:0x9c4a66,rim:0xf0a9b4,lit:0xffb3bd,ink:[1,.44,.56]},amber:Hue={top:0xa8683c,rim:0xf4c98a,lit:0xffcf86,ink:[1,.60,.24]}
interface Patch{at:V;size:number;hue:Hue;count:number;wide:number}
const patch=(deg:number,r:number,y:number|undefined,size:number,hue:Hue,count=6,wide=.9):Patch=>{const [x,n]=polar(deg,r);return {at:new V(x,y??ground(x,n),-n),size,hue,count,wide}}
export const patches:Patch[]=[
   patch(303,15.7,undefined,1,teal,8,1.2),patch(321,16.6,undefined,.8,teal,6),patch(285,16.6,undefined,.6,rose,5,.6),patch(52,15.9,undefined,1.25,teal,8,1.3),patch(80,16.7,undefined,.9,teal,7),
   patch(99,8.4,undefined,.6,teal,5,.7),patch(133,16.9,undefined,1.35,teal,9,1.4),patch(146,14.4,undefined,.7,rose,6),patch(115,16.8,undefined,.8,teal,6),patch(8,16.9,undefined,.9,rose,7),patch(24,12.6,undefined,.5,teal,5,.6),
   patch(338,7.6,undefined,.5,rose,5,.7),patch(57,5.4,undefined,.55,rose,5,.6),patch(142,5.2,undefined,.6,rose,6,.7),patch(102,5.1,undefined,.45,amber,4,.5),
   patch(30.5,19.4,37.1,.85,amber,6,.8),patch(-13,20.2,37.1,.8,amber,6,.7),patch(82.6,19.6,34.6,.8,teal,6,.8),patch(116,20.4,34.6,.8,amber,6,.7),patch(151.6,18.6,34.8,.7,teal,6,.7),patch(185.4,20,34.8,.8,amber,6,.7),patch(170,20.6,34.8,.55,teal,5,.7),
   patch(249.6,19.4,undefined,.7,teal,6,.6),patch(262,19.2,undefined,.8,teal,6,.6)
]
// Root bells: deg, reach and height of the bell. The cord finds the roof.
export const bells:[number,number,number,number,Hue][]=[
   [-4,8.4,37.6,1,amber],[20,10.4,39,.8,rose],[-20,9.6,36.8,.9,amber],[52,15.6,36.6,1.1,amber],[70,9.4,38.4,.8,rose],[76,15.8,37.4,.9,amber],[112,15.6,38.9,1,rose],[131,14.8,38.8,1,amber],[141,12.6,37.4,.9,rose],[161,12.4,37.8,1,amber],[176,13.8,38.6,.8,rose],
   [197,10.6,37.2,1,amber],[212,15.8,36.8,.9,rose],[243,10.8,37.8,1,amber],[262,12.6,36.2,.9,rose],[279,13.8,35.4,1.1,amber],[294,9.6,36.4,.9,rose],[305,15.4,35,1,amber],[325,9.4,36.6,.9,amber],[346,14.6,38.8,.8,rose],[61,16.2,33.2,.9,amber],[290,17.2,33.4,.9,amber]
]
// Shelves of fungus on the walls and on the taproot.
const shelvesAt=():[V,V,number,Hue][]=>{
   const r=rng(4471),list:[V,V,number,Hue][]=[]
   for(let i=0;i<44;i++){
      const d=i*137.5+r(-9,9),y=r(28.6,39.4),q=wall(d,y)-.02,at=spot(d,q,y)
      if(at.z>13&&Math.abs(at.x-vestibule.x)<3.6&&y>36||Math.abs(turn(den.deg,d))<9)continue
      list.push([at,new V(-at.x,0,-at.z).normalize(),r(.32,.95),i%4===0?amber:i%3===0?rose:teal])
   }
   for(let i=0;i<15;i++){
      const d=i*137.5+20,y=r(32,37.6),at=spot(d,taproot(y)*.97,y)
      if(y>35&&Math.abs(turn(84,d))<44)continue
      list.push([at,new V(at.x,0,at.z).normalize(),r(.26,.6),i%3?rose:amber])
   }
   return list
}
const brackets=shelvesAt()
export const growing:Glow[]=[
   ...patches.map((o):Glow=>({at:o.at.clone().setY(o.at.y+.55+o.size*.6),reach:4.6+2.6*o.size,power:(o.hue===teal?5.4:4.6)*o.size,ink:o.hue.ink})),
   ...bells.map(([d,q,y,s,h]):Glow=>({at:spot(d,q,y-.2),reach:5.2*s+1,power:4.6*s,ink:h.ink})),
   ...brackets.filter(o=>o[2]>.55).map(([at,way,s,h]):Glow=>({at:at.clone().addScaledVector(way,.6).setY(at.y-.2),reach:3.4+s,power:2.1*s,ink:h.ink}))
]

export function mushroom(b:Draft,at:V,size:number,lean:V,h:Hue,r:Dice){
   const tall=size*r(.95,1.75),wide=size*r(.42,.66),foot=at.clone().setY(at.y-.12),top=at.clone().addScaledVector(lean,tall).setY(at.y+tall),mid=foot.clone().lerp(top,.5).addScaledVector(lean,-tall*.22),id=r()
   sweep(b,[ring(foot,size*.13),ring(mid,size*.075),ring(top,size*.085)],new T.Color(0xcdb7ae),{sides:8,divisions:7,cavity:.7,bend:.32,offset:id})
   const rim=new T.Color(h.rim),crown=new T.Color(h.top),lit=new T.Color(h.lit),tilt=new T.Quaternion().setFromUnitVectors(up,new V(lean.x*.8,1,lean.z*.8).normalize()),wave=r(0,6)
   loft(b,[[-.02,.12,.12],[.05,.5,.5],[-.03,.86,.86],[-.05,1,1],[.07,1.02,1.02],[.27,.86,.86],[.44,.58,.58],[.54,.28,.28],[.57,0,0]].map(([y,w,d])=>[y*wide*1.25,w*wide,d*wide] as [number,number,number]),0xffffff,
      {segments:18,steps:2,origin:top,rotation:tilt,deform:(p,a)=>{const k=1+.05*Math.sin(3*a+wave)+.03*Math.sin(7*a);p.x*=k;p.z*=k},
       pigment:(c,a,y,t)=>{t<.36?c.copy(lit).multiplyScalar(.8+.2*Math.cos(a*18)):c.copy(rim).lerp(crown,smooth(.42,.74,t)).multiplyScalar(1+.1*Math.sin(5*a+y*30))},
       mask:(_a,_y,t)=>[t<.36?1:.92,t<.36?1:.30*smooth(.62,.4,t),id]})
}
export function bracket(b:Draft,at:V,way:V,size:number,h:Hue,r:Dice){
   const lit=new T.Color(h.lit),rim=new T.Color(h.rim),crown=new T.Color(h.top),id=r(),q=new T.Quaternion().setFromAxisAngle(up,Math.atan2(way.x,way.z))
   for(let i=0;i<3;i++){
      const s=size*[1,.66,.44][i],o=at.clone().add(new V([0,.5,-.42][i]*size,[0,.4,-.34][i]*size,0).applyQuaternion(q))
      loft(b,[[-.10,.06,.06],[-.05,.62,.62],[-.04,.94,.94],[.03,1,1],[.12,.8,.8],[.19,.3,.3],[.2,0,0]].map(([y,w,d])=>[y*s,w*s,d*s] as [number,number,number]),0xffffff,{segments:i?12:16,steps:i?1:2,origin:o,rotation:q,
         deform:(p,a)=>{p.z=p.z<0?p.z*.2:p.z*(1+.06*Math.sin(4*a+id*9))},
         pigment:(c,a,_y,t)=>{t<.4?c.copy(lit).multiplyScalar(.75+.25*Math.cos(a*14)):c.copy(rim).lerp(crown,smooth(.5,.72,t)+.18*Math.sin(t*26))},mask:(_a,_y,t)=>[.95,t<.4?.85:.22*smooth(.66,.46,t),id]})
   }
}
function bell(b:Draft,cord:Draft,at:V,size:number,h:Hue,r:Dice){
   const [x,n]=[at.x,-at.z],reach=Math.hypot(x,n),p=new V()
   let roof=42
   for(let f=.5;f<1;f+=.01){shellAt(bearing(x,n),f,p);if(Math.hypot(p.x,p.z)<reach){roof=p.y+.3;break}}
   const line=Array.from({length:9},(_,i)=>{const f=i/8;return new V(x+.12*Math.sin(f*7+x)*(1-f),mix(roof,at.y+.16*size,f),at.z+.12*Math.cos(f*5+n)*(1-f))})
   piping(cord,line,.021,0x7a5a48,5,2)
   for(let i=1;i<7;i++)if(r()<.75){const q=line[i],a=r(0,TAU),d=new V(Math.cos(a),-.7,Math.sin(a)).multiplyScalar(r(.1,.2));blade(cord,q,q.clone().add(d),new V(0,.04,0),new V(-d.z,0,d.x).multiplyScalar(.36),new T.Color(0x4a5a3a),new T.Color(0x93a665),{rows:3,cols:1})}
   // Five petals folded into a bell round a drop of light.
   const lit=new T.Color(h.lit),rim=new T.Color(h.rim),id=r()
   loft(b,[[.16,.02,.02],[.12,.09,.09],[.02,.16,.16],[-.12,.2,.2],[-.26,.235,.235],[-.36,.3,.3],[-.38,.31,.31]].map(([y,w,d])=>[y*size,w*size,d*size] as [number,number,number]),0xffffff,{segments:25,steps:3,origin:at,reverse:true,
      deform:(q,a,y)=>{const k=Math.cos(5*a)*.5+.5,low=smooth(-.05*size,-.38*size,y);q.y-=low*k*.1*size;const w=1+.1*low*k;q.x*=w;q.z*=w},
      pigment:(c,a,y)=>c.copy(lit).lerp(rim,smooth(-.3*size,.1*size,y)*.8).multiplyScalar(.92-.2*Math.cos(5*a)-.25*smooth(-.1*size,.16*size,y)),mask:(_a,y)=>[1,mix(.52,.12,smooth(-.36*size,.1*size,y)),id]})
   loft(b,[[-.3,0,0],[-.26,.05,.05],[-.18,.075,.075],[-.1,.05,.05],[-.06,0,0]].map(([y,w,d])=>[y*size,w*size,d*size] as [number,number,number]),0xfff2d2,{segments:9,steps:2,origin:at,mask:()=>[1,2.2,id]})
}
// Is there room for a plant? Roads, waters and landings stay clear.
const roads=[...limbs.map(o=>({road:o.road,half:o.half})),{road:crawl,half:1.1}]
function room(x:number,n:number,y:number,r=.35){
   if(depth(x,n)>-.25&&y<28.6&&Math.hypot(x-polar(den.deg,den.r)[0],n-polar(den.deg,den.r)[1])>1.7)return false
   if(y<29&&Math.hypot(x,n)<3.4)return false
   return roads.every(o=>{const s=o.road.near(x,n);return s.distance>o.half+r||Math.abs(s.y-y)>1.2})
}
// Three kinds of tuft and two of fern.
export function sprigs(r:Dice){
   const kinds:T.BufferGeometry[]=[]
   for(let k=0;k<3;k++){const b=new Draft();for(let i=0;i<3;i++)tuft(b,new V(r(-.14,.14),-.04,r(-.14,.14)),r,r(.13,.26)+.05*k,6,r(.1,.5),false);kinds.push(b.geometry())}
   for(let k=0;k<2;k++){
      // Ferns that arch over from the middle, each with a row of leaflets.
      const b=new Draft(),dark=new T.Color(0x27443a),light=new T.Color(k?0x86ab72:0x6f9f86),big=k?.72:1.05
      for(let i=0;i<9;i++){
         const a=i*TAU/9+r(-.25,.25),d=new V(Math.sin(a),0,Math.cos(a)),long=big*r(.75,1.15),side=new V(d.z,0,-d.x),spine=(f:number)=>d.clone().multiplyScalar(long*(.08+.86*f)).setY(long*(1.25*f-1.05*f*f))
         for(let j=1;j<11;j++){
            const f=j/11,p=spine(f),l=long*.24*Math.sin(Math.PI*f**.7)
            for(const s of [-1,1]){const tip=p.clone().addScaledVector(side,s*l).addScaledVector(d,l*.45);tip.y-=l*.22;blade(b,p,tip,new V(0,l*.1,0),new V(d.x,0,d.z).multiplyScalar(l*.2),dark,light,{rows:2,cols:1,wind:long*f*.12,taper:.6})}
         }
      }
      kinds.push(b.geometry())
   }
   return kinds
}
export function sow(u:Fields,root:T.Group,kinds:readonly T.BufferGeometry[],cells:readonly T.Matrix4[][],name='Undergrowth '){
   const grass=lawnBlades(u),fern=celPaint(u,shy+'rim=.2;wrap=.2;',{},'P.xz+=A.y*vec2(sin(t*1.1+P.x*1.3),cos(t*.9+P.z*1.1))*.5;')
   cells.forEach((list,i)=>{
      if(!list.length)return
      const m=new T.InstancedMesh(kinds[i],i>2?fern:grass,list.length)
      list.forEach((v,j)=>m.setMatrixAt(j,v))
      m.name=name+i;m.userData.noShade=m.userData.noClip=true;m.userData.viewDistance=i>2?40:26
      root.add(m)
   })
}
function planting(u:Fields,root:T.Group){
   const r=rng(9127),kinds=sprigs(r),cells:T.Matrix4[][]=kinds.map(()=>[]),o=new T.Object3D()
   const plant=(x:number,n:number,y:number,scale:number,kind:number)=>{
      o.position.set(x,y-.01,-n);o.rotation.set(r(-.1,.1),r(0,TAU),r(-.1,.1));o.scale.set(scale,scale*r(.8,1.25),scale);o.updateMatrix();cells[kind].push(o.matrix.clone())
   }
   for(let i=0;i<2300;i++){
      const d=r(0,360),q=Math.sqrt(r(.05,1))*17.8,[x,n]=polar(d,q),y=ground(x,n),bed=noise(x*.42+5,n*.42),near=smooth(3,1,Math.abs(q-wall(d,28)+1))+.7*Math.max(...strands.map(s=>smooth(2.4,1,Math.hypot(x-polar(s,7)[0],n-polar(s,7)[1]))))
      if(q>wall(d,28)-.3||r()>smooth(.42,.72,bed)+near*.6||!room(x,n,y))continue
      plant(x,n,y,r(.75,1.3),r()<.07+.13*near?3+Math.floor(r(0,1.99)):Math.floor(r(0,2.99)))
   }
   for(const l of ledges){
      for(const [x,n] of brink(l))if(r()<.8&&Math.hypot(x,n)<wall(bearing(x,n),l.y)&&room(x,n,l.y,.2)){const k=Math.hypot(x,n),s=(k+r(.05,.5))/k;plant(x*s,n*s,l.y-.08,r(.75,1.15),Math.floor(r(0,2.99)))}
      for(let i=0;i<150;i++){
         const d=r(l.a0+1,l.a1-1),q=wall(d,l.y)-r(.1,2.2)**1.4,[x,n]=polar(d,q)
         if(within(l,x,n)<.3||!room(x,n,l.y)||n<-17&&Math.abs(x-vestibule.x)<2.9)continue
         plant(x,n,ledge(l,x,n),r(.8,1.3),r()<.16?3+Math.floor(r(0,1.99)):Math.floor(r(0,2.99)))
      }
   }
   sow(u,root,kinds,cells)
}
// Pads and lotus on the pool. They are small, and nobody would try them.
function lilies(b:Draft,bloom:Draft,r:Dice){
   for(let i=0;i<46;i++){
      const d=r(172,282),q=r(6,16.4),[x,n]=polar(d,q),s=crawl.near(x,n)
      if(depth(x,n)<.7||s.distance<1.7||Math.hypot(x-sx,n-sn)<stump.w+1.4||Math.hypot(x-polar(fall.deg,fall.r)[0],n-polar(fall.deg,fall.r)[1])<2.4)continue
      const at=new V(x,level+.045,-n),size=r(.2,.44)
      pad(b,at,size,r(0,TAU),r()<.3?0x7d9a74:0x4f8a78)
      if(r()<.42)for(const [rise,k,w] of [[.35,1,8],[.9,.8,7],[1.9,.55,5]])flower(bloom,at.clone().setY(at.y+.03),new V(r(-.06,.06),1,r(-.06,.06)).normalize(),size*.62*k,w,0xffe7c4,0xf49ab0,rise,r(0,6))
   }
}
const drifting=/*glsl*/`
   attribute vec3 mask;uniform float t;uniform vec4 wellFoot[3],wellWay[3];varying vec3 P,ink;varying float shade;
   void main(){
      int k=int(uv.y+.5);vec4 foot=k==0?wellFoot[0]:k==1?wellFoot[1]:wellFoot[2],way=k==0?wellWay[0]:k==1?wellWay[1]:wellWay[2];
      float life=fract(uv.x*7.31+t*(.022+.02*mask.z)),a=mask.x+t*(.3+.5*mask.z)+life*9.;
      vec3 at=foot.xyz+way.xyz*(1.-life)*14.6;
      at.xz+=vec2(cos(a),sin(a))*mask.y*foot.w*(1.15-.2*life);
      at.y=max(at.y,foot.y-.1);
      float s=a*2.3+uv.x*20.,c1=cos(s),s1=sin(s),c2=cos(a),s2=sin(a);
      vec3 q=position;q=vec3(q.x*c1-q.y*s1,q.x*s1+q.y*c1,q.z);q=vec3(q.x*c2-q.z*s2,q.y,q.x*s2+q.z*c2);
      P=at+q*smoothstep(0.,.06,life)*smoothstep(1.,.95,life)*smoothstep(.7,2.6,distance(at,cameraPosition));ink=color;shade=.55+.45*abs(c1);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`
export function floating(u:Fields){
   const root=new T.Group(),r=rng(55),b=new Draft(),motes=new Draft(),tints=[0xffd3d6,0xf7a9b6,0xffeae2].map(c=>new T.Color(c))
   for(let i=0;i<150;i++){
      const s=r(.045,.085),seed=r(),k=b.count,c=tints[i%3],m:[number,number,number]=[r(0,TAU),Math.sqrt(r(.02,1)),r()]
      for(const [x,y] of [[0,-1],[.62,-.1],[0,1],[-.62,-.1]])b.point(new V(x*s,y*s,.2*s*Math.abs(x)),c,seed,i%3,...m)
      b.quad(k,k+1,k+2,k+3)
   }
   const petals=b.mesh(new T.ShaderMaterial({uniforms:u,vertexColors:true,side:T.DoubleSide,vertexShader:drifting,fragmentShader:globals+'varying vec3 P,ink;varying float shade;void main(){gl_FragColor=vec4(air(ink*shade*(lightColour()*.62+vec3(.12,.08,.12)+vec3(.5,.3,.26)*woken),P),1.);}'}),'Petals in the wells')
   for(let i=0;i<130;i++){
      const d=r(0,360),q=Math.sqrt(r(.04,1))*16,y=r(27.8,38),k=motes.count,c=new T.Color(i%5===0?0xffc98a:i%3===0?0xffa9b8:0x9af0dc),at=spot(d,q,y),m:[number,number,number]=[r(.018,.042),r(0,TAU),r(.4,1.2)]
      for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])motes.point(at,c,x,z,...m)
      motes.quad(k,k+1,k+2,k+3)
   }
   const flies=motes.mesh(new T.ShaderMaterial({uniforms:u,vertexColors:true,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,vertexShader:`
      attribute vec3 mask;uniform float t;varying vec2 q;varying vec3 ink;varying float lit;
      void main(){q=uv;ink=color;float a=mask.y+t*.21*mask.z;vec3 p=position+vec3(sin(a)*1.3+.3*sin(a*3.1),.6*sin(a*1.7),cos(a*.83)*1.3);
         vec4 e=viewMatrix*vec4(p,1.);e.xy+=uv*mask.x*2.6;lit=(.35+.65*pow(.5+.5*sin(t*mask.z*1.9+mask.y*7.),2.))*smoothstep(.5,2.5,-e.z);gl_Position=projectionMatrix*e;}`,
      fragmentShader:'varying vec2 q;varying vec3 ink;varying float lit;void main(){float r=length(q);gl_FragColor=vec4(ink*lit*(1.4*smoothstep(.34,.2,r)+.34*pow(max(0.,1.-r),3.)),1.);}'}),'Spores')
   flies.renderOrder=33
   for(const m of [petals,flies]){m.frustumCulled=false;m.userData.noShade=m.userData.noClip=true;root.add(m)}
   return root
}
export function undergrowth(u:Fields){
   const root=new T.Group(),r=rng(1207),glow=new Draft(),cord=new Draft(),pads=new Draft(),lotus=new Draft()
   root.name='Undergrowth'
   for(const o of patches)for(let i=0;i<o.count;i++){
      const a=i*2.39996+o.at.x,d=i?o.wide*Math.sqrt(i/o.count):0,x=o.at.x+Math.cos(a)*d,z=o.at.z+Math.sin(a)*d,size=o.size*mix(1,.34,i/o.count)*r(.8,1.15)
      const flat=o.at.y>33?ledgeOf.get(o.at.y>36?'balcony':o.at.y<34.7?'dew':'far')!:undefined,y=flat?flat.y:ground(x,-z)
      if(flat&&within(flat,x,-z)<.15)continue
      // They are as hard as they look, so none of them stands in anybody's way.
      if(roads.some(q=>{const s=q.road.near(x,-z);return s.distance<q.half+size*.62&&Math.abs(s.y-y)<1.6}))continue
      mushroom(glow,new V(x,y,z),size,new V(Math.cos(a)*r(.05,.3),0,Math.sin(a)*r(.05,.3)),o.hue,r)
   }
   for(const [at,way,s,h] of brackets)bracket(glow,at,way,s,h,r)
   for(const [d,q,y,s,h] of bells)bell(glow,cord,spot(d,q,y),s*.78,h,r)
   lilies(pads,lotus,r)
   root.add(glow.mesh(celPaint(u,aside+'add=C*A.y*(.92+.2*sin(t*.8+A.z*6.3))*(1.2-.25*woken);rim=.2;spice=.2;'),'Glowing caps'),cord.mesh(celPaint(u,shy+'rim=.14;'),'Cords'),pads.mesh(celPaint(u,'rim=.16;'),'Lily pads'),lotus.mesh(celPaint(u,'rim=.22;wrap=.3;add=base*.22;'),'Lotus'))
   planting(u,root)
   for(const m of root.children)m.userData.noClip=m.userData.noShade=true
   root.add(floating(u))
   return root
}
