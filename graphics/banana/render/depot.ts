import * as T from 'three'
import {V,TAU,clamp,damp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {celPaint} from '../../src/cast/paint'
import {LIVE} from '../../src/render/shadow'
import {material} from '../../src/render/surface'
import {container} from '../../berry/render/court'
import {heart} from '../../src/environment/treasure'
import {Bannamageddon} from '../actors/banno'
import {Patrol} from '../actors/patrol'
import {Banana,Peels} from '../game/patrol'
import {orders,tall,wide,type Depot} from '../game/depot'
import {nose} from '../game/banno'
import type {Run} from '../game/run'
import {emblem} from '../stage/crests'
import {depot,gates,inner,loge,outer,portal,vents,west} from '../stage/depot'
import {Kit} from '../stage/kit'
import {on} from '../stage/roundhouse'
import {Smith,at,brass,ink} from '../stage/smith'
import type {Foundry} from './foundry'
import {filmOf} from './paints'
import type {Realm} from './realm'
import {draught} from './roofs'
import {Clouds,steam} from '../../src/render/steam'

// Everything in the Shipping Hall that is not made of stone: him, his parcels
// and his cables, the ring in the floor, the doors, and what comes up through
// the grates.
const ground=depot.y,mid=at(depot.x,depot.n,ground)
export const doorInks=[0xb5452f,0x6b4a72,0x2f7f78,0xa8324a,0x5f7f3a]
// The ring is made of slats, like the belts, and it is as old as they are.
const ringPaint=/*glsl*/`
   float r=patchUV.x,g=patchUV.y-turned,k=g*22.918312,id=floor(k),f=k-id,soft=fwidth(r)*.55+.001,away=distance(cameraPosition,P);
   float dice=fract(sin(id*17.13)*913.7),mid_=r-9.2;
   vec4 slow=texture(randomField,vec2(r*.06,g*.9)),fine=texture(randomField,vec2(r*.31+dice*7.,f*.07+dice*3.));vec3 stroke=brush(vec2(r*.16,g*2.1))*detail;
   vec3 wood_=mix(vec3(.300,.190,.110),vec3(.420,.265,.150),dice)*(.74+.52*fine.g+.34*stroke.x),coat_=mix(vec3(.080,.235,.220),vec3(.120,.310,.275),dice)*(.74+.36*fine.g+.40*stroke.x);
   base=mix(coat_,wood_,smoothstep(.47,.62,slow.g*.36+fine.r*.34+slow.b*.18+.16*exp(-sq(mid_*1.3-.6)))*.92);
   float gap=(1.-smoothstep(.012,.030+soft,min(f,1.-f)*r*.0436))*min(1.,.03/(soft+.01));
   base*=1.-.62*gap;
   // Arrows as long as a man, and a pale line on either side.
   float seg=g/.5235988,s=(fract(seg)-.5)*.5235988*9.2,head=abs(mid_)-(1.28-(s+.25)*1.25),shaft=max(abs(mid_)-.42,abs(s+1.05)-.92);
   float arrow=max(step(-.25,s)*step(s,.78)*(1.-smoothstep(-soft,soft,head)),1.-smoothstep(-soft,soft,shaft)),rail_=1.-smoothstep(.045,.045+soft,abs(abs(mid_)-2.42));
   float worn=smoothstep(.40,.62,slow.g*.4+fine.r*.4+slow.b*.2);
   base=mix(base,vec3(.74,.50,.15)*(.74+.42*fine.g+.3*stroke.x),max(arrow,rail_*.8)*(1.-.55*worn));
   // Studs of brass at the ends of every slat.
   vec2 q=vec2(abs(mid_)-2.76,(f-.5)*r*.0436);float stud=1.-smoothstep(.040,.040+soft,length(q));base=mix(base,vec3(.62,.42,.14)*(1.1-6.*q.x),stud*smoothstep(30.,14.,away));
   n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.10*detail);ao=A.x*mix(.72,1.,smoothstep(0.,.10,min(r-6.24,12.16-r)));rough=.9;rim=.07;
`
// Boxes for hats, as big as a barrel. Paper with a pattern, and a ribbon.
const paper=/*glsl*/`
   float wall_=step(.5,A.y)*step(A.y,1.5),lid_=step(1.5,A.y);
   vec3 g=brush(patchUV*vec2(.9,.7)+A.z)*detail;base*=.88+.24*g.r;
   if(A.y>.5){
      vec2 q=lid_>.5?patchUV:patchUV;float soft=fwidth(q.x)+fwidth(q.y),m=0.;
      #if KIND==0
      m=smoothstep(-soft,soft,sin(q.x*12.566)*.08);
      #elif KIND==1
      vec2 k=q*3.2;k.x+=.5*mod(floor(k.y),2.);m=1.-smoothstep(.24,.24+soft*3.2,length(fract(k)-.5));
      #elif KIND==2
      m=smoothstep(-soft,soft,abs(fract(q.y*2.2+abs(fract(q.x*1.6)-.5)*.9)-.5)*.45-.11);
      #else
      vec2 k=q*2.3;vec2 c=floor(k),z=fract(k)-.5;float a=atan(z.x,z.y)+c.x*2.1+c.y;m=1.-smoothstep(.0,soft*2.3,length(z)-.21*(1.+.38*cos(5.*a)));
      #endif
      base=mix(base,base*tint_,m*.92);
   }
   ao=A.x;wrap=.16;rim=.20;spice=.16;
`
const kinds=[{base:0xf1dfb4,tint:[.86,.42,.30],bow:0x2f7f78},{base:0x3d8d84,tint:[1.9,1.45,1.3],bow:0xe9b04a},{base:0xe9b04a,tint:[.92,.62,.42],bow:0xc8442f},{base:0xb9503a,tint:[1.35,2.1,2.0],bow:0xf1dfb4}] as const
function parcel(kind:number){
   const b=new Draft(),{base,bow}=kinds[kind],R=wide-.06,H=tall,n=44,c=ink(base),red=ink(bow),k=b.count
   // The box, and its lid with a soft edge.
   const side:[number,number,number][]=[[R-.04,0,.55],[R,.04,.7],[R+.005,.3,.95],[R,H-.36,.9],[R,H-.33,.6]];for(const [r,y,ao] of side)for(let i=0;i<=n;i++){const a=i/n*TAU;b.point(new V(Math.sin(a)*r,y,Math.cos(a)*r),c,i/n*5,y,ao,1,kind)}
   b.join(k,n,side.length-1)
   const l=b.count,lid:[number,number,number][]=[[wide-.02,H-.36,.7],[wide,H-.33,.85],[wide+.005,H-.05,1],[wide-.02,H-.012,1],[wide-.07,H,1]];for(const [r,y,ao] of lid)for(let i=0;i<=n;i++){const a=i/n*TAU;b.point(new V(Math.sin(a)*r,y,Math.cos(a)*r),ink(base).clone().multiplyScalar(1.05),i/n*5,y,ao,1,kind)}
   b.join(l,n,lid.length-1)
   const t=b.count;for(let j=0;j<=3;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,r=(wide-.07)*(1-j/3)+.001;b.point(new V(Math.sin(a)*r,H+.012*j/3,Math.cos(a)*r),ink(base).clone().multiplyScalar(1.05),Math.sin(a)*r,Math.cos(a)*r,1,2,kind)}
   b.join(t,n,3)
   // Two ribbons cross on it, and end in a bow with four loops.
   for(const g of [0,1,2,3]){const a=g*TAU/4,q=(r:number,y:number)=>new V(Math.sin(a)*r,y,Math.cos(a)*r);sweep(b,[q(R-.04,.0),q(R+.022,.05),q(R+.026,H-.40),q(wide+.024,H-.35),q(wide+.024,H-.06),q(wide-.06,H+.018),q(.5,H+.028),q(.02,H+.034)].map(p=>hoop(p,.012,.105)),red,{sides:8,divisions:24,initial:new V(Math.sin(a),.2,Math.cos(a))})}
   for(let i=0;i<4;i++){const a=i*TAU/4+.78,d=new V(Math.sin(a),0,Math.cos(a)),q=(r:number,y:number)=>d.clone().multiplyScalar(r).setY(H+y);sweep(b,[q(.02,.05),q(.18,.20),q(.36,.24),q(.43,.13),q(.30,.05),q(.04,.05)].map((p,j)=>hoop(p,.018,[.03,.085,.10,.095,.075,.03][j])),red,{sides:8,divisions:20,level:true})}
   oval(b,new V(0,H+.08,0),.085,.065,.085,red,{segments:12,steps:7})
   return b.geometry()
}
const papers=(u:Foundry['u'],kind:number)=>{const m=celPaint(u,paper.replace('tint_',`vec3(${kinds[kind].tint.map(v=>v.toFixed(2)).join()})`));m.defines={...m.defines,KIND:kind};return m}
// Where the next one is going to land. It grows darker, and it has a rim.
const landing=/*glsl*/`
   float r=length(patchUV),a=atan(patchUV.x,patchUV.y),f=A.y,px=fwidth(r)+.004;
   float dark=smoothstep(.98,.40,r)*mix(.16,.62,f),dash=smoothstep(-.2,.2,sin(a*8.+t*3.))*(1.-smoothstep(.045,.045+px,abs(r-mix(1.42,1.,f)))),full=(1.-smoothstep(.03,.03+px,abs(r-1.)));
   base=mix(vec3(.02,.012,.02),vec3(.86,.30,.12),max(dash,full*.7));add=vec3(.95,.34,.10)*max(dash,full*.6)*(.25+.35*f);rim=0.;
   glassy=max(dark,max(dash,full*.6)*.88)*smoothstep(0.,.08,f)*step(f,.999);
`
// The line he is going to drive along, painted by his own lamps.
const warning=/*glsl*/`
   float x=patchUV.x,y=patchUV.y*reach_,soft=fwidth(y)*.7+.01,c=fract((y+abs(x)*.85)/1.9-t*1.7),chev=smoothstep(.10-soft*.3,.10+soft*.3,c)*smoothstep(.46+soft*.3,.46-soft*.3,c)*step(abs(x),.80);
   float edge=1.-smoothstep(.030,.030+fwidth(x),abs(abs(x)-.93)),worn=.72+.4*texture(randomField,P.xz*.6).g;
   float mark=max(chev*.75,edge)*smoothstep(1.6,3.,y)*smoothstep(0.,1.2,reach_-y)*worn;
   base=mix(vec3(.62,.36,.08),vec3(.78,.14,.05),hot);add=base*(.35+.75*hot);rim=0.;glassy=mark*show*mix(.62,.88,hot);
`
const dusting=/*glsl*/`
   float r=length(patchUV),a=texture(randomField,P.xz*.083).g,b=texture(randomField,P.xz*.33).r,c=texture(randomField,P.xz*1.7).g;
   float edge=smoothstep(0.,.16,much-r+.55*(a-.5)+.24*(b-.5));
   base=vec3(.80,.745,.62)*(.86+.24*c+.12*b);rim=0.;glassy=edge*(.62+.36*b+.2*c)*step(.01,much);
`
// What lies behind a door: the way there, on a good day.
const vista=/*glsl*/`
   float h=patchUV.y,x=patchUV.x,w=A.y*8.;vec3 st=brush(vec2(x*.5+w,h*.9))*detail;
   vec3 sky_=mix(vec3(1.18,1.02,.74),vec3(.50,.80,.98),smoothstep(.30,.95,h+.08*st.x));sky_=mix(sky_,vec3(1.2,1.12,.98),smoothstep(.56,.64,texture(randomField,vec2(x*.23+w*.31,h*.34)).g)*.75);
   vec3 sea=mix(vec3(.20,.58,.62),vec3(.60,.90,.82),smoothstep(.10,.33,h)+.3*(st.x-.3));sky_=mix(sea,sky_,smoothstep(.325,.340,h));
   // One silhouette each: a round hill, a mountain that smokes, sails, a tree in bloom, vines.
   float d=1.;vec2 q=vec2(x,h-.33);
   if(w<.5)d=q.y-.30*exp(-q.x*q.x*2.2)-.05*sin(q.x*9.);
   else if(w<1.5)d=q.y-.46*max(0.,1.-abs(q.x)*1.15)*step(abs(q.x)*8.7,8.)+.10*smoothstep(.14,.0,abs(q.x));
   else if(w<2.5)d=min(max(abs(q.x+.35)*1.7+q.y-.36,-q.x-.36),max(abs(q.x-.4)*1.9+q.y-.24,-q.x+.36));
   else if(w<3.5)d=min(length(q-vec2(0.,.33))-.24-.03*sin(atan(q.x,q.y-.33)*9.),max(abs(q.x)-.045,q.y-.3));
   else d=q.y-.12-.05*sin(q.x*7.)-.10*abs(sin(q.x*13.+1.));
   vec3 land=w<.5?vec3(.36,.62,.30):w<1.5?vec3(.46,.30,.42):w<2.5?vec3(.98,.93,.80):w<3.5?vec3(1.05,.55,.62):vec3(.36,.52,.26);
   sky_=mix(sky_,land*(.86+.3*st.x),(1.-smoothstep(-.006,.006,d))*step(.328,h));
   sky_=mix(sky_,vec3(.96,.82,.56)*(.86+.3*st.y),smoothstep(.10,.08,h+.03*sin(x*5.+w)));
   base=vec3(0.);rim=0.;add=sky_*mix(.40,1.22,day)*(.35+.65*open_);
`
// Light that falls in where a door is open, on the floor and in the dust.
const daylight=/*glsl*/`
   float w=A.y*8.,on_=0.;for(int i=0;i<5;i++)if(abs(float(i)-w)<.5)on_=doors[i];
   float side=1.-abs(patchUV.x),f=patchUV.y;base=vec3(0.);rim=0.;add=mix(vec3(.55,.62,.80),vec3(1.30,1.02,.62),day);
   glassy=on_*smoothstep(0.,.42,side)*pow(1.-f,1.4)*(.34+.16*texture(randomField,P.xz*.21+t*.01).g);
`
const lampGlass=/*glsl*/`
   float w=A.y*8.,on_=0.;for(int i=0;i<5;i++)if(abs(float(i)-w)<.5)on_=doors[i];
   vec3 c_=mix(vec3(.98,.16,.07),vec3(.20,.92,.40),smoothstep(.3,.6,on_));base=c_*.3;add=c_*(.75+.8*on_)*(1.-.35*day);rim=.2;ao=1.;
`
function sack(){
   const b=new Draft();loft(b,[[0,.02,.02],[.0,.34,.25],[.06,.42,.31],[.28,.44,.34],[.55,.37,.28],[.70,.24,.18],[.76,.13,.11],[.82,.16,.13],[.92,.24,.17],[.93,.16,.11],[.84,.05,.05]],0xdcc79c,{segments:22,steps:2,deform:(p,a,y)=>{const k=1+.05*Math.sin(a*3+y*7)+.03*Math.sin(a*7);p.x*=k;p.z*=k},pigment:(c,a,y)=>{if(y>.3&&y<.5&&Math.abs(a)<.7)c.setHex(0xb5452f);else if(y>.8)c.multiplyScalar(1.08)}})
   sweep(b,Array.from({length:13},(_,i)=>hoop(new V(Math.sin(i/12*TAU)*.145,.76,Math.cos(i/12*TAU)*.12),.026)),ink(0xa8743c),{sides:6,divisions:20});return b
}
function loaf(){const b=new Draft();oval(b,new V(),.34,.11,.12,0xc98a3e,{segments:16,steps:10,pigment:(c,a,y)=>{if(y>.02&&Math.abs(Math.sin(a*2))<.3)c.setHex(0xf0cf92)}});return b}

export class DepotArt{
   readonly root=new T.Group()
   readonly king:Bannamageddon
   readonly clouds:Clouds
   private turned={value:0};private doors={value:new Float32Array(5)};private open=Array.from({length:5},()=>({value:0}))
   private leaves:T.Group[][]
   private packs:T.InstancedMesh[];private crests:T.Group[]
   private marks:T.InstancedMesh;private progress:T.InstancedBufferAttribute
   private lane:T.Mesh;private long={value:1};private show={value:0};private hot={value:0}
   private flour:T.Mesh;private much={value:0};private sacks:T.InstancedMesh;private bread:T.InstancedMesh
   private blow={value:new Float32Array(6)};private puffs={value:new Float32Array(3)}
   private prize:ReturnType<typeof container>;private drop:T.Mesh
   private crowd:Banana[];private patrol:Patrol
   private pose=new T.Object3D();private was=-1;private burst=new Set<number>();private heap=false
   readonly hall:Depot
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,m=realm.stuffs,{root}=this,hall=this.hall=run.trail.depot
      root.name='The Shipping Hall at work'
      const live=<O extends T.Object3D>(q:O)=>{root.add(q);shades.register(q,LIVE);return q}
      const many=(b:T.BufferGeometry,p:T.Material,n:number,name:string,shade=true)=>{const o=new T.InstancedMesh(b,p,n);o.name=name;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);if(shade)live(o);else{o.userData.noShade=true;root.add(o)}return o}
      const quiet=(o:T.Mesh,order=0)=>{o.userData.noShade=true;o.renderOrder=order;root.add(o);return o}
      this.clouds=new Clouds(u,260,'Flour, dust and smoke');root.add(this.clouds.mesh)
      this.king=new Bannamageddon(u,hall,this.clouds);live(this.king.root)
      // ------------------------------------------------------------- the ring
      {
         const b=new Draft(),n=120;for(let j=0;j<=4;j++)for(let i=0;i<=n;i++){const r=mix(inner+.09,outer-.09,j/4),a=i/n*TAU;b.point(on(a,r,ground-.004),ink(0xffffff),r,a,1)}
         b.join(0,n,4);const p=material(u,ringPaint,{turned:this.turned});p.fragmentShader='uniform float turned;\n'+p.fragmentShader;quiet(b.mesh(p,'The ring that turns'))
      }
      // ------------------------------------------------------------ the parcels
      this.packs=kinds.map((_,i)=>many(parcel(i),papers(u,i),12,'Parcels '+i))
      this.crests=orders.map((o,i)=>{
         const s=new Smith(2200+i),R=wide-.055,H=tall
         for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2].map(v=>v+Math.PI/4)){const f=(x:number,y:number,z:number)=>new V(Math.sin(a+x/R)*(R+z),.47+y,Math.cos(a+x/R)*(R+z)),k=s.count,n=26;s.point(f(0,0,.03),ink(0xfff3d2));for(let q=0;q<=n;q++)s.point(f(Math.sin(q/n*TAU)*.36,Math.cos(q/n*TAU)*.36,.03),ink(0xfff3d2));for(let q=0;q<n;q++)s.triangle(k,k+2+q,k+1+q);sweep(s,Array.from({length:19},(_,q)=>hoop(f(Math.sin(q/18*TAU)*.36,Math.cos(q/18*TAU)*.36,.03),.026)),ink(doorInks[o.door]),{sides:7,divisions:30});emblem(s,o.door,(x,y,z)=>f(x,y,z+.045),.25)}
         void H;const g_=new T.Group();g_.add(s.mesh(m.enamel,'Order '+o.name));return live(g_)
      })
      const disc=new Draft();{const n=40,r=1.5;disc.point(new V(),ink(0xffffff));for(let i=0;i<=n;i++)disc.point(new V(Math.sin(i/n*TAU)*r,0,Math.cos(i/n*TAU)*r),ink(0xffffff),Math.sin(i/n*TAU)*r,Math.cos(i/n*TAU)*r);for(let i=0;i<n;i++)disc.triangle(0,1+i,2+i)}
      const plain=disc.geometry();this.progress=new T.InstancedBufferAttribute(new Float32Array(12),1);this.progress.setUsage(T.DynamicDrawUsage);plain.setAttribute('prog',this.progress)
      const shadow=filmOf(u,landing);shadow.vertexShader='attribute float prog;\n'+shadow.vertexShader.replace('A=mask;','A=vec3(1.,prog,0.);');this.marks=many(plain,shadow,12,'Where they are going to land',false);this.marks.renderOrder=6
      // --------------------------------------------------------------- his line
      {const b=new Draft();for(let j=0;j<=12;j++)for(const x of [-1,1])b.point(new V(x,0,j/12),ink(0xffffff),x,j/12);b.join(0,1,12,true);const p=filmOf(u,warning,{reach_:this.long,show:this.show,hot:this.hot},'uniform float reach_,show,hot;');p.side=T.DoubleSide;this.lane=quiet(b.mesh(p,'The way he is going to drive'),5);this.lane.frustumCulled=false}
      this.flour=quiet(disc.mesh(filmOf(u,dusting,{much:this.much},'uniform float much;'),'Flour on the floor'),4);this.flour.position.copy(mid).setY(ground+.012);this.flour.scale.setScalar(3.6)
      this.sacks=many(sack().geometry(),celPaint(u,'vec3 g=brush(patchUV*2.);base*=.88+.24*g.r;wrap=.3;rim=.18;'),18,'Sacks of flour');this.bread=many(loaf().geometry(),celPaint(u,'vec3 g=brush(patchUV*2.);base*=.88+.24*g.r;wrap=.2;rim=.2;'),12,'Loaves')
      // --------------------------------------------------------------- the doors
      this.leaves=gates.map((o,i)=>[-1,1].map(s=>{
         const k=new Kit(2300+i*2+(s>0?1:0),'door '+i),R=depot.r+depot.wall+.30,n=5,w=portal.half/n,top=(v:number)=>portal.spring+(portal.top-portal.spring)*Math.sqrt(Math.max(0,1-(v/portal.half)**2)),f=(v:number,y:number,q:number)=>on(s*v/R,R-q,y)
         for(let j=0;j<n;j++){const a=j*w,e=(j+1)*w+.004,tone=ink(doorInks[i]).clone().multiplyScalar(k.dice(.86,1.08)),c=k.enamel.count,cols=[[a,.0],[a+.02,.06],[a+.08,.085],[(a+e)/2,.09],[e-.08,.085],[e-.02,.06],[e,0]];for(let y=0;y<=8;y++)for(const [v,q] of cols)k.enamel.point(f(v,mix(ground+.03,top(v)+.12,y/8),q),tone,v,y,y?1:.6,0,0);k.enamel.join(c,cols.length-1,8,s<0)}
         for(const y of [ground+.55,ground+2.5])sweep(k.iron,[.05,.6,1.2,1.8,2.4].map(v=>hoop(f(v,y,.12),.035,.085)),ink(0x4b3a32),{sides:7,divisions:8,length:1});for(const y of [ground+.55,ground+2.5])for(const v of [.25,.75,1.25,1.75,2.25])oval(k.brass,f(v,y,.16),.035,.035,.035,brass,{segments:8,steps:5})
         {const c=(a:number,r:number,q:number)=>f(1.22+Math.cos(a)*r,ground+3.35+Math.sin(a)*r,q);sweep(k.brass,Array.from({length:25},(_,q)=>hoop(c(q/24*TAU,.42,.11),.055)),ink(brass),{sides:8,divisions:36,length:1});const z=k.pane.count;k.pane.point(f(1.22,ground+3.35,.115),ink(0xffffff),0,0,.4,1,0);for(let q=0;q<=20;q++)k.pane.point(c(q/20*TAU,.40,.115),ink(0xffffff),0,0,.4,1,0);for(let q=0;q<20;q++)k.pane.triangle(z,z+1+q,z+2+q)}
         const g_=new T.Group(),turn=new T.Group();turn.position.copy(mid).setY(0);const body=k.build(m);body.position.copy(mid).setY(0).negate();turn.add(body);g_.add(turn);root.add(g_);turn.rotation.y=-o.g;return turn
      }))
      gates.forEach((o,i)=>{
         const b=new Draft(),n=8;for(let j=0;j<=1;j++)for(let q=0;q<=n;q++){const u_=(q/n*2-1)*2.7;b.point(on(o.g+u_/24,24.05,ground+j*5.6),ink(0xffffff),u_/2.7,j,1,i/8,0)}b.join(0,n,1,true);const p=material(u,vista,{open_:this.open[i]});p.side=T.DoubleSide;p.fragmentShader='uniform float open_;\n'+p.fragmentShader;quiet(b.mesh(p,'What lies behind door '+i))
      })
      {
         // The light that comes in, on the floor before each door.
         const b=new Draft(),c=new Draft();gates.forEach((o,i)=>{const k=b.count;for(let j=0;j<=6;j++)for(let q=0;q<=4;q++){const f=j/6,r=mix(depot.r+1.6,depot.r-8.5,f),u_=(q/4*2-1)*mix(2.4,3.4,f);b.point(on(o.g+u_/r,r,ground+.022),ink(0xffffff),q/4*2-1,f,1,i/8,0)}b.join(k,4,6);for(const s of [-1,1]){const p=on(o.g+s*1.38/depot.r,depot.r-.22,portal.top+.98);oval(c,p,.15,.17,.15,0xffffff,{segments:14,steps:8,mask:()=>[1,i/8,0]})}})
         const p=filmOf(u,daylight,{doors:this.doors},'uniform float doors[5];');p.side=T.DoubleSide;quiet(b.mesh(p,'Daylight through the doors'),7);const l=material(u,lampGlass,{doors:this.doors});l.fragmentShader='uniform float doors[5];\n'+l.fragmentShader;quiet(c.mesh(l,'Red or green'))
         const k=new Kit(2400,'signals');gates.forEach(o=>{for(const s of [-1,1]){const q=(r:number,y:number)=>on(o.g+s*1.38/depot.r,r,y);sweep(k.brass,[hoop(q(depot.r,portal.top+.98),.20),hoop(q(depot.r-.10,portal.top+.98),.21),hoop(q(depot.r-.14,portal.top+.98),.19)],ink(brass),{sides:16,divisions:3,length:1});sweep(k.brass,[q(depot.r-.12,portal.top+1.20),q(depot.r-.34,portal.top+1.24),q(depot.r-.44,portal.top+1.12)].map(p_=>hoop(p_,.022,.17)),ink(0x5d4636),{sides:7,divisions:8,length:1})}});root.add(k.build(m))
      }
      // ------------------------------------------------- air that is let out
      {
         const d=new Draft(),white=ink(0xffffff);vents.forEach((f,i)=>{for(const [k,rr] of [.42,.74,1].entries()){const first=d.count,n=20,rows=14,h=f.top+1.2-f.y;for(let j=0;j<=rows;j++)for(let a=0;a<=n;a++){const g_=a/n*TAU,v=j/rows,r=f.r*rr*(1+.10*Math.sin(v*5+k*2+i));d.point(at(f.x+Math.sin(g_)*r,f.n+Math.cos(g_)*r,f.y+h*v),white,a/n*3+k*.37,h*v,1,v,i/8)}d.join(first,n,rows)}})
         const p=filmOf(u,draught.replace('*parting()',''),{blow:this.blow},'uniform float blow[6];');p.side=T.DoubleSide;quiet(d.mesh(p,'Warm air'),19);root.add(steam(u,vents.map(f=>({at:at(f.x,f.n,f.y+.2),rise:f.top-f.y,size:.95,puffs:12,pace:.30,power:.20,ink:0xfff2da})),'Breath of the grates',this.puffs))
      }
      // -------------------------------------------------------- hearts and people
      this.prize=container(u,run);root.add(this.prize.root);shades.register(this.prize.root,LIVE)
      this.drop=new T.Mesh(heart(),celPaint(u,'add=base*.51+vec3(.149,.025,.016);rim=.197;'));this.drop.scale.setScalar(1.7);live(this.drop)
      this.crowd=Array.from({length:10},(_,i)=>{const a=west+.52+i*(TAU-1.04)/9,p=on(a,loge.r+.95,loge.y);const b=new Banana({id:'crowd'+i,area:5,from:p,to:p.clone().add(new V(.01,0,0))},0);b.yaw=Math.atan2(mid.x-p.x,mid.z-p.z);b.armed=0;return b})
      this.patrol=new Patrol(u,this.crowd,new Peels(run));live(this.patrol.root)
      shades.register(realm.doors,LIVE)
   }
   private set(m:T.InstancedMesh,i:number){this.pose.updateMatrix();m.setMatrixAt(i,this.pose.matrix)}
   render(t:number){
      const {g,hall,run,pose}=this,{king:j}=hall,bank=g.u,now=run.t,dt=clamp(t-this.was,0,.05);this.was=t
      // The doors of the gate swing into the vault.
      const e=smooth(0,1,hall.open);this.realm.gate.doors.forEach((d,i)=>{d.rotation.y=(i?-1:1)*1.52*e})
      g.dusk=hall.dusk
      const shown=g.sees.depot;this.root.visible=shown
      const seek=bank.seek.value as T.Vector4
      seek.w=0
      if(!shown)return
      this.king.render(t,now)
      // ------------------------------------------------------- his two lamps
      if(j.dark&&j.act!=='dazed'){
         const a=j.yaw+(j.act==='search'?j.gaze:0);seek.set(j.p.x+Math.sin(j.yaw)*.9,j.p.z+Math.cos(j.yaw)*.9,j.p.y,hall.dusk*(j.act==='notice'?1.5:1));(bank.seekWay.value as T.Vector4).set(Math.sin(a),Math.cos(a),12.5,.40)
         let k=0;for(const b of hall.boxes)if(b.state==='lie'&&k<8)(bank.cover.value as V[])[k++].set(b.p.x,b.p.z,wide);for(;k<8;k++)(bank.cover.value as V[])[k].z=-1
      }
      this.turned.value=hall.turned
      // -------------------------------------------------------------- parcels
      const counts=[0,0,0,0];let marks=0;for(const c of this.crests)c.visible=false
      for(const b of hall.boxes){
         if(b.state!=='burst')this.burst.delete(b.id)
         if(b.state==='none')continue
         if(b.state==='mark'||b.state==='fall'){
            const f=b.state==='fall'?.998:clamp(b.age/1.15);if(b.age>=0||b.state==='fall'){pose.position.set(b.p.x,ground+.026,b.p.z);pose.rotation.set(0,0,0);pose.scale.setScalar(.92);this.set(this.marks,marks);this.progress.setX(marks++,f)}
            if(b.state==='mark')continue
         }
         if(b.state==='burst'){
            if(!this.burst.has(b.id)){this.burst.add(b.id);for(let i=0;i<14;i++){const a=i*2.4,s=1.5+Math.random()*2.6,k=kinds[b.kind];this.clouds.puff(t,b.p.x+Math.sin(a)*.4,b.p.y+.2+Math.random()*.9,b.p.z+Math.cos(a)*.4,.24+.2*Math.random(),Math.sin(a)*s,1.6+Math.random()*2.2,Math.cos(a)*s,-1.1,.7+.5*Math.random(),.62,i%3?k.base:k.bow)}}
            continue
         }
         const lies=b.state==='lie'&&!b.order&&b.order!==0?.22*Math.exp(-b.age*7)*Math.cos(b.age*22):0,gone=b.state==='gone'?1-smooth(0,.36,b.age):1,ready=b.order!==undefined&&hall.aligned(b)?1:0
         pose.position.copy(b.p);pose.rotation.set(b.state==='fall'?.10*Math.sin(b.age*14):0,b.turn,b.state==='slide'?.06*Math.sin(b.age*22):0);pose.scale.set((1+lies*.5)*gone,(1-lies+.05*ready*Math.sin(t*11))*gone,(1+lies*.5)*gone)
         const kind=b.kind%4;this.set(this.packs[kind],counts[kind]++)
         if(b.order!==undefined){const c=this.crests[b.order];c.visible=true;c.position.copy(pose.position);c.rotation.copy(pose.rotation);c.scale.copy(pose.scale)}
      }
      this.packs.forEach((p,i)=>{p.count=counts[i];p.visible=counts[i]>0;p.instanceMatrix.needsUpdate=true});this.marks.count=marks;this.marks.visible=marks>0;this.marks.instanceMatrix.needsUpdate=true;this.progress.needsUpdate=true
      // --------------------------------------------------------------- his line
      const run_=j.phase==='fight'&&(j.act==='turn'&&j.f>.12||j.act==='charge'),set=j.act==='charge'||j.act==='turn'&&j.f>=.68
      this.show.value=damp(this.show.value,Number(run_)*(j.act==='charge'?.55:1),run_?12:7,dt);this.hot.value=damp(this.hot.value,Number(set),16,dt);this.lane.visible=this.show.value>.02
      if(this.lane.visible){const l=j.lane.long+nose+.4;this.long.value=l;this.lane.position.copy(j.lane.from).setY(ground+.034);this.lane.rotation.y=j.lane.yaw;this.lane.scale.set(1.72,1,l)}
      // ---------------------------------------------------------------- doors
      hall.portals.forEach((f,i)=>{this.open[i].value=f;this.doors.value[i]=f;const a=gates[i].g,s=portal.half*1.04/(depot.r+depot.wall+.3);this.leaves[i][0].rotation.y=-(a-f*s);this.leaves[i][1].rotation.y=-(a+f*s)})
      for(let i=0;i<3;i++){this.blow.value[i]=hall.gust;this.puffs.value[i]=hall.gust}
      // ----------------------------------------------------------------- flour
      const scene=run.trail.scene,film=scene?.id==='flour'?scene.age:-1,landed=now-j.landed
      this.sacks.visible=film>=0&&film<2.4||j.mended
      if(this.sacks.visible){
         let k=0
         for(let i=0;i<18;i++){
            const a=i*2.399+.4
            if(film>=0&&j.landed<0){
               // From the gallery they come down in a bow, on a heap in the middle.
               const f=clamp((film-.05-i*.045)/.85),r=mix(loge.r+.6,.35+.42*Math.sqrt(i),f);if(f<=0)continue
               const p=on(a,r,0);pose.position.set(p.x,mix(loge.y+.6,ground+Math.max(0,.62-.034*i)*2,f*f)+1.5*Math.sin(f*Math.PI),p.z);pose.rotation.set(f*5+i,i*1.7,f<1?f*3:.4*Math.sin(i));pose.scale.setScalar(1.15)
            }else{if(i>6)continue;const p=on(i*TAU/7+.2,3.0+.5*Math.sin(i*2.7),0);pose.position.set(p.x,ground+.01,p.z);pose.rotation.set(0,i*1.9,0);pose.scale.set(1.35,.13,1.35)}
            this.set(this.sacks,k++)
         }
         this.sacks.count=k;this.sacks.instanceMatrix.needsUpdate=true
      }
      if(landed>=0&&landed<.3&&!this.heap){this.heap=true;this.clouds.burst(t,mid,54,1.7,7.5,3.4,2.9,.92,0xfff6e2);for(let i=0;i<26;i++){const a=i*2.4;this.clouds.puff(t,mid.x+Math.sin(a),ground+1,mid.z+Math.cos(a),1.3,Math.sin(a)*2.4,5.5+Math.random()*3,Math.cos(a)*2.4,.2,3.3,.8,0xfffaf0)}}else if(landed>1)this.heap=false
      this.much.value=j.mended&&(j.phase!=='fall'||landed>=0)?damp(this.much.value,1,3,dt):0;this.flour.visible=this.much.value>.01
      // --------------------------------------------------------- hearts, people
      this.prize.change(t,g.camera.position)
      this.drop.visible=hall.drop.alive;if(this.drop.visible){const d=hall.drop;this.drop.position.copy(d.p);this.drop.position.y+=.18+.07*Math.sin(t*2.4)+.5*Math.exp(-d.age*4)*Math.abs(Math.sin(d.age*9));this.drop.rotation.y=t*1.3}
      this.people(t,dt,scene?.id==='finale'?scene.age:-1)
   }
   // They look on from the gallery. In the end they go home, and take bread.
   private people(t:number,dt:number,film:number){
      const {hall,crowd,bread,pose,run}=this,j=hall.king,glad=j.mended||run.t-(j.cutAt[Math.max(0,Math.min(4,4-j.hp))]??-99)<2.6&&j.hp<5;let k=0
      crowd.forEach((b,i)=>{
         const home=b.def.from
         if(film>=4.2||hall.done&&film<0){
            const d=i%5,far=film<0?99:Math.max(0,film-4.5-(i>4?1.1:0))*2.3,r=10.6+far,a=gates[d].g+(i>4?.05:-.05)*(12/r);b.out=r<23.4
            if(b.out){on(a,r,ground);const p=on(a,r,ground);b.p.copy(p);b.yaw=Math.atan2(p.x-mid.x,p.z-mid.z);b.walked+=dt*(far>0?2.3:0);b.lift=0;pose.position.set(p.x-Math.cos(b.yaw)*.30,p.y+1.0+.03*Math.sin(b.walked*11),p.z+Math.sin(b.yaw)*.30);pose.rotation.set(.35,b.yaw,0,'YXZ');pose.scale.setScalar(1.25);this.set(bread,k++)}
            return
         }
         b.out=true;b.p.copy(home);b.yaw=Math.atan2(j.p.x-home.x,j.p.z-home.z);b.lift=glad?.34*Math.abs(Math.sin(t*5.2+i*1.3)):0
      })
      bread.count=k;bread.visible=k>0;bread.instanceMatrix.needsUpdate=true
      this.patrol.update(t,this.g.camera.position,()=>true)
   }
}
