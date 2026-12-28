import * as T from 'three'
import {loft,oval} from '../../art/loft'
import {Draft} from '../../art/mesh'
import {ring,sweep} from '../../art/sweep'
import {celPaint} from '../../cast/paint'
import {barleyOf,flavours,flossOf,heap} from '../../environment/floss'
import {V,TAU,clamp,damp,mix,smooth} from '../../math'
import type {Fields} from '../../render/field'
import {Clouds} from '../../render/steam'

// Plate as pink as sugar, a belt of gold, a plume of floss, and behind the visor a small cross face with rings under its
// eyes. The skirts of the armour stand out rather a lot, and he is always on his toes. Nobody has ever asked why.
const rose=0xe08cab,deep=0xb9547f,gold=0xc9953c,cream=0xf0d9cb,ink=0x4a2338
interface Leg{hip:T.Group;knee:T.Group}
/** What one sees of him. Whoever has rules for him, on his island or in the castle, answers this. */
export interface FloofSeen{
   readonly p:V;readonly yaw:number;readonly phase:string;readonly f:number;readonly age:number;readonly stride:number;readonly awake:boolean
   /** Out of the ground 0 to 1, melted into the floss 0 to 1, and how much he yawns. */
   readonly up:number;readonly hidden:number;readonly yawn:number;readonly dancing:number|boolean
   /** The line he is going to run. */
   readonly from:V;readonly goal:V
   /** The heaps he may be in, and in which he is. */
   readonly heaps:readonly V[];readonly den:number
}
export class Floofalot{
   readonly root=new T.Group()
   private readonly whole=new T.Group()
   private readonly torso=new T.Group()
   private readonly head=new T.Group()
   private readonly skirt:T.Mesh
   private readonly visor=new T.Group()
   private readonly lids=new T.Group()
   private readonly dizzy=new T.Group()
   private readonly plume=new T.Group()
   private readonly arms:{shoulder:T.Group;elbow:T.Group}[]=[]
   private readonly legs:Leg[]=[]
   private readonly spear=new T.Group()
   private readonly path:T.Mesh
   private readonly lit={value:0}
   private readonly fog:Clouds
   private puffs=0
   private last=0
   private lean=0
   private reach=0
   private sleep=0
   private zed=0
   constructor(u:Fields){
      const plate=celPaint(u,'vec4 g_=texture(randomField,P.xy*.9+P.z*.6),h_=texture(randomField,P.xz*2.7+P.y);base*=.80+.30*g_.r+.10*h_.g;rim=.40;wrap=.18;add=C*.06*smoothstep(.55,.75,g_.b);'),plain=celPaint(u),floss=flossOf(u)
      plate.side=T.DoubleSide
      const part=(name:string,f:(d:Draft)=>void,m:T.Material=plate)=>{const d=new Draft();f(d);return d.mesh(m,name)}
      // The body: a cuirass with a ridge, and a belt with a big buckle.
      this.torso.position.y=.98
      this.torso.add(part('Cuirass',d=>{
         loft(d,[[-.20,.30,.27],[-.08,.40,.36],[.08,.48,.44],[.26,.52,.47],[.44,.47,.42],[.56,.34,.31],[.62,.22,.21]],rose,{segments:44,steps:4,pigment:(c,a,y)=>c.lerp(new T.Color(cream),.35*smooth(.55,1,Math.cos(a))*smooth(-.1,.3,y)).lerp(new T.Color(deep),.55*smooth(.10,-.18,y))})
         for(const s of [-1,1])sweep(d,[ring(new V(s*.05,.56,.33),.018),ring(new V(s*.16,.36,.45),.022),ring(new V(s*.13,.06,.46),.020)],new T.Color(gold),{sides:9,divisions:16})
         // A swirl on his chest, as on everything in here.
         sweep(d,Array.from({length:30},(_,i)=>{const f=i/29,a=f*TAU*2.1,q=.015+.105*f;return ring(new V(Math.sin(a)*q,.27+Math.cos(a)*q,.492-.25*q*q),.0145)}),new T.Color(cream),{sides:8,divisions:70})
      }),part('Belt',d=>{loft(d,[[-.20,.33,.30],[-.19,.425,.385],[-.07,.435,.395],[-.06,.36,.33]],gold,{segments:44,steps:2});oval(d,new V(0,-.13,.405),.095,.085,.035,0xf6d27c,{segments:24,steps:12});oval(d,new V(0,-.13,.43),.045,.042,.022,0xb48be6,{segments:20,steps:10})}))
      this.skirt=part('Skirts of the armour',d=>{for(let k=0;k<3;k++){const first=d.count,many=216,q0=.34+.02*k,out=.86-.13*k,y0=-.13-.035*k,c=new T.Color(k===1?cream:k?deep:rose),p=new V();for(let j=0;j<=6;j++)for(let i=0;i<=many;i++){const f=j/6,a=i%many/many*TAU,wave=1+.085*f*f*Math.sin(a*12+k*1.6),q=mix(q0,out,f)*wave;d.point(p.set(Math.sin(a)*q,y0-.16*f*f-.05*f+.035*f*Math.cos(a*12+k*1.6),Math.cos(a)*q),c.clone().multiplyScalar(mix(.78,1.05,f)),i/many,f,mix(.7,1,f),0,0)}d.join(first,many,6)}},plate)
      this.torso.add(this.skirt)
      // The head: a helmet like a drop, and a visor that comes up when he has had enough.
      this.head.position.set(0,.74,0);this.torso.add(this.head)
      this.head.add(part('Helmet',d=>{
         oval(d,new V(0,.30,-.02),.415,.42,.41,rose,{segments:44,steps:30,pigment:(c,_a,y)=>c.lerp(new T.Color(cream),.30*smooth(.1,.4,y))})
         loft(d,[[-.10,.30,.30],[-.06,.36,.36],[.0,.37,.37],[.02,.33,.33]],gold,{segments:40,steps:2})
         sweep(d,Array.from({length:15},(_,i)=>{const a=-.9+i/14*3.3;return ring(new V(0,.30+Math.cos(a)*.425,-.02+Math.sin(-a)*.415),.030,.022)}),new T.Color(gold),{sides:10,divisions:36})
      }),part('Face in the helmet',d=>{oval(d,new V(0,.27,.17),.275,.235,.235,0xffdcd0,{segments:34,steps:22})}),part('Edge of the helmet',d=>{sweep(d,Array.from({length:33},(_,i)=>{const a=i/32*TAU;return ring(new V(Math.sin(a)*.285,.275+Math.cos(a)*.225,.305-.06*Math.abs(Math.sin(a))),.032)}),new T.Color(gold),{sides:12,divisions:80})}))
      const face=part('What one sees of him',d=>{for(const e of [-1,1]){
         oval(d,new V(e*.105,.300,.392),.046,.060,.020,ink,{segments:22,steps:14});oval(d,new V(e*.094,.318,.409),.015,.017,.007,0xffffff,{segments:12,steps:8})
         sweep(d,[ring(new V(e*.155,.225,.385),.007),ring(new V(e*.105,.206,.402),.010),ring(new V(e*.055,.222,.405),.007)],new T.Color(0xc07fa0),{sides:7,divisions:10})
         sweep(d,[ring(new V(e*.035,.372,.402),.017),ring(new V(e*.105,.400,.392),.022),ring(new V(e*.180,.425,.360),.013)],new T.Color(deep),{sides:9,divisions:10})
         oval(d,new V(e*.185,.195,.360),.040,.026,.014,0xf58fae,{segments:16,steps:8})}
         oval(d,new V(0,.245,.412),.026,.021,.020,0xf7b7ae,{segments:16,steps:10})
         sweep(d,Array.from({length:7},(_,i)=>{const a=i/6*2-1;return ring(new V(a*.058,.150-.020*a*a,.392),.010)}),new T.Color(ink),{sides:7,divisions:14})
         // His moustache is floss, too.
         for(const e of [-1,1])sweep(d,[ring(new V(e*.012,.200,.415),.022),ring(new V(e*.085,.180,.408),.034),ring(new V(e*.165,.190,.375),.022),ring(new V(e*.205,.235,.345),.008)],new T.Color(0xffc9dc),{sides:12,divisions:14})
      },plain);this.head.add(face)
      this.lids.add(part('Lids',d=>{for(const e of [-1,1])oval(d,new V(e*.105,.302,.396),.054,.068,.022,0xf7c8bc,{segments:22,steps:14})},plain));this.head.add(this.lids)
      this.visor.position.set(0,.36,.02);this.visor.add(part('Visor',d=>{const p=new V(),c=new T.Color(rose),e=new T.Color(cream),k=new T.Color();for(let j=0;j<=10;j++)for(let i=0;i<=40;i++){const a=(i/40-.5)*2.5,b=mix(.62,-.42,j/10),q=.455;k.copy(c).lerp(e,.5*smooth(.40,.5,Math.abs(j/10-.5)));d.point(p.set(Math.sin(a)*Math.cos(b)*q,Math.sin(b)*q-.05,Math.cos(a)*Math.cos(b)*q),k,i/40,j/10,1,0,0)}d.join(0,40,10)}));this.head.add(this.visor)
      const feather=new Draft();heap(feather,[{x:0,y:.10,z:0,r:.15},{x:0,y:.27,z:-.10,r:.17},{x:.03,y:.36,z:-.28,r:.17},{x:-.02,y:.32,z:-.46,r:.15},{x:.02,y:.18,z:-.58,r:.11}],flavours.lilac,{seed:41,from:2});this.plume.position.set(0,.74,-.10);this.plume.scale.setScalar(1.35);this.plume.add(feather.mesh(floss,'Plume'));this.head.add(this.plume)
      for(let i=0;i<5;i++){const s=part('Little star',d=>{const m=d.point(new V(0,0,.012),new T.Color(gold));for(let k=0;k<10;k++){const a=k/10*TAU,q=k%2?.030:.068;d.point(new V(Math.sin(a)*q,Math.cos(a)*q,0),new T.Color(0xffe08a))}for(let k=0;k<10;k++)d.triangle(m,m+1+(k+1)%10,m+1+k)},celPaint(u,'diffuseOnly=1.;add=base*.3;'));(s.material as T.Material).side=T.DoubleSide;this.dizzy.add(s)}
      this.dizzy.position.y=.86;this.head.add(this.dizzy)
      // Arms: a ball on each shoulder, and gauntlets.
      for(const e of [-1,1]){
         const shoulder=new T.Group(),elbow=new T.Group();shoulder.position.set(e*.50,.42,0);elbow.position.y=-.30;shoulder.add(elbow)
         shoulder.add(part('Shoulder',d=>{oval(d,new V(e*.02,.02,0),.185,.165,.185,rose,{segments:30,steps:18});sweep(d,Array.from({length:21},(_,i)=>{const a=i/20*TAU;return ring(new V(e*.02+Math.sin(a)*.175,-.055,Math.cos(a)*.175),.020)}),new T.Color(gold),{sides:9,divisions:40});sweep(d,[ring(new V(0,-.05,0),.088),ring(new V(0,-.18,0),.080),ring(new V(0,-.30,0),.084)],new T.Color(cream),{sides:18,divisions:8})}))
         elbow.add(part('Gauntlet',d=>{oval(d,new V(0,0,0),.105,.105,.105,gold,{segments:22,steps:14});loft(d,[[-.31,.082,.082],[-.25,.090,.090],[-.10,.128,.128],[-.05,.135,.135],[-.04,.09,.09]],rose,{segments:26,steps:3});oval(d,new V(0,-.36,.012),.098,.092,.098,cream,{segments:24,steps:16});oval(d,new V(-e*.075,-.33,.055),.040,.052,.040,cream,{segments:16,steps:10})}))
         this.arms.push({shoulder,elbow});this.torso.add(shoulder)
         // Legs: thin for so much armour, and pointed at the end.
         const hip=new T.Group(),knee=new T.Group();hip.position.set(e*.17,.80,0);knee.position.y=-.36;hip.add(knee)
         hip.add(part('Thigh',d=>{loft(d,[[-.36,.085,.09],[-.2,.115,.12],[0,.135,.14],[.05,.10,.10]],cream,{segments:24,steps:4})}));knee.add(part('Greave',d=>{oval(d,new V(0,0,.03),.105,.11,.105,gold,{segments:22,steps:14});loft(d,[[-.34,.058,.062],[-.26,.075,.08],[-.12,.112,.12],[-.03,.10,.105]],rose,{segments:24,steps:4});sweep(d,[ring(new V(0,-.32,0),.065),ring(new V(0,-.39,.035),.062),ring(new V(0,-.44,.085),.040),ring(new V(0,-.455,.115),.018)],new T.Color(deep),{sides:16,divisions:12});for(const k of [-1,1])sweep(d,[ring(new V(k*.062,-.36,.01),.011),ring(new V(-k*.05,-.27,.07),.011),ring(new V(-k*.08,-.18,0),.011)],new T.Color(gold),{sides:7,divisions:10})}))
         this.legs.push({hip,knee});this.whole.add(hip)
      }
      // The lance, a candy cane drawn out to a point, with a guard of gold. It lies along z from his fist.
      const cane=new Draft();sweep(cane,[-.55,-.2,.1,.8,1.6,2.3,2.62].map((z,i)=>ring(new V(0,0,z),[.045,.055,.095,.085,.062,.034,.006][i])),new T.Color(0xe0446a),{sides:20,divisions:40})
      this.spear.add(cane.mesh(barleyOf(u,1.5),'Lance'),part('Guard of the lance',d=>{const first=d.count,p=new V();for(let j=0;j<=6;j++)for(let i=0;i<=32;i++){const f=j/6,a=i/32*TAU,q=mix(.06,.24,f);d.point(p.set(Math.sin(a)*q,Math.cos(a)*q,.30-.20*f*f),new T.Color(gold).multiplyScalar(mix(.8,1.1,f)),i/32,f,1,0,0)}d.join(first,32,6);oval(d,new V(0,0,-.58),.075,.075,.075,0xb48be6,{segments:20,steps:12})}))
      this.arms[0].elbow.add(this.spear);this.spear.position.set(0,-.36,.02)
      this.whole.add(this.torso);this.root.add(this.whole);this.root.name='Sir Floofalot'
      this.root.traverse(o=>{o.userData.noClip=true})
      // Where he is going to run.
      const g=new T.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2).translate(0,0,.5)
      this.path=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...u,lit:this.lit},transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 q;void main(){q=vec2(position.x*2.,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
         fragmentShader:'uniform float lit,t;varying vec2 q;void main(){float e=smoothstep(1.,.86,abs(q.x)),line=smoothstep(.72,.80,abs(q.x))*e,chev=smoothstep(.35,.5,fract(q.y*7.-t*2.4+abs(q.x)*.5))*.5;gl_FragColor=vec4(mix(vec3(1.,.45,.55),vec3(1.,.85,.6),line),(line*.8+chev*e*.55)*lit*smoothstep(0.,.06,q.y)*smoothstep(1.,.94,q.y));}'}))
      this.path.name='Where he will run';this.path.renderOrder=24;this.path.userData.noShade=this.path.userData.noClip=this.path.userData.noMirror=true
      this.fog=new Clouds(u,150,'Fog of floss');this.fog.mesh.userData.noShade=this.fog.mesh.userData.noClip=this.fog.mesh.userData.noMirror=true
   }
   get extras(){return [this.path,this.fog.mesh] as const}
   render(k:FloofSeen,t:number,rain:number){
      const dt=clamp(t-this.last,0,.1);this.last=t
      const {root,whole,torso,head,visor,lids,dizzy,plume,arms,legs,spear,path}=this,ph=k.phase,f=k.f,awake=k.awake
      root.visible=k.up>.02&&k.hidden<.98;root.position.copy(k.p);root.rotation.y=k.yaw;const dance=ph==='dance'||ph==='friend'&&!!k.dancing||ph==='reel',run=ph==='charge',stuck=ph==='stuck',aim=ph==='aim'
      const toes=dance?1:ph==='bow'?.2:.35,breath=Math.sin(t*2)*.012,hide=k.hidden
      root.scale.setScalar(1.18*(1-.35*hide))
      this.lean=damp(this.lean,run?.44:stuck?.50:aim?-.16:ph==='bow'?.62*Math.sin(Math.PI*f):0,9,dt);this.reach=damp(this.reach,aim||run||stuck?1:ph==='dance'?.75:0,8,dt);this.sleep=damp(this.sleep,ph==='friend'&&!k.dancing?.35:k.yawn*.8,4,dt)
      whole.position.y=.022+.03*toes+breath+(run?.05*Math.abs(Math.sin(k.stride)):0)+(stuck?.02*Math.sin(t*26):0);torso.rotation.set(this.lean,stuck?.12*Math.sin(t*13):0,dance?.05*Math.sin(t*3):0)
      head.rotation.set(-this.lean*.75+(k.yawn>.4?-.18*Math.sin(t*1.7):0),0,.04*Math.sin(t*1.4)+(stuck?.16*Math.sin(t*9):0))
      // The visor comes down when it gets serious, and flies up when something has gone wrong.
      const shut=(ph==='aim'||run||ph==='turn')?1:0;visor.rotation.x=damp(visor.rotation.x,shut?.10:-1.35-(stuck?.12*Math.sin(t*20)*Math.max(0,1-k.age*2):0),shut?14:9,dt)
      const drowsy=clamp(this.sleep+(awake?.15:.0)),wink=(t*.27)%1<.035?1:0;lids.position.y=mix(.085,0,Math.max(wink,drowsy));lids.scale.y=1;lids.visible=Math.max(wink,drowsy)>.05
      dizzy.visible=stuck||ph==='reel';if(dizzy.visible)dizzy.children.forEach((s,i)=>{const a=i/5*TAU+t*3.2;s.position.set(Math.sin(a)*.44,.05*Math.sin(a*2+t*4),Math.cos(a)*.44);s.rotation.y=a})
      plume.rotation.set(-.12-.30*(run?1:0)+.07*Math.sin(t*3.1),0,.06*Math.sin(t*2.3))
      this.skirt.rotation.y=.12*Math.sin(t*2);this.skirt.scale.set(1+(dance?.14:0),1-(dance?.35:0),1+(dance?.14:0))
      // Two arms: the one with the lance, and the one that knows it is dancing.
      const [a,b]=arms,r=this.reach,up=awake?1:0
      a.shoulder.rotation.set(mix(-.35,-1.30,r)*(1-up)+up*(k.dancing?-2.5:-.2),0,mix(-.30,-.18,r)*(1-up)-up*(k.dancing?.75:.35));a.elbow.rotation.set(mix(-.55,-.12,r)*(1-up)-.5*up,0,0)
      spear.rotation.set(-(a.shoulder.rotation.x+a.elbow.rotation.x)-this.lean*(run||stuck?1:0)-mix(1.05,.02,r)+(stuck?.06*Math.sin(t*24)+.10:0),0,0);spear.visible=!awake
      b.shoulder.rotation.set(dance?-2.55:run?.7:-.25+breath*4,0,dance?.62:k.dancing?.75:.42);b.elbow.rotation.set(dance?-.55:-.65,0,0)
      legs.forEach((l,i)=>{
         const s=run||ph==='turn'?Math.sin(k.stride+i*Math.PI)*.85:0
         // One leg stands, and the other is drawn up with its toes at the knee.
         const passe=dance&&i===1?1:0;l.hip.rotation.x=damp(l.hip.rotation.x,passe?-.95:-s-.05,14,dt);l.hip.rotation.z=damp(l.hip.rotation.z,passe?.55:(i?1:-1)*.05,10,dt);l.knee.rotation.x=damp(l.knee.rotation.x,passe?1.55:Math.max(0,s)*.9+.06,14,dt)
      })
      // ---------------------------------------------------------- the line, and the fog
      this.lit.value=damp(this.lit.value,aim?.35+.65*smooth(0,.7,f):0,aim?10:16,dt);path.visible=this.lit.value>.02
      if(path.visible){path.position.set(k.p.x,k.p.y+.035,k.p.z);path.rotation.y=f<.66||!aim?k.yaw:Math.atan2(k.goal.x-k.from.x,k.goal.z-k.from.z);path.scale.set(1.5,1,f<.66?8:Math.hypot(k.goal.x-k.from.x,k.goal.z-k.from.z)+.8)}
      if(ph==='fog'){
         for(this.puffs+=dt*(rain>.3?12:62);this.puffs>=1;this.puffs--){const i=Math.floor(t*97)%4,q=k.heaps[i],w=t*61;this.fog.puff(t,q.x+Math.sin(w)*.9,q.y+.35+.5*Math.abs(Math.sin(w*1.7)),q.z+Math.cos(w)*.9,1.0+.5*Math.sin(w*.7),.12,.12,.0,.16,2.1,rain>.3?.4:1.0,[0xf0a6c2,0xdcb8e8,0xfbd3dc,0xf7e6ea][Math.floor(t*53)%4])}
         // Only where he really is, somebody yawns.
         this.zed-=dt;if(this.zed<0&&f>.3&&f<.85){this.zed=.28;const q=k.heaps[k.den];this.fog.puff(t,q.x+.2*Math.sin(t*9),q.y+1.5,q.z,.24,.3,.7,.0,.5,1.3,.95,0xfff2b0)}
      }
      void head
   }
}
