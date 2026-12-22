import * as T from 'three'
import {V,TAU,clamp,damp,mix,noise,rng,smooth,up,wrap} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Court} from '../game/court'
import {crownTop,type Cherry} from '../game/pitt'
import {ball as floor} from '../stage/court'
import {blossom} from '../render/props'

// King Pitt: two cherries on one stem, in two capes of the same cloth, and
// between them one crown. The rules say where each of them is, how high he
// hops and how far he is pressed down. Everything else is acting.
const R=.5,stand=.74
const skin=0xc22d42,deep=0x7c1531,pale=0xee6a67,velvet=0xb0243a,wine=0x651329,ermine=0xdccfc8,limb=0x701a2d,gilt=0xe0a63e
// How wide a cherry is, from its foot to the dimple that its stem grows from.
const outline=[[-1,0],[-.965,.27],[-.80,.63],[-.45,.915],[.03,1.02],[.46,.915],[.76,.66],[.925,.365],[.915,.17],[.83,.05],[.81,0]] as const
const wide=(h:number)=>{let i=1;while(i<6&&outline[i][0]<h)i++;const [a,b]=[outline[i-1],outline[i]];return mix(a[1],b[1],smooth(a[0],b[0],h)*.35+.65*clamp((h-a[0])/(b[0]-a[0])))}

const face=/*glsl*/`
   float h_=A.x*1.95-1.,az=atan(A.y,A.z);
   vec3 g=brush(vec2(az*.42,h_*.33)+seed_);
   base*=.93+.17*g.r;
   // Two soft dabs where the morning touches him, and pale freckles.
   vec2 q0=(vec2(az+.62,h_-.52)*mat2(.86,.5,-.5,.86))/vec2(.30,.13),q1=vec2(az-.78,h_-.56)/vec2(.12,.075);
   base=mix(base,dye(vec3(.965,.545,.50)),.50*smoothstep(1.05,.55,length(q0)+.35*(g.g))+.42*smoothstep(1.05,.55,length(q1)+.3*g.g));
   vec2 k_=vec2(az*3.4,h_*4.2);vec2 c_=floor(k_);vec2 w_=fract(k_)-.5-.55*(vec2(rand(c_),rand(c_+7.))-.5);
   base=mix(base,dye(vec3(.93,.50,.46)),.34*(1.-smoothstep(.030,.062,length(w_)))*step(.42,rand(c_+3.)));
   vec2 f=vec2(az*sqrt(max(.05,1.-h_*h_*.55)),h_);
   if(A.z>.05){
      vec3 ink=dye(vec3(.185,.045,.10)),milk=dye(vec3(1.,.955,.90));
      float sx=f.x<0.?-1.:1.,ax=abs(f.x),px=fwidth(f.y)*.9+.004;
      vec2 gaze=look*vec2(.050,.036);
      vec2 e=vec2(f.x-sx*.345-gaze.x,f.y-.085-gaze.y)/vec2(.150,.222);
      float open_=1.-.94*mood.z,mad=mood.x;
      float cover=0.;vec3 tint=ink;
      // Cheeks, and warmer when he is glad.
      float cheek=length(vec2(ax-.655,f.y+.165)/vec2(.135,.085));
      base=mix(base,dye(vec3(.985,.53,.50)),(.34+.36*mien.x)*smoothstep(1.1,.45,cheek));
      if(mood.y>.5){
         // Everything goes round.
         float l=length(e*vec2(.92,1.05)),turn=atan(e.y,e.x)*sx,s=abs(fract(l*1.75-turn/6.2831853-t*.55*sx)-.5);
         float disc=1.-smoothstep(1.16,1.16+px*7.,l);
         tint=mix(ink,milk,smoothstep(.20,.20+px*4.5,s));cover=disc;
         float ringed=1.-smoothstep(.07,.07+px*7.,abs(l-1.16));tint=mix(tint,ink,ringed);cover=max(cover,ringed);
      }else if(mien.y>.5){
         float v=abs(abs(e.y)-(e.x*sx+.62)*.52)*.88,w=(1.-smoothstep(.15,.15+px*5.,v))*step(abs(e.x),.86);
         cover=w;
      }else if(mien.x>.5){
         float v=abs(e.y-(.42-e.x*e.x*.72))/sqrt(1.+2.1*e.x*e.x);
         cover=(1.-smoothstep(.15,.15+px*5.,v))*(1.-smoothstep(.98,1.06,abs(e.x)));
      }else{
         vec2 o=vec2(e.x,e.y/open_);
         float l=length(o),body=1.-smoothstep(1.,1.+px*6./open_,l);
         vec3 iris=mix(ink,dye(vec3(.50,.17,.15)),smoothstep(-.10,-.95,e.y)*.85);
         float shine=1.-smoothstep(.84,1.02,length((e-vec2(-.28,.36))/vec2(.40,.33))),small=1.-smoothstep(.8,1.05,length((e-vec2(.36,-.44))/vec2(.20,.17)));
         iris=mix(iris,milk,max(shine,small*.72)*smoothstep(.5,.8,open_));
         // A lid that follows his brow when he is cross.
         float lid=e.y-(.62-.36*max(0.,mad)+(e.x*sx+.5)*.50*max(0.,mad));
         float shut_=smoothstep(-px*5.,px*5.,lid)*step(.05,mad);
         // A pale edge lifts the eye off his skin.
         base=mix(base,base*1.32+vec3(.03),(1.-smoothstep(1.02,1.20,l))*(1.-shut_)*.8);
         tint=iris;cover=body*(1.-shut_);
         float lash=(1.-smoothstep(.09,.09+px*5.,abs(lid)))*body*step(.05,mad);
         tint=mix(tint,ink,lash);cover=max(cover,lash);
      }
      // Brows.
      float bx=(ax-.335)/.205,by=.375+.030*mien.x+.060*max(0.,-mad)+bx*(.075*mad)-.045*bx*bx-.045*max(0.,mad)+gaze.y*.5;
      float brow=(1.-smoothstep(.026,.026+px,abs(f.y-by)*(1.+.5*abs(bx))))*(1.-smoothstep(.92,1.05,abs(bx)))*(1.-.75*mood.y);
      tint=mix(tint,ink,brow);cover=max(cover,brow);
      // Mouth: a line that bends with his mood, or open.
      float my=-.315,mx=f.x/.165,bend=mix(-.030,.062,smoothstep(.6,-.8,mad)+.0),line_=(1.-smoothstep(.022,.022+px,abs(f.y-my-bend*(mx*mx-.45))))*(1.-smoothstep(.95,1.06,abs(mx)));
      line_*=1.-smoothstep(.12,.3,mood.w);
      vec2 mo=(f-vec2(0.,my-.005))/vec2(.075+.030*mood.w,.02+.095*mood.w);
      float hole=(1.-smoothstep(1.,1.+px*9.,length(mo)))*smoothstep(.12,.3,mood.w);
      vec3 inside=mix(dye(vec3(.30,.05,.10)),dye(vec3(.92,.42,.42)),smoothstep(-.25,-.45,mo.y));
      tint=mix(tint,ink,line_);cover=max(cover,line_);
      tint=mix(tint,inside,hole);cover=max(cover,hole);
      base=mix(base,tint,cover);
      diffuseOnly=.55*cover*step(.5,day);
   }
   // As long as he has forgotten who he is there is something grey about him.
   base=mix(base,vec3(luma(base))*vec3(1.16,.96,1.16)+vec3(.012,.006,.016),wan);
   ao=mix(.62,1.,smoothstep(.02,.34,A.x))*mix(.72,1.,smoothstep(.0,.14,1.-A.x)+step(A.x,.8));
   rim=.27;wrap=.12;spice=.24;add=C*vec3(.050,.012,.010)*day*(1.-wan);`
