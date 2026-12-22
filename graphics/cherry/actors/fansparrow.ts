import * as T from 'three'
import {V,TAU,clamp,damp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring,sweep} from '../../src/art/sweep'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Flurry,Gust} from '../game/flurries'
import {blossom} from '../render/props'

// Flurry: a dumpling of a sparrow with rosy cheeks, and a dancer's fan that
// is as big as the whole bird. Built looking along +z, feet at the origin.
const brown=0xa86f4c,cap_=0x8a4f3c,buff=0xf0dfca,ink=0x3a2c34,wine=0x9c3a45,horn=0xe2a44e
const body=(()=>{
   let made:{geo:T.BufferGeometry;wing:T.BufferGeometry;eye:T.BufferGeometry;foot:T.BufferGeometry}|undefined
   return ()=>{
      if(made)return made
      const b=new Draft(),c=new T.Color(),mid=new V(0,.44,0)
      oval(b,mid,.375,.385,.36,brown,{segments:30,steps:18,pigment:(k,a,y)=>{
         const w=Math.sqrt(Math.max(0,1-(y/.385)**2)),z=Math.cos(a)*w,x=Math.sin(a)*w,h=y/.385
         // White in front and below, brown above, and a cap down to the eyes.
         k.set(brown).multiplyScalar(.92+.16*Math.sin(a*9+h*7)*smooth(.2,-.6,z))
         k.lerp(c.set(buff),smooth(-.10,.22,z*.9-h*.55-.05))
         k.lerp(c.set(cap_),smooth(.44,.56,h+.18*z*z-.10*Math.abs(x)))
         k.lerp(c.set(ink),.9*smooth(.13,.09,Math.hypot((Math.abs(x)-.80)*1.0,h+.02)))
         k.lerp(c.set(0xf0a39a),.75*smooth(.17,.05,Math.hypot((Math.abs(x)-.55)*.9,h+.10))*smooth(.3,.6,z))
      }})
      // A tuft that will not lie down, and a tail that is always up.
      for(let i=0;i<3;i++){const f=i-1;petal(b,new V(f*.035,.78,.02),new V(f*.12,.96-.03*Math.abs(f),-.07),new V(.045,0,0),cap_,new V(0,0,-.03))}
      for(let i=0;i<5;i++){const f=i/2-1;petal(b,new V(f*.05,.40,-.30),new V(f*.20,.60-.05*Math.abs(f),-.66),new V(.06,0,0),i%2?0x7a4636:brown,new V(0,.03,0))}
      loft(b,[[0,.085,.07],[.06,.06,.05],[.13,.022,.020],[.155,0,0]],horn,{segments:10,steps:2,origin:new V(0,.42,.335),rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2+.12)})
      // The headband of the dancers, two cords twisted round each other and
      // knotted at the back.
      for(const q of [0,1])piping(b,Array.from({length:49},(_,i)=>{const a=i*TAU/48,g=a*9+q*Math.PI,h=.655+.045*Math.cos(a)+.016*Math.sin(g),w=.302+.016*Math.cos(g);return new V(Math.sin(a)*w*1.02,h,Math.cos(a)*w)}),.021,q?wine:0xf5e6d2,5,1)
      for(const s of [-1,1])petal(b,new V(0,.61,-.29),new V(s*.17,.58+.09*s,-.45),new V(.02,.055,0),s>0?wine:0xf5e6d2,new V(0,0,-.03))
      const wing=new Draft()
      for(let i=0;i<4;i++)petal(wing,new V(0,0,0),new V(.03*i,-.05-.075*i,-.30+.045*i),new V(.0,.075,.02),i%2?0x7a4636:0x95603f,new V(.035,0,0))
      oval(wing,new V(0,0,0),.05,.09,.09,brown,{segments:10,steps:6})
      const eye=new Draft();oval(eye,new V(),.052,.062,.04,ink,{segments:14,steps:8});oval(eye,new V(-.014,.022,.034),.016,.018,.010,0xffffff,{segments:8,steps:4})
      const foot=new Draft(),leg=new T.Color(0xc98a5a);sweep(foot,[ring(new V(0,.13,0),.018),ring(new V(0,.02,.0),.016)],leg,{sides:6});for(const f of [-1,0,1])sweep(foot,[ring(new V(0,.02,0),.016),ring(new V(f*.055,.012,.10),.009)],leg,{sides:5})
      return made={geo:b.geometry(),wing:wing.geometry(),eye:eye.geometry(),foot:foot.geometry()}
   }
})()
// The fan. `u` runs from one guard to the other and `v` from the pivot out.
// It is stored open, which is what its shadow looks like.
const folds=22,spread=1.22
const sheet=(()=>{
   let made:T.BufferGeometry|undefined
   return ()=>{
      if(made)return made
      const b=new Draft(),c=new T.Color(1,1,1),n=folds
      for(let j=0;j<=6;j++)for(let i=0;i<=n;i++){const a=(i/n*2-1),r=mix(.30,1,j/6),z=(i%2?.5:-.5);b.point(new V(Math.sin(a*spread)*r,Math.cos(a*spread)*r,z*.03*r),c,a,r,1,z,0)}
      b.join(0,n,6)
      // The sticks show below the paper.
      for(let i=0;i<=n;i+=2){const a=i/n*2-1,k=b.count;c.set(i%n?0xc79a62:wine);for(const r of [0,.34])for(const s of [-1,1])b.point(new V(Math.sin(a*spread)*r+s*.014,Math.cos(a*spread)*r,0),c,a,r,1,0,s);b.quad(k,k+1,k+3,k+2)}
      return made=b.geometry()
   }
})()
function fan(u:Fields,open:{value:number}){
   const m=celPaint(u,/*glsl*/`
      float a=patchUV.x,r=patchUV.y,edge=smoothstep(.925,.945,r);
      if(r>.345){
         // A red sun over a pink wave.
         vec2 q=vec2(sin(a*1.22),cos(a*1.22))*r;
         vec3 paper=dye(vec3(.955,.885,.80));
         float sun_=smoothstep(.235,.225,length(q-vec2(.0,.70)));
         float wave=smoothstep(.0,.015,.475+.045*sin(a*11.)-r);
         base=mix(mix(paper,dye(vec3(.80,.27,.24)),sun_),dye(vec3(.905,.58,.62)),wave);
         base=mix(base,dye(vec3(.82,.62,.32)),max(edge,smoothstep(.02,.008,abs(r-.36))));
         base*=.88+.14*step(0.,A.y);
      }
      float through=sat(dot(normalize(P-cameraPosition),sun));
      wrap=.34;rim=.16;add=base*(.06+.26*through*through)*day;`,{open},/*glsl*/`
      float a=uv.x*mix(.05,1.22,open),r=uv.y;
      vec3 q=vec3(sin(a)*r+mask.z*.014,cos(a)*r,mask.y*mix(.075,.03,open)*r);
      P=(modelMatrix*vec4(q,1.)).xyz;
      N=normalize(mat3(modelMatrix)*vec3(-mask.y*1.1*cos(a),mask.y*1.1*sin(a),1.));`)
   m.vertexShader='uniform float open;\n'+m.vertexShader
   m.side=T.DoubleSide
   return m
}
const skins=new WeakMap<Fields,T.ShaderMaterial>()
const e0=new T.Euler(),q0=new T.Quaternion()
export class FanSparrow{
   readonly root=new T.Group()
   private frame=new T.Group()
   private arms:T.Group[]=[]
   private feet:T.Mesh[]=[]
   private eyes:T.Mesh[]=[]
   private fan:T.Mesh
   private hold=new T.Group()
   private open={value:.4}
   private stars=new T.Group()
   private was=0
   constructor(u:Fields,readonly foe:Flurry){
      const {root,frame,hold}=this,g=body()
      let skin=skins.get(u)
      if(!skin)skins.set(u,skin=celPaint(u,'vec3 g=brush(P.xy*.9+P.z*.8);base*=.90+.22*g.r;wrap=.24;rim=.24;spice=.3;'))
      const add=(geo:T.BufferGeometry,name:string,to:T.Object3D=frame)=>{const m=new T.Mesh(geo,skin);m.name=name;to.add(m);return m}
      root.name='Flurry';add(g.geo,'Sparrow')
      for(const s of [1,-1]){
         const e=add(g.eye,'Sparrow eye');e.position.set(s*.155,.515,.312);e.rotation.y=s*.42;this.eyes.push(e)
         const f=add(g.foot,'Sparrow foot',root);f.position.set(s*.11,0,.02);this.feet.push(f)
         const w=new T.Group();w.position.set(s*.35,.46,.02);w.scale.x=s;add(g.wing,'Sparrow wing',w);frame.add(w);this.arms.push(w)
      }
      this.fan=new T.Mesh(sheet(),fan(u,this.open));this.fan.name='Dancer’s fan';this.fan.scale.setScalar(.86)
      hold.add(this.fan);frame.add(hold)
      const d=new Draft();for(let i=0;i<3;i++){const a=i*TAU/3;blossom(d,new V(Math.sin(a)*.34,0,Math.cos(a)*.34),new V(1,0,0),new V(0,1,0),.075,i?0xf6b9c0:0xffdcd6)}
      this.stars.add(d.mesh(skin,'Dizzy blossoms'));this.stars.position.y=.98;root.add(this.stars)
      root.add(frame)
      root.traverse(o=>{o.userData.noClip=true})
   }
   render(t:number,dt:number,eye:V){
      const {foe:o,root,frame,hold,arms,feet,eyes}=this,gone=o.hit>.34
      root.visible=!gone&&eye.distanceTo(o.p)<70
      if(!root.visible)return
      root.position.copy(o.p);root.position.y+=o.lift;root.rotation.y=o.yaw
      // Squashed flat for a moment when somebody lands on it.
      const flat=o.hit>=0?smooth(0,.09,o.hit):0
      root.scale.set(1+.35*flat,1-.72*flat,1+.35*flat)
      const {mood}=o,beat=t*4.6,up=o.raised,down=o.swung,dizzy=mood==='dizzy',rolls=mood==='tumble'
      // On its feet it sways with the waltz. It leans far back before it strikes.
      const sway=mood==='perch'?.10*Math.sin(beat*.5):dizzy?.20*Math.sin(t*5.2):0
      frame.rotation.set(-.34*up+.52*down+(dizzy?.12*Math.cos(t*4.1):0),.30*up-.42*down,sway,'YXZ')
      frame.position.set(0,rolls?0:-.02*down,0)
      if(rolls){const a=o.spin;frame.rotation.x=a;const s=Math.sin(a),c=Math.cos(a);frame.position.set(0,.40-.40*c,-.40*s)}
      const breath=1+.03*Math.sin(t*(mood==='pant'?13:3.4));frame.scale.set(breath,2-breath,breath)
      this.was=damp(this.was,dizzy||rolls?.06:mood==='bow'?1:mood==='sweep'?1:mood==='pant'?.7:.42+.12*Math.sin(beat*.5),12,dt);this.open.value=this.was
      // Out to the side at rest, high overhead, and right across in front.
      const rest={x:.50,y:.38,z:.20,a:-.62,b:-.25,c:.2},high={x:.30,y:.92,z:-.10,a:.05,b:.10,c:-.62},low={x:-.30,y:.34,z:.60,a:1.45,b:-.35,c:.95}
      const w=clamp(up-down),k=(q:keyof typeof rest)=>mix(mix(rest[q],high[q],w),low[q],down)
      hold.position.set(k('x'),k('y'),k('z'));hold.quaternion.slerp(q0.setFromEuler(e0.set(k('c'),k('b'),k('a'),'YXZ')),1-Math.exp(-dt*30))
      if(rolls)hold.position.set(.42,.44,.1)
      arms[0].rotation.set(-.3-1.5*w-.8*down,0,.5+.9*w+.3*down);arms[1].rotation.set(-.2+.4*down,0,-.4-.7*up-.3*Math.abs(Math.sin(beat))*Number(mood==='perch'))
      feet.forEach((f,i)=>{f.visible=!rolls;f.position.y=i?0:.05*up;f.rotation.x=(i?0:-.5)*up})
      for(const e of eyes){const shut=dizzy||flat>0?.16:1-.9*smooth(.06,0,Math.abs((t*.31+o.phase)%1-.5)*3);e.scale.y=damp(e.scale.y,shut,26,dt)}
      this.stars.visible=dizzy;this.stars.rotation.y=t*4.4;this.stars.rotation.z=.12*Math.sin(t*3)
   }
}
// ------------------------------------------------------------------ the gust
// Four strokes of a dry brush, bent like the fan that made them.
const most=8
export class Gusts{
   readonly mesh:T.InstancedMesh
   private pose=new T.Object3D()
   constructor(u:Fields){
      const b=new Draft(),c=new T.Color(1,1,1)
      for(const [i,[h,r,w]] of ([[.24,1.42,.10],[.55,1.60,.15],[.92,1.52,.11],[1.24,1.28,.07]] as const).entries()){
         const k=b.count
         for(let j=0;j<=18;j++)for(const s of [-1,1]){const a=j/9-1,g=a*1.12;b.point(new V(Math.sin(g)*r,h+s*w*(1-a*a)**.6+.10*Math.sin(a*2+i),Math.cos(g)*r*.80-1.15),c,a,s,1,i,0)}
         b.join(k,1,18)
      }
      const paint=celPaint(u,/*glsl*/`
         float live=C.r,bristle=texture(randomField,vec2(patchUV.x*.35-t*.9+A.y*.27,patchUV.y*.16+A.y*.31)).r;
         if(bristle+.42*abs(patchUV.x)+.18*abs(patchUV.y)>.30+.62*live)discard;
         base=mix(vec3(1.,.965,.93),vec3(1.,.80,.80),step(.5,fract(A.y*.5)));
         diffuseOnly=1.;base*=mix(.42,1.02,day);`,{},'C*=instanceColor;')
      paint.side=T.DoubleSide
      const m=this.mesh=new T.InstancedMesh(b.geometry(),paint,most)
      m.setColorAt(0,c);m.count=0;m.frustumCulled=false;m.name='Gusts of the fans';m.userData.noShade=m.userData.noClip=true
      m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   }
   render(list:readonly Gust[],span:number){
      const {mesh:m,pose}=this,c=new T.Color()
      m.count=0
      for(const g of list){
         if(m.count>=most)break
         const live=smooth(0,.12,g.age)*(g.spent>=0?smooth(.36,0,g.spent):smooth(span,span-.35,g.age)),grow=mix(.62,1.12,smooth(0,.5,g.age))
         pose.position.copy(g.p);pose.rotation.y=Math.atan2(g.way.x,g.way.z);pose.scale.set(grow,grow*mix(.7,1,smooth(0,.3,g.age)),1);pose.updateMatrix()
         m.setMatrixAt(m.count,pose.matrix);m.setColorAt(m.count++,c.setScalar(live))
      }
      m.visible=m.count>0
      if(!m.visible)return
      m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true
   }
}
