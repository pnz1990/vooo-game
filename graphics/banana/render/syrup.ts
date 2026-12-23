import * as T from 'three'
import {V,TAU,clamp,mix} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {at,bodies,cave,chamber,posts,sluice,tide} from '../stage/plan'

// Banana syrup, a whole lake of it. It is thick, it glows like a lamp behind
// amber, and where it touches a wall it leaves a rim of froth.
const cell=.25
const w=Math.ceil((cave.x1-cave.x0)/cell),h=Math.ceil((cave.n1-cave.n0)/cell)
// How far it is from everywhere to the nearest wall: in red while the lake is
// full, in green while it is empty.
function shores(){
   const data=new Uint8Array(w*h*4),reach=6
   for(const [c,y] of [[0,tide.high],[1,tide.low]] as const){
      const list=bodies.filter(b=>b.y0<y&&b.y1>y&&b.x1>cave.x0&&b.x0<cave.x1&&b.n1>cave.n0&&b.n0<cave.n1&&!(b.x0<cave.x0&&b.x1<=cave.x0+.01&&b.n0>=sluice.n0-.1&&b.n1<=sluice.n1+.1))
      const round=posts.filter(p=>p.y0<y&&p.y1>y&&p.x>cave.x0&&p.x<cave.x1&&p.n>cave.n0&&p.n<cave.n1)
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
         const x=cave.x0+(i+.5)*cell,n=cave.n0+(j+.5)*cell
         let d=reach
         for(const b of list)d=Math.min(d,Math.hypot(Math.max(0,b.x0-x,x-b.x1),Math.max(0,b.n0-n,n-b.n1)))
         for(const p of round)d=Math.min(d,Math.max(0,Math.hypot(p.x-x,p.n-n)-p.r))
         data[(i+w*j)*4+c]=255*Math.sqrt(d/reach)
      }
   }
   const map=new T.DataTexture(data,w,h)
   map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
   return map
}
const paint=/*glsl*/`
   vec2 q=P.xz+drag;
   vec2 warp=texture(randomField,q*.0125+vec2(t*.0014,-t*.0011)).rg-.5;
   vec2 more=texture(randomField,q*.031+warp*.5-vec2(t*.0022,t*.0017)).gb-.5;
   // It lies in long soft folds, as honey does under a spoon: one tone, a
   // little lighter on top of every fold and a little darker beside it.
   float lay=q.x*.055+q.y*.115+warp.x*2.3+more.y*.75-t*.014,fold=.5+.5*sin(lay*6.2832);
   float big=texture(randomField,q*.0105+warp*.30).g;
   float edge=6.;
   if(P.z>8.6)edge=min(P.x-77.,84.-P.x);
   else{vec2 s=texture(shoreMap,vec2((P.x-22.)/86.,(-P.z+7.6)/37.)).rg;edge=mix(s.g*s.g,s.r*s.r,full)*6.;}
   float fine=texture(randomField,q*.23+more*.5).b;
   float froth=smoothstep(.30,.04,edge+.46*(fine-.42)+.05*sin(t*.9+q.x*.7+q.y*.5))*(.55+.75*fine);
   // Slow bubbles, that come up one by one and leave a ring behind.
   vec2 cell=floor(q*.42),in_=fract(q*.42)-.5;
   vec3 dice=fract(sin(vec3(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9))))*43758.5);
   float age=fract(t*(.05+.05*dice.x)+dice.z),r_=length(in_-(dice.xy-.5)*.55),size=.05+.05*dice.y;
   float bubble=step(.45,dice.z)*step(age,.55)*smoothstep(size*smoothstep(0.,.45,age),0.,r_-.012),pop=step(.45,dice.z)*smoothstep(.55,.60,age)*smoothstep(1.,.62,age)*smoothstep(.022,.004,abs(r_-size-.16*(age-.55)));
   vec3 deep_=vec3(.50,.262,.030),honey=vec3(.80,.50,.070),light=vec3(1.02,.76,.22);
   vec3 tone=mix(deep_,honey,smoothstep(.10,.75,big*.75+fold*.26));
   tone=mix(tone,light,smoothstep(.80,1.,fold)*.26+smoothstep(.52,.72,big)*.22);
   // Near the wall it is thin, and the light comes through.
   tone=mix(tone,light,.40*exp(-edge*1.5));
   tone=mix(tone,vec3(1.02,.86,.46),max(max(froth*.85,pop*.6),bubble*.55));
   n=normalize(vec3((more.x+.35*cos(lay*6.2832)*.16)*.11,1.,(more.y+.7*cos(lay*6.2832)*.16)*.11));
   base=dye(tone)*.15;
   add=tone*tone*.72*lake.y;
   // What hangs above it stands in it upside down: vaults, girders, and the
   // bright squares of the grates.
   vec3 v=normalize(P-cameraPosition),m=reflect(v,n);
   m.y=max(.04,m.y);
   vec2 c=P.xz+m.xz/m.y*(11.-P.y);
   float mirror=.05+.80*pow(1.-max(0.,dot(-v,n)),4.);
   vec3 above=mix(vec3(.090,.072,.082),vec3(.040,.034,.046),smoothstep(.36,.5,abs(fract(c.x*.279)-.5)));
   above=mix(above,vec3(.30,.19,.075),smoothstep(28.,70.,length(m.xz/m.y)*(11.-P.y)));
   float open_=0.;
   for(int i=0;i<5;i++){vec2 g=abs(c-grate[i].xy);open_=max(open_,smoothstep(grate[i].z+.9,grate[i].z-.5,max(g.x,g.y)));}
   add=mix(add,above,mirror*(1.-froth));
   base*=1.-mirror;
   add+=mix(vec3(.10,.13,.26),vec3(1.5,1.2,.78),day)*open_*(.05+.6*mirror)*(1.-froth);
   ao=1.;rough=.6;rim=0.;
`
export class Syrup{
   readonly root=new T.Group()
   private readonly drag={value:new T.Vector2()}
   private readonly full={value:1}
   private readonly surface:T.Mesh
   private readonly falls:T.Mesh[]
   // The same, for whatever pours or spits.
   readonly pour:T.Material
   constructor(u:Fields,lake:T.IUniform<T.Vector4>,grate:T.IUniform){
      this.root.name='Syrup'
      const extra={shoreMap:{value:shores()},drag:this.drag,full:this.full,lake,grate},head='uniform sampler2D shoreMap;uniform vec2 drag;uniform float full;\n'
      const m=material(u,paint,extra);m.fragmentShader=head+m.fragmentShader
      const sheet=(x0:number,x1:number,n0:number,n1:number)=>{const b=new Draft(),c=new T.Color(1,1,1);const k=b.count;for(const [x,n] of [[x0,n0],[x1,n0],[x1,n1],[x0,n1]] as const)b.point(at(x,n,0),c,x,n,1,0,0);b.quad(k,k+1,k+2,k+3,false);return b}
      this.surface=sheet(cave.x0-6.9,cave.x1,cave.n0,cave.n1).mesh(m,'The lake')
      const ditch=sheet(chamber.brink,chamber.x1,chamber.n0,chamber.n1).mesh(m,'The ditch');ditch.position.y=-.35
      // Two pipes that never stop. A ribbon a metre high, pulled down to the lake.
      const f=material(u,/*glsl*/`
         float s=P.y*.13+t*.42,a=texture(randomField,vec2(patchUV.x*2.+.3,s)).r,b=texture(randomField,vec2(patchUV.x*5.,s*1.7+.4)).g;
         float body=a*.62+b*.4;
         vec3 tone=mix(vec3(.52,.28,.032),vec3(.90,.60,.11),smoothstep(.34,.62,body));
         tone=mix(tone,vec3(1.05,.84,.36),smoothstep(.60,.74,body));
         base=dye(tone)*.5;add=tone*tone*.56*lake.y;ao=1.;rough=.6;rim=0.;`,{lake})
      this.pour=f
      const spill=(x:number,n:number,top:number)=>{
         const b=new Draft(),c=new T.Color(1,1,1),rows=10,sides=14
         for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){const v=j/rows,g=i/sides*TAU,r=mix(.56,.40,Math.min(1,v*2.4))*(1+.06*Math.sin(g*3))*(1+.9*clamp((v-.93)*14));b.point(new V(Math.cos(g)*r,-v,Math.sin(g)*r),c,i/sides,v,1,0,0)}
         b.join(0,sides,rows,true)
         const m=b.mesh(f,'Syrup out of a pipe');m.position.copy(at(x,n,top));m.frustumCulled=false
         return m
      }
      this.falls=[spill(38.9,25.3,2.35),spill(104.35,17.2,2.15)]
      this.root.add(this.surface,ditch,...this.falls)
      for(const o of this.root.children)o.userData.noShade=true
   }
   render(level:number,running:number,dt:number){
      this.surface.position.y=level
      this.full.value=clamp((level-tide.low)/(tide.high-tide.low))
      this.drag.value.x+=dt*running*2.6
      for(const m of this.falls)m.scale.y=m.position.y-level+.05
   }
}