interface Mood{mood:{value:T.Vector4};mien:{value:T.Vector2};look:{value:T.Vector2};wan:{value:number};seed_:{value:number}}
function fruit(u:Fields,seed:number,wan:{value:number}){
   const b=new Draft(),mood:Mood={mood:{value:new T.Vector4()},mien:{value:new T.Vector2()},look:{value:new T.Vector2()},wan,seed_:{value:seed}},a0=new T.Color(deep),a1=new T.Color(seed?skin:0xcb3743),a2=new T.Color(pale)
   loft(b,outline.map(([y,r])=>[y,r,r*.985]),0xffffff,{segments:52,steps:4,
      deform:(p,a)=>{const e=1-.030*Math.exp(-((Math.abs(a)-Math.PI)**2)*16);p.x*=e*R;p.z*=e*R;p.y*=R},
      pigment:(c,a,y)=>{c.copy(a0).lerp(a1,smooth(-.92,-.05,y)).lerp(a2,.30*smooth(.10,.75,y)*(.65+.35*Math.cos(a+.6)));if(y>.76)c.multiplyScalar(mix(1,.72,smooth(.36,.12,wide(y))))},
      mask:(a,y)=>[clamp((y+1)/1.95),Math.sin(a),Math.cos(a)]})
   const m=celPaint(u,face,mood as unknown as Fields)
   m.fragmentShader='uniform vec4 mood;uniform vec2 mien,look;uniform float wan,seed_;\n'+m.fragmentShader
   return {mesh:b.mesh(m,'Cherry flesh'),mood}
}
// Red velvet with a collar and a hem of white fur, open in front. It hangs
// from the collar and is always a little late.
function cape(u:Fields,wan:{value:number}){
   const b=new Draft(),sway={value:new V()},puff={value:0},c=new T.Color(),cols=44,rows=14,most=2.18,s=R
   const high=(q:number)=>mix(-.55,.16,smooth(.25,Math.PI,q)),neck=(q:number)=>wide(high(q))+.055
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const w=(i/cols*2-1)*most,q=Math.PI-Math.abs(w),a=Math.PI+w,v=j/rows,side=Math.abs(w)/most
      const y0=high(q),y1=mix(-1.425,-1.06,smooth(.35,1,side)),y=mix(y0,y1,v**.92),r1=mix(1.72,1.16,smooth(.2,1,side)),fold=Math.sin(w*7.4+Math.sin(w*3)*.8)
      const r=Math.max(wide(clamp(y,-.98,.7))+.060,mix(neck(q),r1,v**1.18))+.075*fold*v*(1-.4*side)
      c.setHex(velvet).lerp(new T.Color(wine),.55*smooth(.35,-1,fold)*smooth(.05,.6,v)).multiplyScalar(mix(1.10,.94,v)*mix(.94,1.06,noise(w*3,v*4)))
      b.point(new V(Math.sin(a)*r*s,y*s,Math.cos(a)*r*s),c,w,v,mix(.82,1,v)*mix(.85,1,.5+.5*fold),v,0)
   }
   b.join(0,cols,rows)
   const cloth=celPaint(u,/*glsl*/`
      float v=patchUV.y;vec3 g=brush(patchUV*vec2(.31,.52));
      float band=smoothstep(.858,.872,v+.012*sin(patchUV.x*19.)),px=fwidth(v)+.002;
      if(gl_FrontFacing){
         base*=.90+.24*g.r;
         base=mix(base,dye(vec3(.86,.62,.29))*(1.+.3*g.g),(1.-smoothstep(.008,.010+px,abs(v-.835+.012*sin(patchUV.x*19.))))*.95);
         vec2 k=vec2(patchUV.x*5.2,(v-.935)*7.2);k.x+=.5*step(0.,k.y);float spot=length(vec2((fract(k.x)-.5)*.62,(k.y-.16*sign(k.y))*1.)*vec2(1.,.62));
         vec3 fur=dye(vec3(.875,.825,.80))*(.90+.18*g.g);fur=mix(fur,dye(vec3(.30,.20,.27)),1.-smoothstep(.075,.11,spot));
         base=mix(base,fur,band);
      }else base=mix(dye(vec3(.43,.10,.17))*(.86+.3*g.r),dye(vec3(.78,.70,.69)),band*.8);
      base=mix(base,vec3(luma(base))*vec3(1.12,.97,1.13)+vec3(.012,.008,.016),wan);
      wrap=.16;rim=.24;spice=.2;`,{sway,puff,wan},/*glsl*/`
      float v_=A.y*A.y;
      P+=sway*v_+vec3(sin(t*3.1+uv.x*2.6+P.y*3.),.35*sin(t*2.3+uv.x*4.),cos(t*2.7+uv.x*2.1))*v_*(.018+.05*puff);
      P.y+=puff*v_*.34;P.xz+=(P.xz-(modelMatrix*vec4(0.,0.,0.,1.)).xz)*puff*v_*.30;
      P.y=max(P.y,${(floor.y+.015).toFixed(3)});`)
   cloth.vertexShader='uniform vec3 sway;uniform float puff;\n'+cloth.vertexShader;cloth.fragmentShader='uniform float wan;\n'+cloth.fragmentShader
   const mantle=b.mesh(cloth,'King’s cape')
   // The collar goes all the way round, below his chin, and is tied in front.
   const fur=new Draft(),r=rng(77),n=52,k=fur.count,m=9
   for(let i=0;i<=n;i++){
      const a=i/n*TAU,q=Math.abs(wrap(a)),h=high(q),c0=new V(Math.sin(a)*neck(q)*s,h*s,Math.cos(a)*neck(q)*s),o=new V(Math.sin(a),.35,Math.cos(a)).normalize(),t0=new V(Math.cos(a),0,-Math.sin(a)),e=new V().crossVectors(t0,o),lump=1+.10*Math.sin(i*2.9)+.07*Math.sin(i*5.3)
      for(let j=0;j<=m;j++){const g=j/m*TAU,w=(.076+.018*smooth(1.2,0,q))*lump*(1+.10*Math.sin(g*3+i*1.7)),dot=(i*3+j)%11===0&&i%2===0;c.setHex(dot?0x43303c:ermine).multiplyScalar(mix(.90,1.06,noise(i*.9,j*.9)));fur.point(c0.clone().addScaledVector(o,Math.cos(g)*w*.8).addScaledVector(e,Math.sin(g)*w),c,i/n,j/m,1,0,0)}
   }
   fur.join(k,m,n)
   const p=new V(0,high(0)*s-.015,(neck(0)+.13)*s)
   oval(fur,p,.062,.062,.034,gilt,{segments:16,steps:8});oval(fur,p.clone().add(new V(0,0,.026)),.030,.030,.020,0xc8304a,{segments:12,steps:6})
   for(const w of [-1,1]){petal(fur,p,p.clone().add(new V(w*.17,.045,-.035)),new V(-w*.012,.050,0),0xf0bd52,new V(0,0,.030));petal(fur,p,p.clone().add(new V(w*.095,-.125,-.02)),new V(w*.030,.018,0),0xd99a35,new V(0,0,.014))}
   for(let i=0;i<8;i++)oval(fur,p.clone().add(new V(Math.sin(i*TAU/8)*.055,Math.cos(i*TAU/8)*.055,.012)),.010+r(0,.002),.010,.010,0xfff0c0,{segments:6,steps:3})
   const collar=celPaint(u,'vec3 g=brush(P.xy*1.4+P.z);base*=.93+.13*g.r;base=mix(base,vec3(luma(base))*vec3(1.08,.98,1.1),wan*.8);wrap=.26;rim=.20;',{wan})
   collar.fragmentShader='uniform float wan;\n'+collar.fragmentShader
   return {mantle,collar:fur.mesh(collar,'Collar of ermine'),sway,puff}
}
export function kingsCrown(u:Fields){
   const b=new Draft(),r=.225
   loft(b,[[-.105,r*.93,r*.93],[-.10,r*1.04,r*1.04],[-.075,r*1.06,r*1.06],[-.055,r*1.0,r*1.0],[-.02,r*1.0,r*1.0],[.0,r*1.05,r*1.05]],gilt,{segments:30,steps:1})
   loft(b,[[-.10,r*.90,r*.90],[0,r*.95,r*.95]],0xb07a2a,{segments:30,steps:1,reverse:true})
   // Velvet inside it, and seven points round the brim.
   loft(b,[[-.04,r*.94,r*.94],[.03,r*.88,r*.88],[.085,r*.62,r*.62],[.105,r*.25,r*.25],[.10,0,0]],0xb8263c,{segments:24,steps:2})
   const n=7
   for(let i=0;i<n;i++){
      const a=i*TAU/n,d=new V(Math.sin(a),0,Math.cos(a)),s=new V(d.z,0,-d.x),tall=i%7===0?.215:.175,k=b.count,c=new T.Color(gilt),q=(w:number,y:number,o=0)=>d.clone().multiplyScalar(r*1.03+y*.22+o).addScaledVector(s,w).setY(y)
      for(const o of [.006,-.010])for(const [w,y] of [[-.092,-.012],[.092,-.012],[.046,tall*.5],[-.046,tall*.5],[0,tall]] as const)b.point(q(w,y,o),c.setHex(gilt).multiplyScalar(o<0?.72:.94+y),w,y,1,0,0)
      b.quad(k,k+1,k+2,k+3);b.triangle(k+3,k+2,k+4);b.quad(k+6,k+5,k+8,k+7);b.triangle(k+7,k+8,k+9)
      oval(b,q(0,tall+.018),.026,.028,.026,i%7===0?0xd23a50:0xffe3a0,{segments:10,steps:6})
      const e=a+TAU/n/2;oval(b,new V(Math.sin(e)*r*1.055,-.045,Math.cos(e)*r*1.055),.022,.022,.022,i%2?0x78c6b4:0xd23a50,{segments:8,steps:5})
   }
   const m=b.mesh(celPaint(u,'rim=.26;wrap=.12;spice=.3;add=C*(.07+.10*(1.-day));'),'Crown of the king')
   return m
}
function boots(){
   const b=new Draft()
   loft(b,[[0,.030,.045,0,.03],[.010,.078,.110,0,.030],[.045,.084,.116,0,.028],[.085,.066,.082,0,.012],[.115,.050,.052],[.150,.056,.056],[.170,.050,.050],[.165,0,0]],0x4a1424,{segments:18,steps:2})
   piping(b,Array.from({length:17},(_,i)=>new V(Math.sin(i*TAU/16)*.055,.152,Math.cos(i*TAU/16)*.055)),.014,ermine,6,1)
   oval(b,new V(0,.085,.098),.018,.018,.012,gilt,{segments:8,steps:4})
   return b
}
function mitts(){
   const b=new Draft()
   oval(b,new V(0,0,0),.066,.074,.058,0x8b2238,{segments:14,steps:8})
   oval(b,new V(.050,.022,.018),.026,.040,.026,0x8b2238,{segments:9,steps:5})
   loft(b,[[-.085,.048,.048],[-.060,.060,.060],[-.040,.050,.050]],ermine,{segments:12,steps:1})
   return b
}
// Limbs and stems bend all the time, so they are drawn anew for every
// picture. That also gives them a real shadow.
const along=9,round=7,a0=new V(),a1=new V(),a2=new V(),t0=new V(),n0=new V(),b0=new V()
class Tubes{
   readonly mesh:T.Mesh
   private pos:T.BufferAttribute
   private nor:T.BufferAttribute
   constructor(paint:T.Material,tints:[number,number][]){
      const b=new Draft(),c=new T.Color()
      for(const [i,[x,y]] of tints.entries()){
         const k=b.count
         for(let j=0;j<=along;j++)for(let q=0;q<=round;q++)b.point(new V(),c.setHex(x).lerp(new T.Color(y),j/along),q/round,j/along,1,i,0,up)
         b.join(k,round,along,true)
      }
      this.mesh=b.mesh(paint,'Limbs and stems');this.mesh.frustumCulled=false
      this.pos=this.mesh.geometry.getAttribute('position') as T.BufferAttribute;this.nor=this.mesh.geometry.getAttribute('normal') as T.BufferAttribute
      this.pos.setUsage(T.DynamicDrawUsage);this.nor.setUsage(T.DynamicDrawUsage)
   }
   set(i:number,p0:V,p1:V,p2:V,p3:V,r0:number,r1:number){
      let k=i*(along+1)*(round+1)
      n0.set(.31,.2,.93)
      for(let j=0;j<=along;j++){
         const f=j/along,g=1-f
         a0.set(0,0,0).addScaledVector(p0,g*g*g).addScaledVector(p1,3*g*g*f).addScaledVector(p2,3*g*f*f).addScaledVector(p3,f*f*f)
         t0.set(0,0,0).addScaledVector(a1.subVectors(p1,p0),g*g).addScaledVector(a1.subVectors(p2,p1),2*g*f).addScaledVector(a1.subVectors(p3,p2),f*f)
         if(t0.lengthSq()<1e-9)t0.copy(up);t0.normalize()
         n0.addScaledVector(t0,-n0.dot(t0));if(n0.lengthSq()<1e-6)n0.crossVectors(t0,up);n0.normalize()
         b0.crossVectors(t0,n0)
         const r=mix(r0,r1,f)
         for(let q=0;q<=round;q++){
            const a=q/round*TAU
            a2.copy(n0).multiplyScalar(Math.cos(a)).addScaledVector(b0,Math.sin(a))
            this.nor.setXYZ(k,a2.x,a2.y,a2.z);this.pos.setXYZ(k++,a0.x+a2.x*r,a0.y+a2.y*r,a0.z+a2.z*r)
         }
      }
   }
   done(){this.pos.needsUpdate=this.nor.needsUpdate=true}
}
// What he looks like at the moment: how far he leans, where his hands are.
interface Bearing{pitch:number;roll:number;hands:[V,V];walk:number;last:V;drag:V;puff:number;mad:number;open:number;shut:number}
const inks:[number,number][]=[]
for(let k=0;k<2;k++)for(let i=0;i<4;i++)inks.push([limb,0x8b2238])
inks.push([0x8aa045,0x6b6a35],[0x8aa045,0x6b6a35])
const q0=new T.Quaternion(),q1=new T.Quaternion(),e0=new T.Euler(0,0,0,'YXZ'),v0=new V(),v1=new V(),v2=new V(),v3=new V()
export class Majesty{
   readonly root=new T.Group()
   readonly crown:T.Mesh
   private bodies:{node:T.Group;mood:Mood;cape:ReturnType<typeof cape>}[]
   private tubes:Tubes
   private shoes:T.InstancedMesh
   private hands:T.InstancedMesh
   private sprig=new T.Group()
   private flowers:T.Mesh
   private stars:T.InstancedMesh
   private wan={value:.5}
   private bear:Bearing[]
   private knot=new V()
   private tops=[new V(),new V()]
   private pull=new V()
   private held=1
   private twist=0
   private pose=new T.Object3D()
   private was=-1
   constructor(u:Fields,readonly court:Court){
      this.root.name='King Pitt'
      this.bodies=[0,1].map(k=>{
         const node=new T.Group(),f=fruit(u,k,this.wan),c=cape(u,this.wan)
         node.add(f.mesh,c.mantle,c.collar);node.name=k?'The one with the crown':'The one without'
         this.root.add(node)
         return {node,mood:f.mood,cape:c}
      })
      this.bear=[0,1].map(k=>({pitch:0,roll:0,hands:[new V(-.5,-.3,.2),new V(.5,-.3,.2)],walk:0,last:court.king.heads[k].p.clone(),drag:new V(),puff:0,mad:0,open:0,shut:0}))
      const skinned=celPaint(u,'vec3 g=brush(patchUV*vec2(.4,1.1)+A.y);base*=.90+.22*g.r;base=mix(base,vec3(luma(base))*vec3(1.1,.98,1.1),wan*.7);rim=.22;wrap=.12;',{wan:this.wan})
      skinned.fragmentShader='uniform float wan;\n'+skinned.fragmentShader
      this.tubes=new Tubes(skinned,inks)
      this.shoes=new T.InstancedMesh(boots().geometry(),celPaint(u,'rim=.2;'),4);this.hands=new T.InstancedMesh(mitts().geometry(),celPaint(u,'rim=.2;'),4)
      for(const m of [this.shoes,this.hands]){m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
      this.shoes.name='King’s boots';this.hands.name='King’s hands'
      // The knot of their stems, with one big leaf and a small one.
      const wood=new Draft(),leaf=new Draft(),bloom=new Draft(),c=new T.Color()
      loft(wood,[[-.055,.040,.040],[-.02,.060,.057],[.04,.058,.062],[.10,.066,.066],[.13,.052,.052],[.125,0,0]],0x7a5236,{segments:12,steps:2})
      const blade=(yaw:number,long:number,w:number,rise:number,tint:number)=>{
         const n=14,m=4,k=leaf.count,d=new V(Math.sin(yaw),0,Math.cos(yaw)),s=new V(d.z,0,-d.x)
         for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
            const f=j/n,x=i/m*2-1,half=w*Math.sin(Math.PI*Math.min(1,f*.96+.03))**.72*(1-.22*f),tooth=1+.05*Math.sin(f*52)*Math.abs(x)
            c.setHex(tint).multiplyScalar(mix(.84,1.12,Math.abs(x))*(1+.10*Math.sin((f*9-Math.abs(x)*1.6)*TAU*.5)))
            leaf.point(d.clone().multiplyScalar(f*long).addScaledVector(s,x*half*tooth).setY(rise*Math.sin(f*2.1)-.30*long*f*f+.09*w*8*x*x*.5+.02),c,x,f,1,f,0)
         }
         leaf.join(k,m,n)
      }
      blade(-1.15,.86,.265,.34,0x86a544);blade(1.5,.42,.13,.22,0x9ab653)
      const green=celPaint(u,'float mid=1.-smoothstep(.02,.07,abs(patchUV.x));base=mix(base,dye(vec3(.74,.80,.47)),mid*.55);base=mix(base,vec3(luma(base))*vec3(1.05,1.,1.05),wan*.8);wrap=.3;rim=.2;add=base*.10*day;',{wan:this.wan},'P+=vec3(sin(t*2.6),.7*sin(t*2.1+1.),cos(t*2.3))*A.y*A.y*(.03+.05*wind);')
      green.fragmentShader='uniform float wan;\n'+green.fragmentShader
      const r=rng(3119)
      for(let i=0;i<13;i++){const a=i*2.39996,h=r(-.28,.18),d=new V(Math.sin(a),r(.1,.9),Math.cos(a)).normalize(),x=new V().crossVectors(up,d).normalize();blossom(bloom,d.clone().multiplyScalar(r(.05,.12)).add(new V(0,h,0)),x,new V().crossVectors(d,x),r(.075,.13),[0xf6b9c0,0xffdcd6,0xef9dad][i%3])}
      this.flowers=bloom.mesh(celPaint(u,'wrap=.42;rim=.18;add=base*vec3(.17,.11,.10)*mix(.5,1.,day);'),'Blossoms on the stem')
      this.sprig.add(wood.mesh(celPaint(u,'rim=.18;'),'Knot of the stems'),leaf.mesh(green,'Leaf of the king'),this.flowers)
      this.crown=kingsCrown(u)
      const star=new Draft();blossom(star,new V(),new V(1,0,0),up,.105,0xffe1a6,0xfff6dc)
      this.stars=new T.InstancedMesh(star.geometry(),celPaint(u,'add=C*.55;wrap=.5;rim=.1;'),10);this.stars.frustumCulled=false;this.stars.userData.noShade=true;this.stars.name='What goes round his heads'
      this.root.add(this.tubes.mesh,this.shoes,this.hands,this.sprig,this.crown,this.stars)
      this.root.traverse(o=>{o.userData.noClip=true})
   }
   // Where his hands go, in his own frame: to his side, up, and before him.
   private gesture(k:number,o:Cherry,t:number,dt:number){
      const {court,bear}=this,{king:j}=court,e=bear[k],f=j.f,partner=j.heads[1-k],[left,right]=[v1,v2]
      let pitch=0,roll=0,mad=.75,open=0,puff=0,glee=0,strain=0,dizzy=0,rate=13
      const beat=j.battling?j.beat:court.swing,sway=Math.sin(beat*TAU/3*2)
      left.set(-.56,-.30+.03*sway,.20);right.set(.56,-.30-.03*sway,.20)
      const both=(x:number,y:number,z:number)=>{left.set(-x,y,z);right.set(x,y,z)}
      const hold=(grip=.20)=>{
         // Hand in hand: they meet half way between the two.
         const dx=(partner.p.x-o.p.x)/2,dz=(partner.p.z-o.p.z)/2,dy=(partner.lift-o.lift)/2,l=Math.max(.01,Math.hypot(dx,dz)),c=Math.cos(o.yaw),s=Math.sin(o.yaw),sx=-dz/l*grip,sz=dx/l*grip
         const to=(x:number,z:number,out:V)=>out.set(x*c-z*s,dy-.02,x*s+z*c)
         to(dx+sx,dz+sz,left);to(dx-sx,dz-sz,right)
         if(left.x>right.x){v3.copy(left);left.copy(right);right.copy(v3)}
         rate=26
      }
      const calm=j.awake&&j.phase!=='settle',scene=court.scene?.id
      if(j.phase==='fight'){
         const {figure}=j
         if(figure==='whirl'){
            const go=j.turn!.pivot!==k,turning=smooth(.02,.10,f)*smooth(.80,.70,f)
            if(turning>.3){hold();const a=Math.atan2(partner.p.x-o.p.x,partner.p.z-o.p.z)-o.yaw;pitch=-.26*Math.cos(a)*(go?1:.55)*turning;roll=.26*Math.sin(a)*(go?1:.55)*turning}
            puff=go?.55*turning:.1;mad=.9;glee=0
         }else if(figure==='bow'){const b=Math.sin(Math.PI*clamp((f-.22)/.62));pitch=.62*b;left.lerp(v3.set(-.20,-.20,.62),b);right.lerp(v3.set(.86,.10,-.10),b);mad=.45}
         else if(figure==='throw'){const a=smooth(0,.24,f)*smooth(.42,.34,f),b=smooth(.32,.40,f)*smooth(.85,.6,f);both(.40,mix(-.25,.86,a)+.30*b,mix(.15,-.05,a)+.72*b);pitch=-.24*a+.34*b;mad=1;open=b}
         else if(figure==='crouch'){const a=smooth(.05,.6,f);both(.62,-.42,-.30*a);pitch=.20*a;strain=Number(f>.35);mad=1;if(f>.55)roll=.035*Math.sin(t*46)}
         else if(figure==='leap'){both(.60,.52,.05);pitch=-.16*Math.cos(f*Math.PI);puff=1;mad=1;open=.7;strain=0}
         else if(figure==='stuck'||figure==='stagger'){dizzy=1;roll=.17*Math.sin(t*4.3+k*2.4);pitch=.12*Math.cos(t*3.7+k*1.7)-(figure==='stagger'?.22*Math.exp(-f*3):0);both(.60,-.46+.06*Math.sin(t*4+k),.02);mad=-.3;open=.35}
         else if(k===1&&j.fury>1){both(.28,.78+.02*Math.sin(t*11),.05);roll=.05*sway;mad=.95}
         else{roll=.07*sway;pitch=.03+.03*Math.abs(sway)}
         // He knows very well when something is coming.
         if(j.next&&f>.72&&figure!=='stuck'&&figure!=='stagger')mad=1
      }else if(j.phase==='loose'){
         mad=-.8;open=.8
         if(j.chase==='gasp'){both(.52,.70+.05*Math.sin(t*30),.12);pitch=-.20}
         else if(j.chase==='run'){both(.30,.10+.06*Math.sin(o.stride*1.6),.66);pitch=.30;open=.45;puff=.35}
         else if(j.chase==='bend'){both(.22,-.52,.60);pitch=.62;open=.2}
         else{pitch=-.05;mad=.2;open=0;if(k===1){both(.27,.80,.04)}}
      }else if(j.phase==='recall'){dizzy=Number(j.age<.55);const a=smooth(.5,.9,j.age);both(mix(.62,.40,a),mix(-.40,.10,a),mix(.1,.42,a));mad=mix(-.5,.1,a);glee=Number(j.age>.6&&j.age<1.3);roll=.12*Math.sin(t*5+k)*(1-a)}
      else if(j.phase==='settle'){const a=smooth(.1,.45,f);dizzy=Number(f<.12);glee=Number(f>.16);mad=-.6;roll=.13*Math.sin(t*3.2+k*Math.PI)*a;both(.52,mix(-.35,.42,a)+.12*Math.sin(t*6+k*2),.20)}
      else if(scene==='arrive'){
         const age=court.scene!.age
         mad=.35
         if(age<4.8){hold(.16);roll=.10*Math.sin(t*2.2+k*Math.PI)}
         else if(k===1){
            if(age<5.15)mad=.5
            else if(age<6.35){both(.30,mix(.4,1.05,smooth(5.5,5.95,age)),.10);open=.9;mad=-.9;pitch=-.16}
            else if(age<6.95){both(.24,mix(1.25,.80,smooth(6.6,6.95,age)),.05);mad=-.2;open=.2;pitch=-.10}
            else{both(.50,-.18,.30);mad=.35;const a=smooth(7.0,7.3,age)*smooth(8.0,7.7,age);if(a>0)right.lerp(v3.set(.17,.12,.52),a);glee=Number(age>7.1&&age<8.1);open=.15*a}
         }else if(age>5.15&&age<6.6){both(.34,.42+.08*Math.sin(t*19),.34);open=.8;mad=-.9;e.shut=0}
         else mad=.2
         rate=16
      }
      else if(calm){
         mad=-.75;glee=1
         if(j.phase==='after'){glee=Number(j.sentence===0||j.saying>1.5&&j.sentence!==2);roll=.05*Math.sin(t*2.1+k*Math.PI)}
         else if(j.phase==='dance'&&!scene&&Math.abs(court.turning)<.05){roll=.06*Math.sin(t*2.6+k*Math.PI);if(k===1)right.set(.62,.60+.10*Math.sin(t*7),.22)}
         else{hold(.17);const a=Math.atan2(partner.p.x-o.p.x,partner.p.z-o.p.z)-o.yaw;pitch=-.14*Math.cos(a);roll=.14*Math.sin(a)+.05*Math.sin(t*2);puff=.25}
      }else if(j.phase==='before'){mad=.65;roll=.03*Math.sin(t*1.9+k*2);if(k===1&&j.sentence===1&&j.saying<1.6){const a=smooth(.1,.5,j.saying)*smooth(1.6,1.2,j.saying);left.lerp(v3.set(-.22,-.18,.60),a);right.lerp(v3.set(.80,.12,-.05),a);pitch=.40*a}}
      else{hold(.16);roll=.10*Math.sin(t*2.2+k*Math.PI);mad=.2}
      // Somebody is speaking, and it is not always the same one.
      if(j.story){const speaker=j.story==='before'?(j.sentence<2?1:-1):[1,0,1][j.sentence]??1;open=k===speaker&&j.saying<2.3?.55+.45*Math.sin(j.saying*21)*Math.sin(j.saying*7.7):0;if(k!==speaker&&speaker>=0){const h=j.heads[speaker];roll+=.10*Math.sign((h.p.x-o.p.x)*Math.cos(o.yaw)-(h.p.z-o.p.z)*Math.sin(o.yaw))*-1}}
      const l=1-Math.exp(-dt*rate),s=1-Math.exp(-dt*15)
      e.pitch+=(pitch-e.pitch)*s;e.roll+=(roll-e.roll)*s
      e.hands[0].lerp(left,l);e.hands[1].lerp(right,l)
      e.mad=damp(e.mad,mad,12,dt);e.open=damp(e.open,open,26,dt);e.puff=damp(e.puff,puff,9,dt)
      // He blinks now and then, and the two of them never at the same time.
      const blink=(t*.41+k*.37)%1
      e.shut=blink<.035?Math.sin(blink/.035*Math.PI):0
      const m=this.bodies[k].mood
      m.mood.value.set(e.mad,dizzy,e.shut,clamp(e.open));m.mien.value.set(glee,strain)
      // His eyes follow Vooo.
      const h=court.r.hero.p,a=wrap(Math.atan2(h.x-o.p.x,h.z-o.p.z)-o.yaw),far=Math.max(.6,Math.hypot(h.x-o.p.x,h.z-o.p.z))
      m.look.value.lerp(look0.set(clamp(a,-.9,.9),clamp((h.y+.9-o.p.y-o.lift-stand)/far*1.5,-1,1)),1-Math.exp(-dt*8))
   }
   render(t:number,balls:T.Vector4[]){
      const {court,bear,pose,tubes}=this,{king:j}=court,dt=clamp(t-this.was,0,.05),jump=t<this.was||t-this.was>.4;this.was=t
      const pure=j.awake?smooth(0,1.8,court.r.t-j.bloom):0
      this.wan.value=damp(this.wan.value,j.awake?.30*(1-pure):.05+.065*j.hp,3,dt)
      const {tops}=this
      j.heads.forEach((o,k)=>{
         const e=bear[k],{node,cape:c}=this.bodies[k]
         if(jump){e.last.copy(o.p);e.drag.setScalar(0);e.pitch=e.roll=0}
         this.gesture(k,o,t,jump?.4:dt)
         const speed=dt>0?Math.min(9,Math.hypot(o.p.x-e.last.x,o.p.z-e.last.z)/dt):0,vx=dt>0?(o.p.x-e.last.x)/dt:0,vz=dt>0?(o.p.z-e.last.z)/dt:0,vy=dt>0?(o.p.y+o.lift-e.last.y)/dt:0
         e.walk=damp(e.walk,clamp(speed/2.2),12,dt)
         e.last.set(o.p.x,o.p.y+o.lift,o.p.z)
         const tame=(v:number,m:number)=>clamp(v,-m,m)
         e.drag.x=damp(e.drag.x,tame(-vx*.075,.42),9,dt);e.drag.z=damp(e.drag.z,tame(-vz*.075,.42),9,dt);e.drag.y=damp(e.drag.y,tame(-vy*.05,.30),9,dt)
         c.sway.value.copy(e.drag);c.puff.value=e.puff
         // The ball. Pressed down it grows broad, and it bobs when he walks.
         const sq=o.squash,bob=.030*Math.abs(Math.sin(o.stride*1.6+k))*e.walk,y=o.p.y+o.lift+stand*(1-.72*sq)+bob+(j.phase==='fight'?0:.012*Math.sin(t*2.6+k*2))
         node.position.set(o.p.x,y,o.p.z)
         q0.setFromEuler(e0.set(e.pitch,o.yaw,e.roll,'YXZ'));node.quaternion.copy(q0)
         node.scale.set(1+.34*sq,1-.62*sq,1+.34*sq)
         const cos=Math.cos(o.yaw),sin=Math.sin(o.yaw),out=(p:V,x:number,h:number,z:number)=>p.set(node.position.x+x*cos+z*sin,node.position.y+h,node.position.z-x*sin+z*cos)
         const flown=smooth(.10,.35,o.lift)
         for(const [i,s] of [-1,1].entries()){
            // Legs: planted, striding, or dangling when he is in the air.
            const phase=o.stride*1.6+i*Math.PI,swing=e.walk*(1-flown),hip=out(new V(),s*.13,-.40+.18*sq,.0),foot=new V(),step_=.20*Math.sin(phase)*swing,rise=.11*Math.max(0,Math.cos(phase))*swing
            foot.set(o.p.x+(s*.15)*cos+(step_+.03)*sin,o.p.y+rise+o.lift+.10*flown*Math.sin(t*9+i*3)*Number(o.lift>.6),o.p.z-(s*.15)*sin+(step_+.03)*cos)
            const ankle=v0.copy(foot);ankle.y+=.13
            const knee=out(new V(),s*.17,-.52+.2*sq,.10+.05*flown)
            tubes.set(k*4+i,hip,knee,knee.clone().lerp(ankle,.6),ankle,.050,.044)
            pose.position.copy(foot);pose.rotation.set(-.5*step_*2+.55*flown*(o.lift>.6?1:.4),o.yaw+s*.22,0,'YXZ');pose.scale.setScalar(1);pose.updateMatrix();this.shoes.setMatrixAt(k*2+i,pose.matrix)
            // Arms: out of the ball just below its middle.
            const g=e.hands[i],from=v0.set(s*.44,-.06,.12).applyQuaternion(q0).add(node.position),hand=out(new V(),g.x,g.y,g.z),mid=from.clone().lerp(hand,.5),reach=from.distanceTo(hand),slack=Math.max(0,.62-reach)
            mid.y-=.10+.38*slack;mid.x+=s*cos*.35*slack;mid.z-=s*sin*.35*slack
            tubes.set(k*4+2+i,from,mid.clone().lerp(from,.3),mid.clone().lerp(hand,.3),hand,.046,.040)
            pose.position.copy(hand);v1.subVectors(hand,mid).normalize();pose.quaternion.copy(q1.setFromUnitVectors(up,v1));pose.updateMatrix();this.hands.setMatrixAt(k*2+i,pose.matrix)
         }
         tops[k].set(0,.415,0).multiply(node.scale).applyQuaternion(q0).add(node.position)
         balls[k].set(node.position.x,node.position.y,node.position.z,R*1.02)
         balls[k+2].set(o.p.x-sin*.12,o.p.y+o.lift+.36,o.p.z-cos*.12,.44)
      })
      // The knot swings above them, as high as the stems allow.
      const [a,b]=tops,d=Math.hypot(a.x-b.x,a.z-b.z),h=Math.sqrt(Math.max(.30,1.28-d*d/4)),goal=v0.addVectors(a,b).multiplyScalar(.5);goal.y+=h
      if(jump||this.knot.distanceToSquared(goal)>9){this.knot.copy(goal);this.pull.setScalar(0)}
      for(let i=0,n=Math.max(1,Math.ceil(dt/.012));i<n;i++){const s=dt/n;this.pull.addScaledVector(v1.subVectors(goal,this.knot),130*s).multiplyScalar(Math.exp(-9*s));this.knot.addScaledVector(this.pull,s)}
      for(const [k,p] of tops.entries()){
         const q=this.bodies[k].node.quaternion,p1=v1.set(0,1,0).applyQuaternion(q).multiplyScalar(.46).add(p),p2=v2.copy(this.knot);p2.x+=(p.x-this.knot.x)*.42;p2.z+=(p.z-this.knot.z)*.42;p2.y-=.06
         tubes.set(8+k,p,p1.clone(),p2.clone(),this.knot.clone(),.047,.037)
      }
      tubes.done()
      this.shoes.instanceMatrix.needsUpdate=this.hands.instanceMatrix.needsUpdate=true
      this.twist+=wrap(j.yaw-this.twist)*(1-Math.exp(-dt*5))
      this.sprig.position.copy(this.knot);this.sprig.rotation.set(clamp(this.pull.z*.10,-.5,.5),this.twist,clamp(-this.pull.x*.10,-.5,.5),'YXZ')
      const grown=j.awake?Math.max(.0001,pure+.22*Math.sin(Math.PI*pure)):.0001;this.flowers.scale.setScalar(grown);this.flowers.visible=j.awake
      // The crown sits a little askew. Off his head it goes its own way.
      const c=j.crown,on=c.on&&!j.awake,king=this.bodies[1].node,dizzy=j.dizzy?1:0
      this.held=on?damp(this.held,1,jump?999:22,Math.max(dt,.001)):0
      const skew=q1.setFromEuler(e0.set(-.05,0,-.15-.30*dizzy*(.6+.4*Math.sin(t*5)),'YXZ')),seat_=v1.set(-.045-.10*dizzy,(crownTop-stand)-.055,-.01).multiply(king.scale).applyQuaternion(king.quaternion).add(king.position)
      if(on)this.crown.position.lerpVectors(c.p,seat_,this.held);else this.crown.position.copy(c.p)
      if(on)this.crown.quaternion.copy(king.quaternion).multiply(skew)
      else{
         const flying=c.age<c.span,rest=j.phase==='loose'&&!flying,settled=j.awake&&!flying
         this.crown.rotation.set(flying?.5*Math.sin(c.spin):rest?.30:0,settled?-.35:c.spin,flying?.6*Math.cos(c.spin*.8):rest?-.22:0,'YXZ')
      }
      // Blossoms go round and round above anybody who is dizzy.
      const daze=j.dizzy||j.phase==='recall'&&j.age<.9||j.phase==='loose'&&j.chase==='gasp'&&j.age<.5
      this.stars.visible=daze
      if(daze){
         for(let i=0;i<10;i++){const k=i%2,p=this.bodies[k].node.position,g=t*3.4+(i>>1)*TAU/5+k;pose.position.set(p.x+Math.sin(g)*.62,p.y+.58+.05*Math.sin(t*7+i),p.z+Math.cos(g)*.62);pose.rotation.set(.3*Math.sin(t*3+i),g,t*2+i,'YXZ');pose.scale.setScalar(1);pose.updateMatrix();this.stars.setMatrixAt(i,pose.matrix)}
         this.stars.instanceMatrix.needsUpdate=true
      }
   }
}
const look0=new T.Vector2()
