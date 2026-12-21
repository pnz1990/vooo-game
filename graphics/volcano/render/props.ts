import * as T from 'three'
import {V,TAU,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {Rocks,stone} from '../../src/art/rock'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import {panel,petal,piping} from '../../src/cast/form'
import type {Fields} from '../../src/render/field'
import {bronze,honey,indigo,portcullis,pressurePlate,sigil,wheat} from '../../berry/render/heritage'
import {swingLength,type Place,type Slab} from '../game/places'
import {flight} from '../game/flight'

// Six-sided joints, with a worn bright cap and a dark foot.
export function prism(b:Draft,x:number,z:number,r:number,top:number,foot:number,turn:number,tint:T.Color,mark=0){
   const levels=[[foot,1,.42],[top-.09,1,.86],[top,.93,1.2]],first=b.count
   for(const [y,scale,value] of levels)for(let i=0;i<=6;i++){
      const a=turn+i*TAU/6
      b.point(new V(x+Math.sin(a)*r*scale,y,z+Math.cos(a)*r*scale),tint.clone().multiplyScalar(value),i/6,y,value>1?1:.8,mark,0,new V(Math.sin(a),value>1?.55:0,Math.cos(a)))
   }
   b.join(first,6,2)
   const cap=b.count
   b.point(new V(x,top+.012,z),tint.clone().multiplyScalar(1.28),0,0,1,mark,0,new V(0,1,0))
   for(let i=0;i<6;i++){const a=turn+i*TAU/6;b.point(new V(x+Math.sin(a)*r*.93,top,z+Math.cos(a)*r*.93),tint.clone().multiplyScalar(1.17),1,i,1,mark,0,new V(0,1,0))}
   for(let i=0;i<6;i++)b.triangle(cap,cap+1+i,cap+1+(i+1)%6)
}
const basalt=(u:Fields)=>material(u,`
   vec3 g=brush(P.xz*.51+P.y*.3);
   vec4 grain=texture(randomField,vec2(P.x+P.z,P.y)*.31);
   base=C*(.74+.42*grain.r+.38*g.x);
   base=mix(base,dye(vec3(.86,.63,.31)),smoothstep(.75,1.,n.y)*smoothstep(.42,.66,grain.b+.4*g.y)*.52);
   rim=.31;rough=.9;`)
export function columns(u:Fields,s:Slab){
   const b=new Draft(),r=rng(s.id.length*917+Math.round(s.w*100)),size=s.w>1.4?.44:.36
   const root=new T.Group()
   for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      const x=(i+.5*(j&1))*size*1.74,z=j*size*1.51
      const q=(x/(s.w+size*.4))**2+(z/(s.d+size*.4))**2
      if(q>1.55)continue
      // Joints inside the footing carry weight. The outer ones have broken off.
      const inside=q<1,drop=inside?0:r(.35,2.6)
      const tone=new T.Color(0x6a5558).lerp(new T.Color(0x8a6a5c),r())
      prism(b,x,z,size*1.02,-drop,s.foot-s.y,0,tone)
   }
   const m=b.mesh(basalt(u),'Basalt columns')
   root.add(m)
   root.position.set(s.x,s.y,-s.n)
   return root
}
export interface Afloat {slab:Slab;root:T.Group;heat:{value:number}}
export function afloat(u:Fields,s:Slab):Afloat{
   const root=new T.Group(),b=new Draft(),heat={value:0},r=rng(s.id.length*71+9)
   const paint=material(u,`
      vec3 g=brush(P.xz*.6+C.rb);
      base=C*(.72+.6*g.x+.3*g.y);
      vec2 q=patchUV;
      float vein=1.-smoothstep(.02,.075,abs(fract(q.x*1.35+abs(q.y)*1.1-t*.05)-.5));
      vein*=smoothstep(1.,.72,length(q))*A.y;
      float under=1.-smoothstep(-.3,.35,n.y);
      add=vec3(2.6,.62,.06)*(vein*(.35+heat)+under*.42*A.y)*(.82+.18*sin(t*3.+q.x*5.));
      rim=.3;`,{heat})
   paint.fragmentShader='uniform float heat;\n'+paint.fragmentShader
   const tone=new T.Color(s.kind==='crumble'?0x8d6a5a:0x665055)
   // Four or five broken plates, fitted back together with fire between.
   const parts=s.kind==='crumble'?5:s.kind==='raft'?6:1
   for(let k=0;k<parts;k++){
      const a0=TAU*k/parts+.045,a1=TAU*(k+1)/parts-.045,n=parts===1?26:7,first=b.count
      const thick=s.kind==='swing'?.34:.42,tint=tone.clone().multiplyScalar(r(.86,1.17))
      for(const [f,y,v] of [[.0,0,1.13],[.55,.006,1.1],[.965,0,1.05],[1,-.07,.9],[.9,-thick,.45],[0,-thick*1.1,.3]])for(let i=0;i<=n;i++){
         const a=parts===1?TAU*i/n:a0+(a1-a0)*i/n,wob=1+.035*Math.sin(a*5+k)+.02*Math.sin(a*11)
         const x=Math.sin(a)*s.w*f*wob,z=Math.cos(a)*s.d*f*wob
         b.point(new V(x,y,z),tint.clone().multiplyScalar(v),x/s.w,z/s.d,.9,1,0)
      }
      b.join(first,n,5)
   }
   const deck=b.mesh(paint,s.kind==='raft'?'Cooled raft':s.kind==='crumble'?'Cracked slab':'Swinging stone')
   root.add(deck)
   if(s.kind==='swing'){
      const iron=new Draft()
      for(const [i,q] of [[-1,-1],[1,-1],[-1,1],[1,1]].entries()){
         const foot=new V(q[0]*s.w*.62,.02,q[1]*s.d*.62),top=new V(q[0]*.1,swingLength,q[1]*.1)
         piping(iron,[foot,top],.028,0x43363a,6,4)
         for(let j=0;j<21;j++)oval(iron,foot.clone().lerp(top,j/21),.056+.012*((j+i)&1),.1,.05,j%2?0x5b4a4a:0x7a5a48,{segments:6,steps:3})
         oval(iron,foot,.12,.09,.12,bronze,{segments:8,steps:3})
      }
      loft(iron,[[swingLength-.12,0,0],[swingLength-.04,.2,.2],[swingLength+.1,.24,.24],[swingLength+.24,.1,.1],[swingLength+.24,0,0]],bronze,{segments:12})
      // The camera swings through the rigging, so it thins out up close.
      const chains=iron.mesh(celPaint(u,`rim=.3;
         float near=smoothstep(2.7,1.3,distance(P,cameraPosition));
         if(near>fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))))discard;`),'Chains')
      root.add(chains)
   }
   root.position.set(s.x,s.y,-s.n)
   return {slab:s,root,heat}
}
export function boulder(u:Fields){
   const root=new T.Group(),b=new Rocks(77)
   b.add(0,.68,0,.84,.78,.84,{moss:0,color:0x7c6766,cut:.62,tilt:.02,size:14,shape:.94,yaw:.2})
   const trim=new Draft()
   for(const y of [.5,.92]){
      const pts=Array.from({length:33},(_,i)=>new V(Math.sin(i*TAU/32)*.86,y,Math.cos(i*TAU/32)*.86))
      piping(trim,pts,.035,bronze,6,1)
   }
   root.add(b.mesh(stone(u),'Heavy stone'),trim.mesh(celPaint(u),'Iron bands'))
   return root
}
export function groove(u:Fields,from:V,to:V){
   const b=new Draft(),d=to.clone().sub(from),l=Math.hypot(d.x,d.z),side=new V(d.z/l,0,-d.x/l)
   for(const s of [-1,1])piping(b,[from.clone().addScaledVector(side,s*.47).setY(from.y+.02),to.clone().addScaledVector(side,s*.47).setY(to.y+.02)],.055,0x3d2f36,6,6)
   return b.mesh(celPaint(u),'Worn groove')
}
export function smelterGate(u:Fields,o:Place){
   const wide=2.6
   const root=portcullis(u,wide,3.9)
   const lamps=new T.Group()
   const lights=(o.needs??[]).map((_,i,all)=>{
      const lit={value:0},b=new Draft(),x=(i-(all.length-1)/2)*.92
      oval(b,new V(x,3.02,.2),.25,.25,.1,0xffb648,{segments:16,steps:5})
      const mat=celPaint(u,'base*=.24+.9*lit;add=C*lit*(1.4+.3*sin(t*4.));',{lit})
      mat.fragmentShader='uniform float lit;\n'+mat.fragmentShader
      lamps.add(b.mesh(mat,'Seal lamp'))
      const rim=new Draft()
      piping(rim,Array.from({length:21},(_,k)=>new V(x+Math.sin(k*TAU/20)*.27,3.02+Math.cos(k*TAU/20)*.27,.24)),.035,bronze,6,1)
      lamps.add(rim.mesh(celPaint(u),'Lamp ring'))
      return lit
   })
   root.add(lamps)
   root.userData.lights=lights
   return root
}
// The crater's own door. Three struck bars, three phrases.
export function emberGate(u:Fields){
   const root=new T.Group(),leaves:T.Group[]=[]
   for(const side of [-1,1]){
      const leaf=new T.Group(),b=new Draft(),glow=new Draft()
      panel(b,new V(-side*.86,1.75,0),1.7,3.5,.34,.3,.06,0x5a4249,8)
      panel(b,new V(-side*.86,1.75,.17),1.46,3.2,.1,.24,.03,indigo,8)
      for(let i=0;i<4;i++)panel(b,new V(-side*.86,.55+i*.8,.24),1.36,.07,.06,.03,.012,bronze)
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
         const x=-side*(.42+.44*j),y=.95+i*.8
         petal(glow,new V(x,y-.2,.27),new V(x,y+.22,.29),new V(.1,0,0),0xffa63d,new V(0,0,.05))
      }
      leaf.position.x=side*1.74
      leaf.add(b.mesh(celPaint(u),'Iron leaf'),glow.mesh(celPaint(u,'add=C*(.75+.35*sin(t*4.+P.y*3.));'),'Nine embers'))
      root.add(leaf);leaves.push(leaf)
      const post=new Rocks(side>0?31:63)
      for(let i=0;i<4;i++)post.add(side*2.05,.4+i*1.02,0,.5,.68,.6,{moss:0,color:0x6d5552,cut:.8})
      root.add(post.mesh(stone(u),'Gate posts'))
   }
   const cap=new Draft()
   panel(cap,new V(0,4.05,0),4.7,.62,.86,.2,.07,0x5a4249,8)
   sigil(cap,new V(0,4.05,.46),.34,honey)
   root.add(cap.mesh(celPaint(u),'Lintel'))
   // Away from the player, who is standing in front with a melodica.
   root.userData.move=(f:number)=>leaves.forEach((l,i)=>{l.rotation.y=(i?-1:1)*f*1.72})
   return root
}
export function plate(u:Fields,o:Place){
   const root=pressurePlate(u)
   if(o.id==='west')root.scale.setScalar(1.34)
   return root
}
// Steam climbs the same curve that carries the rider.
export function steam(u:Fields,o:Place,seed:number){
   const root=new T.Group(),collar=new Rocks(400+seed),on={value:0},r=rng(seed+61)
   for(let i=0;i<9;i++){
      const a=i*TAU/9
      collar.add(Math.sin(a)*1.02,.02,Math.cos(a)*1.02,.27,r(.17,.3),.25,{moss:0,color:i%2?0x93705c:0x6e5a58,cut:.7,size:8})
   }
   const throat=new Draft()
   loft(throat,[[.07,.86,.86],[.05,.7,.7],[-.05,.52,.52],[-.05,0,0]],0x2c1c22,{segments:20})
   const inside=throat.mesh(celPaint(u,'add=vec3(1.5,.33,.04)*on*smoothstep(.75,.2,length(P.xz-heart))*(.8+.2*sin(t*6.));',{on,heart:{value:new T.Vector2(o.at.x,o.at.z)}}),'Throat')
   const paint=inside.material as T.ShaderMaterial
   paint.fragmentShader='uniform float on;uniform vec2 heart;\n'+paint.fragmentShader
   root.add(collar.mesh(stone(u),'Collar'),inside)
   const b=new Draft(),white=new T.Color(0xfff3dc),count=o.asks?5:11
   for(let j=0;j<count;j++){
      const first=b.count,phase=r(),speed=r(.34,.56),wide=r(.09,.26),radius=r(.12,.62)
      for(let i=0;i<=46;i++){
         const f=i/46,p=new V(),a=phase*TAU+f*7.5
         if(o.asks)p.set(0,f*2.3,0)
         else{
            flight(p,o.at,o,f*(o.id==='flue'||o.id==='geyser'?.5:.62))
            p.sub(o.at)
         }
         const swell=radius*(.55+f*1.25)
         p.x+=Math.cos(a)*swell;p.z+=Math.sin(a)*swell;p.y+=.12
         for(const s of [-1,1])b.point(p.clone().add(new V(-Math.sin(a)*wide*s*(.6+f),0,Math.cos(a)*wide*s*(.6+f))),white,s,f,phase,speed,r(.2,.33))
      }
      b.join(first,1,46)
   }
   const mat=new T.ShaderMaterial({uniforms:{...u,on},transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true,
      vertexShader:`attribute vec3 mask;varying vec2 q;varying vec3 m,c;void main(){q=uv;m=mask;c=color;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float t,on;varying vec2 q;varying vec3 m,c;void main(){
         float h=fract(q.y*1.7-t*m.y*2.1-m.x);
         float puff=smoothstep(0.,.35,h)*smoothstep(1.,.5,h);
         float a=puff*(1.-q.x*q.x)*smoothstep(0.,.05,q.y)*smoothstep(1.,.45,q.y);
         vec3 ink=mix(vec3(1.35,.62,.24),c*.93,smoothstep(0.,.22,q.y));
         gl_FragColor=vec4(ink,a*on*.42);}`})
   mat.forceSinglePass=true
   const plume=b.mesh(mat,'Steam')
   plume.renderOrder=31;plume.userData.noShade=plume.userData.noClip=true
   root.add(plume)
   root.userData.on=on
   root.userData.plume=plume
   return root
}
export function drum(u:Fields){
   const root=new T.Group(),b=new Draft(),skin=new Draft(),warm={value:0}
   loft(b,[[0,.72,.72],[.1,.86,.86],[.5,.95,.95],[.86,.88,.88],[.98,.8,.8],[1,.7,.7]],0x7a3527,{segments:40})
   for(const [y,w] of [[.12,.89],[.9,.885]])loft(b,[[y-.05,w,w],[y,w+.035,w+.035],[y+.05,w,w]],bronze,{segments:40})
   for(let i=0;i<14;i++){
      const a=i*TAU/14,c=a+TAU/28
      piping(b,[new V(Math.sin(a)*.91,.9,Math.cos(a)*.91),new V(Math.sin(c)*.99,.5,Math.cos(c)*.99),new V(Math.sin(a+TAU/14)*.9,.13,Math.cos(a+TAU/14)*.9)],.02,wheat,5,3)
      oval(b,new V(Math.sin(a)*.92,.93,Math.cos(a)*.92),.045,.045,.045,honey,{segments:7,steps:3})
   }
   loft(skin,[[1,.8,.8],[1.035,.74,.74],[1.045,.4,.4],[1.045,0,0]],0xf2d29c,{segments:40})
   const mark=new Draft();sigil(mark,new V(),.44,0xd35a26)
   const glyph=mark.mesh(celPaint(u,'add=C*warm;',{warm}),'Ember mark')
   const paint=glyph.material as T.ShaderMaterial
   paint.fragmentShader='uniform float warm;\n'+paint.fragmentShader
   glyph.rotation.x=-Math.PI/2;glyph.position.y=1.06
   const head=new T.Group();head.add(skin.mesh(celPaint(u),'Drum skin'),glyph)
   root.add(b.mesh(celPaint(u),'The mountain’s drum'),head)
   root.userData.warm=warm;root.userData.head=head
   return root
}
export function crystal(b:Draft,at:V,h:number,r:number,lean:V,tint:T.Color){
   const top=at.clone().add(new V(lean.x*h,h,lean.z*h)),first=b.count
   for(const [f,w,v] of [[0,.8,.45],[.3,1,.8],[.78,.86,1.15],[1,.03,1.6]])for(let i=0;i<=5;i++){
      const a=i*TAU/5,p=at.clone().lerp(top,f)
      b.point(p.add(new V(Math.sin(a)*r*w,0,Math.cos(a)*r*w)),tint.clone().multiplyScalar(v*(i%2?.8:1.15)),i/5,f,.9,1,0,new V(Math.sin(a+.6),.25,Math.cos(a+.6)))
   }
   b.join(first,5,3)
}
export function charred(b:Draft,at:V,h:number,r:()=>number){
   const bark=new T.Color(0x3a2a2c),lean=(r()-.5)*.5
   const limb=(from:V,dir:V,len:number,w:number,depth:number)=>{
      const pts=[from]
      let p=from.clone(),d=dir.clone()
      for(let i=1;i<=4;i++){
         d=d.clone().add(new V((r()-.5)*.62,.12,(r()-.5)*.62)).normalize()
         p=p.clone().addScaledVector(d,len/4);pts.push(p)
         if(depth&&i>1)limb(p,d.clone().add(new V((r()-.5)*2.1,.35,(r()-.5)*2.1)).normalize(),len*.52,w*.5*(1-i*.12),depth-1)
      }
      sweep(b,pts.map((q,i)=>hoop(q,w*(1-i*.21))),bark,{sides:depth>1?8:5,divisions:8})
   }
   limb(at,new V(lean,1,-lean*.6).normalize(),h,h*.052,2)
}
