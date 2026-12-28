import * as T from 'three'
import {V,TAU,clamp,mix,noise,rng,smooth} from '../../src/math'
import {fracture} from '../../src/art/rock'
import {cobblePaint} from '../../src/art/cobble'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import {hole} from '../../src/render/hole'
import {steam as billows} from '../../src/render/steam'
import {breeze} from '../../src/environment/breeze'
import {panel,petal,piping} from '../../src/cast/form'
import type {Fields} from '../../src/render/field'
import {bronze,honey,indigo,portcullis,pressurePlate,sigil,wheat} from '../../src/environment/keepsakes'
import {basalt,shaft} from '../../src/render/basalt'
import {relief} from '../stage/mountain'
import {swingLength,type Place,type Slab} from '../game/places'
import {flight} from '../game/flight'

// A bench of joints to stand on. The heads lie level and true, so they read
// as floor. The outer ones have broken off and never look like a step.
export function columns(u:Fields,s:Slab){
   const b=new Draft(),r=rng(s.id.length*917+Math.round(s.w*100)),size=s.w>1.4?.46:.38
   const root=new T.Group()
   for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      const x=(i+.5*(j&1))*size*1.74,z=j*size*1.51
      const q=(x/(s.w+size*.4))**2+(z/(s.d+size*.4))**2
      if(q>1.55)continue
      const inside=q<1,drop=inside?0:r(.5,2.6)
      const tone=new T.Color(0x5c4d58).lerp(new T.Color(0x93807a),r())
      shaft(b,new V(x,-drop-(inside?r(0,.012):0),z),size*1.03,s.foot-s.y,r,tone,.96,inside?0:.7)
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
      // Skin of the lava that has set: cracked like the slabs of the road, and still hot where it lies in the fire.
      vec2 q=patchUV,w=q*1.5+C.rb*3.;
      vec4 g=texture(randomField,w*.42+A.z*.11),f=texture(randomField,w*1.7+A.z*.6);vec3 s=brush(w*.31+A.z*.2)*detail;
      vec4 k=texture(plates,w*.105+(g.gb-.5)*.03+(f.gb-.5)*.008);
      base=C*(.58+.62*g.r+.34*(k.b-.5)+.3*(f.r-.5)+.6*s.x)*mix(vec3(.90,.95,1.10),vec3(1.16,.97,.86),k.a);
      float crack=(1.-smoothstep(.0,.085,k.r))*(1.-A.z)*smoothstep(.36,.54,g.b+.25*(k.a-.5));
      base*=1.-.55*crack;base*=1.+.30*smoothstep(.10,.16,k.r)*smoothstep(.30,.16,k.r);
      float under=smoothstep(.30,1.,A.z+.30*(g.g-.5));
      add=(vec3(2.5,.52,.045)*crack*crack*(.30+heat)+mix(vec3(1.1,.12,.01),vec3(2.1,.62,.07),under)*under*.62)*A.y*(.84+.16*sin(t*2.+q.x*5.));
      n=emboss(n,P,(.030*smoothstep(.0,.12,k.r)+.014*f.r)*near(P,9.,26.));
      n=normalize(n+(f.gbr-.5)*.22*detail);
      rim=.2;`,{heat})
   paint.uniforms.plates=u.plates??={value:fracture()}
   paint.fragmentShader='uniform float heat;uniform sampler2D plates;\n'+paint.fragmentShader
   const tone=new T.Color(s.kind==='crumble'?0x8d6a5a:0x665055)
   // Four or five broken plates, fitted back together with fire between.
   const parts=s.kind==='crumble'?5:s.kind==='raft'?6:1
   for(let k=0;k<parts;k++){
      const a0=TAU*k/parts+.045,a1=TAU*(k+1)/parts-.045,n=parts===1?36:11,first=b.count
      const thick=s.kind==='swing'?.34:.42,tint=tone.clone().multiplyScalar(r(.86,1.17))
      for(const [f,y,v] of [[.0,0,1.13],[.55,.006,1.1],[.90,.004,1.07],[.965,-.022,1.04],[1,-.09,.9],[.99,-.55*thick,.7],[.9,-thick,.5],[0,-thick*1.1,.3]])for(let i=0;i<=n;i++){
         const a=parts===1?TAU*i/n:a0+(a1-a0)*i/n,wob=1+.035*Math.sin(a*5+k)+.02*Math.sin(a*11)+(f>.9?.035*(noise(a*4.1+k*7,y*9+3)-.5):0)
         const x=Math.sin(a)*s.w*f*wob,z=Math.cos(a)*s.d*f*wob
         b.point(new V(x,y,z),tint.clone().multiplyScalar(v),x/s.w,z/s.d,.9,1,clamp(-y/thick))
      }
      b.join(first,n,7)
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
         float near=smoothstep(.5,.2,distance(P,cameraPosition));
         if(near>sift(gl_FragCoord.xy))discard;`),'Chains')
      root.add(chains)
   }
   root.position.set(s.x,s.y,-s.n)
   return {slab:s,root,heat}
}
// One drum of an old pillar. The star on its lid is the star on the plate.
export function boulder(u:Fields){
   const root=new T.Group(),b=new Draft(),trim=new Draft(),mark=new Draft(),lid=new Draft(),ink=0xa79792
   // Fluted once, and knocked about a good deal since. Its pattern is laid on by hand, round it and over the lid, and goes along when it is pushed.
   const worn=(p:V,a:number,y:number)=>{const k=smooth(.30,.05,y)+smooth(1.02,1.30,y),flute=.022*Math.pow(.5+.5*Math.cos(20*a),.6)*(1-k),knock=.16*k*Math.max(0,noise(3.1*Math.sin(a)+7,3.1*Math.cos(a)+y*2.7)-.50);p.x*=1-flute-knock;p.z*=1-flute-knock}
   const edge=(_a:number,y:number):[number,number,number]=>[mix(.62,1,smooth(0,.4,y)),Math.max(smooth(1.18,1.32,y),smooth(.12,.02,y)),.3]
   loft(b,[[.0,.78,.78],[.03,.835,.835],[.09,.862,.862],[.42,.88,.88],[.46,.84,.84],[.86,.84,.84],[.9,.88,.88],[1.25,.862,.862],[1.32,.83,.83],[1.35,.775,.775]],ink,{segments:80,steps:2,deform:worn,mask:edge})
   for(let i=0;i<b.count;i++){const x=b.p[3*i],y=b.p[3*i+1],z=b.p[3*i+2];b.uv[2*i]=.86*Math.abs(Math.atan2(x,z));b.uv[2*i+1]=y}
   const lid_=loft(b,[[1.348,.79,.79],[1.352,.70,.70],[1.352,.35,.35],[1.352,0,0]],ink,{segments:48,steps:1,mask:()=>[1,0,.7]})
   for(let i=lid_;i<b.count;i++){b.uv[2*i]=b.p[3*i];b.uv[2*i+1]=b.p[3*i+2]}
   loft(trim,[[.47,.85,.85],[.5,.872,.872],[.83,.872,.872],[.86,.85,.85]],indigo,{segments:48,steps:1})
   for(const y of [.45,.88])loft(trim,[[y-.035,.86,.86],[y-.022,.897,.897],[y,.908,.908],[y+.022,.897,.897],[y+.035,.86,.86]],bronze,{segments:48,steps:1})
   for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8,p=new V(Math.sin(a)*.874,.66,Math.cos(a)*.874),side=new V(Math.cos(a)*.06,0,-Math.sin(a)*.06)
      petal(mark,p.clone().add(new V(0,-.13,0)),p.clone().add(new V(0,.13,0)),side,honey,new V(Math.sin(a)*.03,0,Math.cos(a)*.03))
   }
   sigil(lid,new V(),.46,honey)
   const star=lid.mesh(celPaint(u,'add=C*(.3+.1*sin(t*2.4));'),'Star on the lid')
   star.rotation.x=-Math.PI/2;star.position.y=1.372
   root.add(b.mesh(material(u,cobblePaint),'Heavy stone'),
      trim.mesh(celPaint(u,'rim=.3;'),'Bronze bands'),mark.mesh(celPaint(u,'add=C*(.26+.1*sin(t*2.4));'),'Eight petals'),star)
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
      const lit={value:0},b=new Draft(),x=(i-(all.length-1)/2)*.92,at=new V(x,3.02,.2)
      oval(b,at,.25,.25,.12,0xffb648,{segments:18,steps:6})
      const mat=celPaint(u,`float up=sat((P.y-heart)*2.4+.5);
         base=mix(vec3(.022,.04,.075)+vec3(.02,.03,.05)*up,C,lit);rim=.7;
         add=C*lit*(1.4+.3*sin(t*4.));`,{lit,heart:{value:o.at.y+3.02}})
      mat.fragmentShader='uniform float lit,heart;\n'+mat.fragmentShader
      lamps.add(b.mesh(mat,'Seal lamp'))
      const rim=new Draft(),ring=(r:number,z:number)=>Array.from({length:25},(_,k)=>new V(x+Math.sin(k*TAU/24)*r,3.02+Math.cos(k*TAU/24)*r,z))
      piping(rim,ring(.275,.22),.042,bronze,7,1);piping(rim,ring(.325,.2),.018,honey,5,1)
      for(let k=0;k<8;k++){const a=(k+.5)*TAU/8;oval(rim,new V(x+Math.sin(a)*.275,3.02+Math.cos(a)*.275,.265),.022,.022,.018,honey,{segments:6,steps:3})}
      sigil(rim,new V(x,3.02,.315),.12,bronze)
      lamps.add(rim.mesh(celPaint(u,'rim=.3;'),'Lamp ring'))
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
   }
   // Dressed drums, like the pillars of the arch at the foot of the mountain.
   const post=new Draft(),trim=new Draft(),mark=new Draft()
   for(const side of [-1,1]){
      const x=side*2.12
      for(let i=0;i<5;i++)loft(post,[[i*.7-.3,.44-.012*i,.44-.012*i],[i*.7-.24,.49-.012*i,.49-.012*i],[i*.7+.34,.48-.012*i,.48-.012*i],[i*.7+.4,.43-.012*i,.43-.012*i]],i%2?0x6c5b62:0x7d6a69,{origin:new V(x,0,0),segments:22,steps:1})
      loft(trim,[[3.18,.46,.46],[3.22,.56,.56],[3.36,.6,.6],[3.42,.52,.52]],indigo,{origin:new V(x,0,0),segments:22,steps:1})
      loft(trim,[[3.37,.6,.6],[3.4,.635,.635],[3.45,.62,.62],[3.47,.5,.5]],honey,{origin:new V(x,0,0),segments:22,steps:1})
      loft(trim,[[.02,.5,.5],[.05,.545,.545],[.12,.545,.545],[.15,.49,.49]],bronze,{origin:new V(x,0,0),segments:22,steps:1})
      for(let k=0;k<3;k++)petal(mark,new V(x+(k-1)*.15,1.72,.47),new V(x+(k-1)*.21,2.16-.1*Math.abs(k-1),.48),new V(.066,0,0),honey,new V(0,0,.04))
   }
   root.add(post.mesh(celPaint(u,'vec4 g=texture(randomField,vec2(P.x+P.z,P.y)*.41);base*=.74+.52*g.r;rim=.24;'),'Gate posts'),
      trim.mesh(celPaint(u,'rim=.3;'),'Capitals'),mark.mesh(celPaint(u,'add=C*(.34+.12*sin(t*2.));'),'Flames on the posts'))
   const cap=new Draft()
   panel(cap,new V(0,3.86,0),5.5,.66,.94,.16,.07,0x6c5b62,8)
   panel(cap,new V(0,3.86,.04),5.1,.42,.98,.1,.03,indigo,8)
   for(const y of [3.6,4.12])panel(cap,new V(0,y,.06),5.36,.07,.98,.03,.014,honey)
   for(const [w,y] of [[3.9,4.3],[2.5,4.52]])panel(cap,new V(0,y,0),w,.24,.74,.08,.05,0x7d6a69,8)
   oval(cap,new V(0,3.96,.5),.5,.55,.14,bronze);oval(cap,new V(0,3.96,.56),.43,.48,.13,indigo)
   sigil(cap,new V(0,3.96,.7),.38,honey)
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
   const root=new T.Group(),collar=new Draft(),on={value:0},alive={value:new Float32Array(2)},r=rng(seed+61)
   // The rim is the ring of columns the steam has pushed out of the floor.
   for(let i=0;i<13;i++){
      const a=(i+r(-.12,.12))*TAU/13,d=r(1,1.12)
      shaft(collar,new V(Math.sin(a)*d,r(.1,.27),Math.cos(a)*d),r(.24,.3),-.5,r,new T.Color(0x5a4a55).lerp(new T.Color(0x97827a),r()),.95,.8)
   }
   // Inside of it the throat: a disc that lies along the slope, or the ground would cover half of it.
   const throat=new Draft()
   loft(throat,[[.09,.94,.94],[.08,.7,.7],[.07,.46,.46],[.06,.22,.22],[.06,0,0]],0x2c1c22,{segments:28})
   for(let i=0;i<3*throat.count;i+=3)throat.p[i+1]+=relief(o.at.x+throat.p[i],-(o.at.z+throat.p[i+2]))-o.at.y
   const inside=throat.mesh(celPaint(u,hole(.94),{on,heart:{value:new T.Vector2(o.at.x,o.at.z)}}),'Throat')
   const paint=inside.material as T.ShaderMaterial
   paint.fragmentShader='uniform float on;uniform vec2 heart;\n'+paint.fragmentShader
   root.add(collar.mesh(basalt(u),'Collar'),inside)
   // Out of it comes the wind of all islands, and the steam of all islands rolls up inside of it.
   const reach=o.id==='flue'||o.id==='geyser'?.5:.62
   const path=Array.from({length:4},(_,i)=>o.asks?new V(.12*Math.sin(i*2.6),.12+i*.8,.12*Math.cos(i*2.2)):flight(new V(),o.at,o,.02+(reach-.02)*i/3).sub(o.at)),top=path[3]
   const wind=breeze(u,[{path,wide:o.asks?[.16,.75]:[.34,1.3],many:o.asks?7:18,bold:3,leaves:0}],{seed:seed+61,pace:o.asks?2.4:9,tint:[1.04,.98,.90]})
   const cloud=billows(u,[
      {at:new V(0,.05,0),rise:o.asks?1.7:top.y*1.3,size:o.asks?.5:1.02,drift:new V(top.x,0,top.z),puffs:o.asks?6:22,pace:o.asks?.22:.36,power:o.asks?.34:.55},
      // What lies below shines through the first of it.
      {at:new V(0,-.05,0),rise:o.asks?.5:1.25,size:.42,puffs:5,pace:.42,ink:0xff9a4e,power:.42},
   ],'Steam',alive)
   cloud.userData.noClip=true
   root.add(wind.mesh,cloud)
   root.userData.on={get value(){return on.value},set value(v:number){on.value=wind.power.value=v;alive.value.fill(v)}}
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
/** Obsidian: almost black, with something violet still burning inside. */
export const obsidian=(u:Fields)=>celPaint(u,`
      vec3 facet=normalize(cross(dFdx(P),dFdy(P)));
      vec3 look=normalize(cameraPosition-P);
      if(dot(facet,look)<0.)facet=-facet;
      // Every face its own tone, and the same one all over it: rounded to steps, a face that lies on a border was full of specks.
      float cut=.5+.5*sin(dot(facet,vec3(11.3,17.9,8.7)));
      float glance=pow(1.-sat(dot(facet,look)),2.4),deep=sheltered(P,forge(P));
      float heart=exp(-patchUV.y*2.3)*(.86+.14*sin(t*1.3+P.x*2.+P.z));
      base*=mix(.14,.62,cut);
      n=normalize(mix(n,facet,.85));rim=.6;
      // Milk inside of it, and edges that catch the light.
      vec4 milk=texture(randomField,vec2(patchUV.x*.9+P.y*.11,patchUV.y*.22+P.x*.07+P.z*.07));
      float side=abs(fract(patchUV.x*5.)-.5)*2.,bright=smoothstep(.80,.97,side+.12*(milk.g-.5))*(.35+.9*milk.b);
      add=C*.62*bright+C*(.62+.76*milk.r)*(1.15*heart*mix(.55,1.15,cut)+.5*glance+.24*smoothstep(.62,.82,cut))*mix(.42,1.2,deep);`)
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
