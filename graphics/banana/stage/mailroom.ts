import {moving} from '../../src/render/shadow'
import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {Carpenter,joinery} from '../../src/art/joinery'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {Vines,barkOf,leafOf} from '../../src/art/vines'
import {material} from '../../src/render/surface'
import {boardPaint,brickPaint,ironPaint} from '../../src/render/buildings'
import {sheer,shy,thin as veil} from '../../src/render/shy'
import type {Fields} from '../../src/render/field'
import {cutout,hull,type Flat} from '../../src/art/cutout'
import {courses} from '../game/tubes'
import type {Paints} from '../../src/render/factory'
import {deck,sloping,type Side} from './fittings'
import {archY,bay,glazing,reveal,rise,sheet,threshold,type Opening} from './house'
import {hillAt} from './hill'
import {doorway} from './roofs'
import {lamps} from './lamps'
import {flatOn,mark} from './labels'
import {rails,ways,bodies} from './plan'
import {Smith,at,brass,brick,copper,cream,dark,gear,ink,steel,stone} from './smith'
import {arm,crown,drawers,eastEnd,eastLoft,flaps,inTower,ledgeA,northDeck,office,reception,ring,shelf,south,spine,steps,street,tower,westDeck,westLoft} from './tower'

// The sorting tower, inside and out. It was the pride of the factory: a
// cathedral of letters, with ribs of wood that lean together under the roof,
// a pigeonhole for every house in the world, and light from all four sides.
export const honey=0xa8743c,walnut=0x6f4a2c,teal=0x3f7f78,paper=0xefe0bd,kraft=0xc79a63,rose=0xb5452f,sky=0x4a7fa0
const post_=0x9a5c42,{x0,x1,n0,n1,foot,ceil,floor,top,peak,wall:W}=tower,mx=tower.x,mn=tower.n
// Paper, and everything folded from it. A big enough side is an envelope: a
// flap, a seal, and an address nobody could read.
export const paperPaint=/*glsl*/`
   vec4 f_=texture(randomField,P.xz*.9+P.y*.37),g_=texture(randomField,P.xy*.21+P.z*.13);
   base=C*(.84+.22*f_.g+.12*g_.r);
   float big=step(.10,A.z)*step(.13,A.y)*step(.5,A.x);
   vec2 q=patchUV/max(A.yz,vec2(.01));
   float fold=abs(q.y-(.92-1.02*abs(q.x)));fold=min(fold,1.)*A.z;
   base*=1.-.34*big*(1.-smoothstep(.004,.016,fold))*step(-.12,q.y);
   base=mix(base,vec3(.50,.085,.055),big*(1.-smoothstep(.030,.040,length(patchUV-vec2(0.,-.08*A.z)))));
   vec2 e_=A.yz-abs(patchUV);
   base*=1.-.16*step(.02,A.z)*(1.-smoothstep(.0,.03,min(e_.x,e_.y)));
   ao=mix(.72,1.,A.x);rough=.96;rim=.12;thin=.12;
`
// Enamel and paint: one even colour, chipped at the rims.
export const enamelPaint=/*glsl*/`
   vec4 f_=texture(randomField,P.xy*.33+P.z*.21),g_=texture(randomField,P.xy*1.7+P.z*.9);
   base=C*(.86+.22*f_.r+.10*g_.g);base=mix(base,base*vec3(.62,.52,.46),smoothstep(.64,.74,f_.g*.6+g_.r*.4)*.34);
   ao=A.x;rough=.86;rim=.16;
`
// The walls were painted once: cream over the counters, green where the ring
// turns, and a night sky with golden stars right under the roof. It has come
// off here and there, and the bricks look out.
export const coatPaint=brickPaint+/*glsl*/`
   {
      float h=P.y,u=w.x;
      vec3 tone=mix(vec3(.60,.455,.27),vec3(.27,.36,.215),smoothstep(51.9,52.1,h));
      tone=mix(tone,vec3(.095,.185,.265),smoothstep(63.1,63.3,h));tone=mix(tone,vec3(.62,.47,.28),smoothstep(79.4,79.6,h));
      tone=mix(vec3(.10,.235,.215),tone,smoothstep(42.2,42.24,h));
      vec3 ink=mix(vec3(.50,.20,.085),vec3(.66,.52,.28),smoothstep(51.9,52.1,h));
      // Stencils along two friezes: a banana, a star, a leaf, and so on.
      float row=h<56.?h-50.95:h-61.85,k=u/1.34,id=floor(k),soft=.012+fwidth(u)*.7;
      vec2 q=vec2((k-id-.5)*1.34,row);
      float which=mod(id,3.),a=atan(q.x,q.y),d=which<.5?max(length(q-vec2(0.,.10))-.36,.30-length(q-vec2(0.,.27))):which<1.5?length(q)-(.235+.085*cos(5.*a)):length(vec2(q.x*(2.0+1.5*q.y),q.y))-.33;
      float band=step(abs(row),.62)*step(h,63.),mark=(1.-smoothstep(-soft,soft,d))*band;
      mark=max(mark,(1.-smoothstep(.03,.03+soft,abs(abs(row)-.52)))*step(h,63.));
      mark=max(mark,1.-smoothstep(.035,.035+soft,abs(h-42.36)));
      // Stars, each a little out of line and none like its neighbour.
      vec2 s=vec2(u,h)/1.45,c=floor(s);vec2 dice_=fract(sin(vec2(dot(c,vec2(12.9,78.2)),dot(c,vec2(39.3,11.1))))*437.5);
      vec2 z=(s-c-.5-(dice_-.5)*.5)*1.45;float g=atan(z.x,z.y)+dice_.x*3.;
      float star=1.-smoothstep(-soft,soft,length(z)-(.10+.13*dice_.y)*(1.+.42*cos(5.*g)));
      float sky=step(63.4,h)*step(h,79.4);
      ink=mix(ink,vec3(.86,.58,.17),sky);mark=mix(mark,star*step(.28,dice_.x),sky);
      // Round the clock the sun is painted on the wall.
      vec2 y_=vec2(P.x-50.,h-87.6);float far_=length(y_),north=step(.5,abs(n.z))*step(P.z,47.)*step(79.8,h);
      float ray=smoothstep(-.12,.12,cos(atan(y_.x,y_.y)*16.))*smoothstep(8.3,8.2,far_+.5*cos(atan(y_.x,y_.y)*16.));
      ink=mix(ink,vec3(.78,.40,.09),north);mark=max(mark,ray*north);
      mark=max(mark,(1.-smoothstep(.04,.04+soft,abs(abs(h-82.)-.16)))*step(80.,h)*(1.-north*step(far_,8.6)));
      vec3 coat=mix(tone,ink,mark*(.78+.22*smoothstep(.3,.6,quick.r)));
      coat*=.84+.24*quick.g+.34*stroke.x-.14*stroke.z+.10*(fine.g-.5);
      coat*=1.-.24*smoothstep(.50,.72,run);
      float wear=slow.g*.50+quick.r*.34+fine.r*.10+.10*smoothstep(1.2,.0,fract((u+50.)/8.)*8.)*.5,off=smoothstep(.560,.572,wear)*step(41.,h);
      float lip=smoothstep(.535,.562,wear)*(1.-off);
      coat*=1.-.22*lip;
      // Further down only what the sign painters left: a banana, a star, a leaf,
      // each as tall as a house and nearly gone.
      vec2 big=vec2(an.x>an.z?-P.z+62.:P.x-50.,h-34.2)/4.6;float a_=atan(big.x,big.y),side_=an.x<an.z?0.:P.x<50.?1.:2.,wide_=fwidth(big.x)*1.2+.012;
      float shape=side_<.5?max(length(big-vec2(0.,.34))-1.02,.86-length(big-vec2(0.,.80))):side_<1.5?length(big)-(.70+.24*cos(5.*a_)):max(length(vec2(big.x*(1.9+.9*big.y),big.y))-.98,.035-abs(big.x-.06*sin(big.y*3.)));
      float halo=smoothstep(-.10,.10,cos(a_*24.))*step(1.16,length(big))*step(length(big),1.34),old_=(1.-smoothstep(.44,.60,slow.g*.45+quick.r*.35+fine.g*.20))*smoothstep(41.,39.6,h);
      vec3 sign_=side_<.5?vec3(.62,.40,.10):side_<1.5?vec3(.56,.20,.11):vec3(.24,.36,.15);
      base=mix(base,mix(sign_,vec3(.55,.43,.27),step(1.1,length(big)))*(.8+.4*quick.g),max(1.-smoothstep(-wide_,wide_,shape),halo)*old_*.72);
      base=mix(coat,base,max(off,1.-smoothstep(40.6,41.,h)));
      base*=1.-.30*smoothstep(.572,.577,wear)*smoothstep(.596,.577,wear)*step(41.,h);
      n=normalize(N);if(!gl_FrontFacing)n=-n;
   }
`
// Paper with a light in it. The ribs of wire show through.
export const lanternPaint=/*glsl*/`
   vec3 v=normalize(cameraPosition-P);
   float rib=.5+.5*cos(patchUV.x*62.83),face=sat(dot(n,v)),f_=texture(randomField,P.xy*.7+P.z*.4).g;
   base=C*.35;add=C*mix(.62,1.25,lamped)*(.52+.62*face)*(.80+.20*smoothstep(.0,.25,rib))*(.86+.28*f_);ao=1.;rim=0.;
`
// A floor of letters, one on top of the other.
export const mailPaint=/*glsl*/`
   vec2 g=P.xz;vec3 c=vec3(.13,.09,.06);float soft=.004+fwidth(g.x)*.6,far_=smoothstep(26.,60.,distance(cameraPosition,P));
   for(int i=0;i<6;i++){
      float k=float(i),a=k*1.31+.4;
      vec2 s=mat2(cos(a),sin(a),-sin(a),cos(a))*g/.60+k*vec2(3.7,9.2),id=floor(s);
      vec2 h=fract(sin(vec2(dot(id,vec2(12.9,78.2))+k,dot(id,vec2(39.3,11.1))-k))*437.5);
      float b=(h.x-.5)*2.4;vec2 q=(s-id-.5-(h-.5)*.16)*.60;q=mat2(cos(b),sin(b),-sin(b),cos(b))*q;
      vec2 d=abs(q)-vec2(.222,.152);float o=max(d.x,d.y);
      c*=1.-.50*(1.-smoothstep(0.,.075,o));
      vec3 tone=h.y<.52?vec3(.66,.54,.36):h.y<.70?vec3(.72,.62,.45):h.y<.82?vec3(.46,.30,.17):h.y<.91?vec3(.62,.36,.27):vec3(.36,.46,.47);
      tone*=.80+.30*fract(h.x*7.3);
      float fold=abs(q.y-(.152-1.05*(.222-abs(q.x))*.70));
      tone*=1.-.30*(1.-smoothstep(.003,.004+soft,fold))*step(-.03,q.y);
      tone=mix(tone,vec3(.42,.07,.045),(1.-smoothstep(.026-soft,.026+soft,length(q-vec2(0.,-.004))))*step(.4,fract(h.y*13.)));
      tone*=1.-.22*smoothstep(-.02,.0,o);
      c=mix(c,tone,1.-smoothstep(-soft,soft,o));
   }
   base=mix(c,vec3(.50,.40,.265),far_*.8)*(.86+.24*texture(randomField,P.xz*.07).g);ao=A.x;rough=.96;rim=.1;
`
// Where a tube of glass goes through a floor: the outline of all of it that is as high as the boards.
const pipe=.94
export function openings(b:{x0:number;x1:number;n0:number;n1:number;y1:number}):Flat[][]{
   const out:Flat[][]=[],p=new V(),d=new V(),u=new V(),v=new V()
   for(const c of courses){
      const spots:Flat[]=[]
      for(let s=0;s<=c.long;s+=.04){
         c.point(s,p)
         if(Math.abs(p.y-b.y1)>1.6||p.x<b.x0-.4||p.x>b.x1+.4||-p.z<b.n0-.4||-p.z>b.n1+.4)continue
         c.along(s,d);u.crossVectors(d,Math.abs(d.y)<.9?new V(0,1,0):new V(1,0,0)).normalize();v.crossVectors(d,u)
         for(let k=0;k<40;k++){
            const g=k/40*TAU,q=pipe+.13,y=p.y+q*(u.y*Math.cos(g)+v.y*Math.sin(g))
            if(y<b.y1-.5||y>b.y1+.04)continue
            spots.push([p.x+q*(u.x*Math.cos(g)+v.x*Math.sin(g)),-(p.z+q*(u.z*Math.cos(g)+v.z*Math.sin(g)))])
         }
      }
      // A mouth that only stands on the floor goes through nothing.
      const above=[...Array(41)].map((_,i)=>c.point(c.long*i/40,new V())).some(q=>q.y<b.y1-1.2&&Math.hypot(q.x-(b.x0+b.x1)/2,-q.z-(b.n0+b.n1)/2)<40)
      if(!above||spots.length<12)continue
      const h=hull(spots),n=h.length
      // Even steps along it, or the ring round it gets lumps.
      const long=h.map((a,i)=>Math.hypot(a[0]-h[(i+1)%n][0],a[1]-h[(i+1)%n][1])),all=long.reduce((a,x)=>a+x,0),even:Flat[]=[]
      for(let k=0;k<34;k++){let t=all*k/34,i=0;while(t>long[i]&&i<n-1)t-=long[i++];const f=t/(long[i]||1),a=h[i],e=h[(i+1)%n];even.push([a[0]+(e[0]-a[0])*f,a[1]+(e[1]-a[1])*f])}
      out.push(even)
   }
   return out
}
// What is left of a line across the floor beside the holes: along n at an x (0), or along x at an n (1).
function around(holes:Flat[][],k:0|1,at_:number,from:number,to:number){
   let rest:[number,number][]=[[from,to]]
   for(const h of holes){
      const c:number[]=[];h.forEach((a,i)=>{const b=h[(i+1)%h.length],f=a[k]-at_,g=b[k]-at_;if(f*g<0)c.push(a[1-k]+(b[1-k]-a[1-k])*f/(f-g))})
      if(c.length<2)continue
      const a=Math.min(...c),b=Math.max(...c)
      rest=rest.flatMap(([p,q])=>([[p,Math.min(q,a)],[Math.max(p,b),q]] as [number,number][]).filter(([x,y])=>y-x>.15))
   }
   return rest
}
// Milk glass with the day behind it, or a lamp.
export const milkPaint=/*glsl*/`
   float f_=texture(randomField,P.xy*.11).g,r_=length(P.xy-vec2(50.,87.6))/5.5;
   base=vec3(0.);add=C*mix(vec3(.30,.27,.30),mix(vec3(1.30,1.06,.70),vec3(1.42,.80,.36),gold),day)*(.80+.3*f_)*(1.12-.34*r_*r_);ao=1.;rim=0.;
`
// Where a shape closes, two rows of points lie on one another, and each knows only one side of the seam.
function closed(g:T.BufferGeometry){
   const p=g.attributes.position,n=g.attributes.normal,all=new Map<string,number[]>(),v=new V(),sum=new V()
   for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*1e4)).join();(all.get(k)??all.set(k,[]).get(k)!).push(i)}
   for(const l of all.values())if(l.length>1){sum.set(0,0,0);for(const i of l)sum.add(v.fromBufferAttribute(n,i));sum.normalize();for(const i of l)n.setXYZ(i,sum.x,sum.y,sum.z)}
   return g
}
// Brass that was turned. The paint of iron lies on things from the side they face most, and on a ring that changes all
// at once: there was a cut across it. This one goes round with the ring: u once round, v in metres across. Along the
// flare a row of tongues is chased, the band is made of plates. mask.y is a rivet, mask.z how worn it is.
const turnedBrass=({flare:[f0,f1],band:[b0,b1]}:{flare:[number,number];band:[number,number]})=>/*glsl*/`
   vec2 q=patchUV;
   vec4 slow=texture(randomField,vec2(q.x,q.y*.17+.31)),quick=texture(randomField,vec2(q.x*3.,q.y*.55)),drawn=texture(randomField,vec2(q.x*2.,q.y*3.1+.2));
   base=C*(.86+.22*quick.r+.24*(drawn.g-.35));
   float cut=0.,raised=0.,plain=1.-A.y;
   float over=(q.y-${f0.toFixed(4)})/${(f1-f0).toFixed(4)};
   if(over>0.&&over<1.){
      // Four to a plate, long and round at both ends, hammered out from behind.
      float side=fract(q.x*32.)*2.-1.,tip=max(0.,abs(over*4.-2.)-.85),r=sqrt(side*side+tip*tip),soft=1.5*fwidth(over*4.),clear=smoothstep(.8,.3,soft);
      cut=(1.-smoothstep(.03,.13+soft,abs(r-.90)))*.75*clear;raised=smoothstep(.86,.30,r)*clear;
   }
   float in_=(q.y-${b0.toFixed(4)})/${(b1-b0).toFixed(4)};
   if(in_>0.&&in_<1.){
      float k=q.x*8.,seam=(.5-abs(fract(k)-.5))*.72,soft=max(.004,1.3*fwidth(q.x)*5.8),clear=smoothstep(.10,.03,soft)*plain;
      cut=(1.-smoothstep(.004,.004+soft,seam))*clear;
      float line=abs(abs(in_-.5)-.36);cut=max(cut,(1.-smoothstep(.02,.03+1.2*fwidth(in_),line))*.8*clear);
      base*=1.+.16*(fract(sin(mod(floor(k),8.)*12.9)*437.5)-.5)*plain;
      base*=mix(.80,1.,smoothstep(.0,.07,seam));
   }
   // From umber through gold to straw, by what it faces and by how it was hammered.
   float turned=.5+.42*n.y+.34*(slow.g-.5)+.26*(quick.b-.5)+.24*(drawn.r-.5)+.20*A.z+.16*raised;
   base*=mix(mix(vec3(.58,.54,.68),vec3(.92,.96,1.15),smoothstep(.16,.46,turned)),vec3(1.20,1.30,1.85),smoothstep(.54,.88,turned));
   base*=1.-.50*cut;base*=1.+.10*raised;
   base=mix(base,base*1.30+vec3(.03,.024,.012),A.z*smoothstep(.15,.75,quick.g+.25*drawn.b)*.6);
   ao=A.x;rough=.80;rim=.12;
   n=emboss(n,P,(.006*raised-.007*cut+.0016*drawn.g)*near(P,5.,16.)*detail);
`
const facing=(c:V,d:V)=>new T.Matrix4().compose(c,new T.Quaternion().setFromUnitVectors(new V(0,0,1),d),new V(1,1,1))
// Glass: a breath on the edge, a streak of the window, and nothing in between.
export const glassPaint=/*glsl*/`
   vec3 v=normalize(cameraPosition-P);
   float edge=pow(1.-abs(dot(n,v)),2.6),streak=smoothstep(.56,.70,texture(randomField,vec2(patchUV.x*.7,patchUV.y*.035)).g)*smoothstep(.25,.8,1.-abs(dot(n,v)));
   vec3 tint=mix(vec3(.26,.33,.40),mix(vec3(.93,.90,.74),vec3(1.05,.78,.50),gold),day);
   base=vec3(0.);rim=0.;add=tint*(.55+.35*edge);
   glassy=(.035+.36*edge+.13*streak)*wide_(parting())*smoothstep(1.4,5.,distance(cameraPosition,P));
`
// Its edges stand well off the line to him, and they would still be seen.
const beside=/*glsl*/`
float wide_(float a){
   vec3 line=followTarget.xyz-cameraPosition;float k=clamp(dot(P-cameraPosition,line)/max(.01,dot(line,line)),0.,1.);
   return min(a,1.-.9*followTarget.w*smoothstep(12.5,10.,length(line))*smoothstep(3.6,1.9,distance(P,cameraPosition+line*k))*smoothstep(1.,.86,k));
}
`
export function glassOf(u:Fields){
   const m=material(u,glassPaint)
   m.fragmentShader=m.fragmentShader.replace('void main(){','float glassy=0.;\n'+veil+beside+'\nvoid main(){').replace('gl_FragColor=vec4(air(colour,P),0.);','gl_FragColor=vec4(air(colour,P),glassy);')
   m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide
   return m
}
type Face=(u:number,y:number,deep:number)=>V
// What stands against the wall under the last landing before the clock.
const landing=(p:V)=>p.x>shelf.x0-.3&&-p.z<shelf.n1+.3
interface Wall{face:Face;flip:boolean;name:'n'|'s'|'e'|'w'}
// Each wall in its own coordinates: along it, up it, and into the brick.
const walls:Wall[]=[
   {name:'n',flip:false,face:(u,y,d)=>at(mx+u,n1+d,y)},{name:'s',flip:true,face:(u,y,d)=>at(mx+u,n0-d,y)},
   {name:'e',flip:true,face:(u,y,d)=>at(x1+d,mn+u,y)},{name:'w',flip:false,face:(u,y,d)=>at(x0-d,mn+u,y)}
]
const block=(d:Smith,w:Wall,u0:number,u1:number,y0:number,y1:number,d0:number,d1:number,c:number|T.Color,skip='')=>{
   const a=w.face(u0,y0,d0),b=w.face(u1,y1,d1)
   d.box(Math.min(a.x,b.x),Math.max(a.x,b.x),-Math.max(a.z,b.z),-Math.min(a.z,b.z),y0,y1,c,{skip})
}
const bays=[-12,-8+4,4,12],half=3.1
export const arches={lower:{y0:42.4,y1:48.4},middle:{y0:53.6,y1:59},high:{y0:64.6,y1:74.2}} as const
export class Mailroom{
   readonly inner=new T.Group();readonly outer=new T.Group()
   // What turns with the ring, and wheels that turn by themselves.
   readonly ring:T.Group;readonly spinners:{node:T.Object3D;speed:number}[]=[]
   readonly paints:{paper:T.ShaderMaterial;enamel:T.ShaderMaterial;leaf:T.ShaderMaterial;grain:T.ShaderMaterial;glass:T.ShaderMaterial;coat:T.ShaderMaterial;lantern:T.ShaderMaterial;milk:T.ShaderMaterial;brass:T.ShaderMaterial;turned:T.ShaderMaterial;mail:T.ShaderMaterial}
   private hoops:T.Matrix4[]=[];private horns:T.Matrix4[]=[];
   private s:Side;private paper=new Smith(811);private enamel=new Smith(812);private grain=new Carpenter(813,10);private glass=new Smith(814);private pane=new Smith(815);private coat=new Smith(816);private glow=new Smith(817);private milk=new Smith(818);private cage=new Smith(819);private spindle=new Smith(820);private heap=new Smith(810)
   private out={brick:new Smith(821),slab:new Smith(822),iron:new Smith(823),pane:new Smith(824),enamel:new Smith(825),grain:new Carpenter(826,9)}
   private dice=rng(5151)
   constructor(private readonly lamplight:Fields,private readonly paint:Paints){
      const u=lamplight
      this.paints={paper:material(u,paperPaint),enamel:material(u,enamelPaint),leaf:material(u,sheer+enamelPaint),grain:joinery(u,sheer),brass:material(u,sheer+ironPaint),turned:material(u,sheer+boardPaint),mail:material(u,mailPaint),glass:glassOf(u),coat:material(u,coatPaint),lantern:material(u,lanternPaint),milk:material(u,milkPaint)}
      this.s={brick:new Smith(801),slab:new Smith(802),iron:new Smith(803),board:new Smith(804)}
      for(const b of bodies)if(b.look!=='none'&&b.id!=='span'&&b.id!=='office'&&inTower((b.x0+b.x1)/2,(b.n0+b.n1)/2,b.y1,-.2))b.look==='stone'?deck(this.s,b):this.floorOf(b)
      for(const w of ways)if(w.id==='clockStairs')sloping(this.s,w)
      this.shell();this.vault();this.lights();this.fences();this.lofts();this.bench();this.pipes();this.lane();this.heart();this.bottom();this.chamber();this.outside();this.garden(u)
      this.ring=this.turntable()
      const {inner,outer,s,out}=this,put=(d:{count:number;mesh(m:T.Material,n:string):T.Mesh},m:T.Material,name:string,g:T.Group,quiet=false)=>{if(!d.count)return;const o=d.mesh(m,name);if(quiet)o.userData.noShade=true;g.add(o);return o}
      for(const k of ['brick','slab','iron','board'] as const)put(s[k],paint[k],'Tower '+k,inner)
      put(this.paper,this.paints.paper,'Letters',inner);put(this.enamel,this.paints.enamel,'Tower enamel',inner);put(this.grain,this.paints.grain,'Tower timber',inner);put(this.pane,paint.pane,'Tower panes',inner,true);put(this.coat,this.paints.coat,'Painted walls',inner);put(this.cage,this.paints.brass,'Cages',inner);this.brasses(inner);put(this.spindle,this.paints.turned,'Spindles',inner);put(this.heap,this.paints.mail,'Letters nobody got',inner);put(this.glow,this.paints.lantern,'Paper lanterns',inner,true);put(this.milk,this.paints.milk,'Clock from behind',inner,true)
      const g=put(this.glass,this.paints.glass,'Tubes',inner,true);if(g)g.renderOrder=12
      inner.add(this.ring)
      for(const k of ['brick','slab','iron'] as const)put(out[k],paint[k],'Tower outside '+k,outer)
      put(out.pane,paint.pane,'Tower panes from outside',outer,true);put(out.enamel,this.paints.enamel,'Clock face',outer);put(out.grain,this.paints.grain,'Bridge timber',outer)
   }
   // ------------------------------------------------------------- the walls
   private shell(){
      const {s,pane}=this,b=s.brick,wall_=this.coat
      for(const w of walls){
         const flat=(u:number,y:number)=>w.face(u,y,0),door=w.name==='n'?[[-2.1,2.1,41,44.2]] as [number,number,number,number][]:[]
         // Bare brick, up to where the pigeonholes begin.
         sheet(wall_,flat,-16,16,foot-1,arches.lower.y0,door,post_,w.flip)
         for(const [k,o] of [[0,arches.lower],[1,arches.middle],[2,arches.high]] as const){
            const y1=[arches.middle.y0,arches.high.y0,ceil+.4][k]
            bays.forEach((mid,i)=>{
               const a:Opening={mid,half,y0:o.y0,y1:o.y1}
               // Round the door there are signs instead of cabinets.
               if(w.name==='n'&&k===0&&Math.abs(mid)<5){
                  sheet(wall_,flat,-16+8*i,-8+8*i,o.y0,y1,door,post_,w.flip)
                  const u=mid<0?-5:5,c=w.face(u,o.y0+3.4,.02),x=w.face(u+1,o.y0+3.4,.02).sub(c),z=w.face(u,o.y0+3.4,-.98).sub(c)
                  this.shield(c,x,z,1.7,1.25,teal,cream);mark(this.enamel,mid<0?1:2,flatOn(c.clone().addScaledVector(z,.10),x,new V(0,1,0),z),.68)
                  return
               }
               bay(wall_,flat,a,-16+8*i,-8+8*i,()=>y1,post_,w.flip)
               reveal(b,w.face,a,post_,k===2?W*.5:.78,.10,!w.flip)
               if(k===2)glazing(s.iron,pane,w.face,a,5,W*.5,.2);else this.cabinet(w,a)
            })
         }
         // Three belts of stone, each a moulding and not a plank.
         for(const [y,q] of [[40.9,.16],[52,.2],[63,.22]] as const){
            if(w.name==='n'&&y<42){this.belt(w,-16,-2.7,y,q);this.belt(w,2.7,16,y,q)}else this.belt(w,-16,16,y,q)
         }
         block(s.slab,w,-16,16,foot-1,foot+1.6,-.18,0,stone,'b')
      }
      // Half columns between the bays, with a foot and a head.
      for(const w of walls)for(const u of [-8,0,8]){
         if(w.name==='n'&&u===0)continue
         const c=w.face(u,0,-.02);this.column(c,.36,foot,landing(c)?shelf.y-.5:72.4)
      }
      for(const x of [x0+.2,x1-.2])for(const n of [n0+.2,n1-.2]){const c=at(x,n,0);this.column(c,.62,foot,landing(c)?shelf.y-.5:72.4)}
      threshold(s.slab,n1,n1+W)
      // Over the door hangs the biggest of them all: a letter with wings.
      {const c=at(mx,n1-.06,48.4),x=new V(1,0,0).negate(),z=new V(0,0,-1).negate(),e=this.enamel
         this.shield(c,x.negate(),z,2.9,1.55,0x8f3b30,0xe0b050)
         e.solid(c.clone().addScaledVector(z,.12),x,new V(0,1,0),z,1.0,.64,.05,0xf6ecd2);for(const k of [-1,1]){e.beam(c.clone().add(new V(k*.98,.60,0)).addScaledVector(z,.17),c.clone().add(new V(0,-.06,0)).addScaledVector(z,.17),.05,.03,0xb98d5e,{},z)
            for(let i=0;i<4;i++)sweep(e,[hoop(c.clone().add(new V(k*1.05,.30-.22*i,0)).addScaledVector(z,.11),.05,.03),hoop(c.clone().add(new V(k*(1.55-.10*i),.46-.26*i,0)).addScaledVector(z,.12),.13,.035),hoop(c.clone().add(new V(k*(2.25-.22*i),.62-.34*i,0)).addScaledVector(z,.10),.03,.02)],new T.Color(0xf2dfae),{sides:7,divisions:8})}
         mark(e,2,flatOn(c.clone().add(new V(0,-.10,0)).addScaledVector(z,.17),x,new V(0,1,0),z),.2)
      }
   }
   private belt(w:Wall,a:number,b:number,y:number,q:number){
      const m=Math.max(1,Math.round((b-a)/4)),pts=[...Array(m+1)].map((_,i)=>w.face(a+(b-a)*i/m,y,-.02))
      sweep(this.s.slab,pts.map(p=>hoop(p,q*1.25,q)),ink(stone),{sides:8,divisions:m})
      sweep(this.s.slab,pts.map(p=>hoop(p.clone().setY(y-q*1.5),q*.62,q*.62)),ink(0xa08d72),{sides:7,divisions:m})
   }
   // Parquet with a brass edge. The pieces lie like the bones of a fish, and
   // none has quite the colour of its neighbour.
   private floorOf(b:(typeof bodies)[number]){
      const holes=openings(b)
      for(const o of holes)this.brim(o,b)
      const {s,grain}=this,{x0:a,x1:e,n0:c,n1:d,y1:y}=b,r=this.dice,tones=[0xc08a4c,0xae7a40,0xcb9a5c,0xa06c38],small=e-a<2||d-c<2
      if(small){s.board.box(a,e,c,d,y-.12,y,0xb07c42);return}
      if(!holes.length)s.board.box(a,e,c,d,y-.16,y-.035,0x6b4a2c,{skip:'nesw'})
      else for(const q of cutout([[a,c],[e,c],[e,d],[a,d]],holes))for(const [h,up_] of [[y-.035,1],[y-.16,0]] as const){
         const f=s.board.count,tone_=ink(0x6b4a2c);for(const [x,n] of q)s.board.point(at(x,n,h),tone_,x,n,1,9,9)
         for(let i=1;i<q.length-1;i++)up_?s.board.triangle(f,f+i,f+i+1):s.board.triangle(f,f+i+1,f+i)
      }
      const L=1.24,H=.31
      // Laid from corner to corner and cut off where the floor ends.
      const cut=(p:[number,number][])=>{
         const clip=(q:[number,number][],k:0|1,v:number,s_:1|-1)=>{const o:[number,number][]=[];q.forEach((g,i)=>{const h=q[(i+1)%q.length],u=(g[k]-v)*s_,w=(h[k]-v)*s_;if(u<=0)o.push(g);if(u*w<0){const f=u/(u-w);o.push([mix(g[0],h[0],f),mix(g[1],h[1],f)])}});return o}
         return clip(clip(clip(clip(p,0,a+.05,-1),0,e-.05,1),1,c+.05,-1),1,d-.05,1)
      }
      const q=Math.SQRT1_2,D=s.board,put=(cx:number,cn:number,way:1|-1)=>{
         const X=[q,q*way],N=[-q*way,q],h=L/2-.006,k=H/2-.006,whole=cut(([[-h,-k],[h,-k],[h,k],[-h,k]] as const).map(([u,v])=>[cx+X[0]*u+N[0]*v,cn+X[1]*u+N[1]*v] as [number,number]))
         if(whole.length<3)return
         const t=ink(tones[Math.floor(r(0,3.99))]).clone().multiplyScalar(r(.86,1.08)),first=D.count,lift=r(-.004,.003)
         let f=first
         for(const o of holes.length?cutout(whole,holes):[whole]){
            for(const [x,n] of o){const u=(x-cx)*X[0]+(n-cn)*X[1],v=(x-cx)*N[0]+(n-cn)*N[1];D.point(at(x,n,y+lift),t,u,v,1,h,k)}
            for(let i=1;i<o.length-1;i++)D.triangle(f,f+i,f+i+1)
            f=D.count
         }
      }
      const S=H*Math.SQRT2,T_=L*Math.SQRT2
      for(let x=a-L,i=0;x<e+L;x+=T_/2,i++)for(let n=c-L;n<d+L;n+=S)put(x,n+(i%2?S/2:0),i%2?1:-1)
      const skip=b.bare??''
      for(const [name,k,f,from,to] of [['s',1,c,a,e],['e',0,e,c,d],['n',1,d,a,e],['w',0,a,c,d]] as const)if(!skip.includes(name))for(const [p,o] of around(holes,k,f,from,to)){
         const v=(t:number)=>hoop(k?at(t,f,y-.10):at(f,t,y-.10),.075,.10);sweep(s.iron,[v(p),v(o)],ink(brass),{sides:8,divisions:1})
      }
      // Joists below.
      const long=e-a>=d-c,m=Math.max(2,Math.round((long?e-a:d-c)/1.9))
      for(let i=0;i<=m;i++){
         const f=(long?a+.2:c+.2)+((long?e-a:d-c)-.4)*i/m
         // A joist stops on either side of a hole.
         for(const [p,o] of around(holes,long?0:1,f,(long?c:a)+.06,(long?d:e)-.06))long?grain.beam(at(f,p,y-.30),at(f,o,y-.30),.11,.15,0x8a5c34,0,1):grain.beam(at(p,f,y-.30),at(o,f,y-.30),.11,.15,0x8a5c34,0,1)
      }
   }
   // A ring of brass round a hole, inside and out, and wood where the boards were cut.
   private brim(o:Flat[],b:(typeof bodies)[number]){
      const s=this.s.iron,y=b.y1,on=([x,n]:Flat)=>x>b.x0-.3&&x<b.x1&&n>b.n0-.3&&n<b.n1+(b.n1>-47?.3:0),n_=o.length
      // Where the hole runs out over the edge there is nothing to hold a ring.
      const gap=o.findIndex((p,i)=>!on(p)&&on(o[(i+1)%n_])),run=gap<0?[...o,o[0],o[1]]:[...o.slice(gap+1),...o.slice(0,gap+1)].filter(on),line=run.map(([x,n])=>at(x,n,y-.03)),close=gap>=0
      sweep(s,line.map(p=>hoop(p,.10,.075)),ink(brass),{sides:9,divisions:line.length*2,close,bend:0})
      sweep(s,line.map(p=>hoop(p.clone().setY(y-.16),.075,.16)),ink(0x7d6233),{sides:8,divisions:line.length*2,close,bend:0})
   }
   // A handrail of wood on turned spindles, with a round post at every corner.
   private fences(){
      const {grain}=this,tone=new T.Color(honey),turned=new T.Color(0xc48f4e)
      for(const l of rails){
         if(!inTower(l[0].x,-l[0].z,l[0].y,-.05))continue
         for(let i=0;i<l.length;i++){
            const p=l[i]
            sweep(grain,[[.085,0],[.085,.24],[.055,.30],[.075,.60],[.055,.90],[.09,.96],[.09,1.08],[.05,1.12],[.10,1.20],[.085,1.28],[.02,1.33]].map(([r,h])=>hoop(p.clone().setY(p.y+h),r)),tone,{sides:12,divisions:20,length:.6,bend:0})
            if(!i)continue
            const a=l[i-1],d=new V().subVectors(p,a),n=Math.max(1,Math.round(d.length()/.44)),up=(f:number,h:number)=>a.clone().addScaledVector(d,f).setY(a.y+h)
            sweep(grain,[hoop(up(0,1.03),.075,.05),hoop(up(1,1.03),.075,.05)],tone,{sides:9,divisions:1,length:.8});sweep(grain,[hoop(up(0,.12),.045,.04),hoop(up(1,.12),.045,.04)],tone,{sides:7,divisions:1,length:.8})
            for(let k=1;k<n;k++){const c=up(k/n,0);this.spindle.lathe(c.x,-c.z,[[.022,c.y+.14],[.04,c.y+.24],[.022,c.y+.32],[.048,c.y+.52],[.026,c.y+.72],[.034,c.y+.84],[.022,c.y+.99]],turned,8)}
         }
      }
   }
   // Paper lanterns, big and small, wherever something hangs from a cord.
   private lights(){
      const {glow,grain,s}=this,tones=[0xffb45a,0xffc878,0xff9a58,0xffd596];let i=0
      for(const l of lamps){
         if(!l.tower||!l.drop)continue
         const k=(l.reach??10)>14?1.2:(l.reach??10)>10?.95:.72,y=l.y+.1,round:[number,number][]=[],c=ink(tones[i++%4]),f=glow.count,sides=30
         for(let j=0;j<=14;j++){const g=j/14*Math.PI,rib=1+.028*Math.cos(j*Math.PI);round.push([Math.max(.16,Math.sin(g)*.60)*k*rib,y+.52*k-Math.cos(g)*.52*k])}
         round.forEach(([r,h],j)=>{for(let q=0;q<=sides;q++){const g=q/sides*TAU;glow.point(at(l.x+Math.cos(g)*r,l.n+Math.sin(g)*r,h),c,j/14*10*.1*7,q/sides,1)}})
         glow.join(f,sides,14)
         for(const [h,e] of [[y,-1],[y+1.04*k,1]] as const)s.iron.lathe(l.x,l.n,[[.10*k,h+.10*e*k],[.21*k,h+.08*e*k],[.22*k,h],[.19*k,h-.04*e*k]],brass,18)
         grain.cord(at(l.x,l.n,y+1.1*k),at(l.x,l.n,Math.min(l.y>ceil?93:ceil-.4,l.y+l.drop)),.022,0x5a3f28,0)
         // A tassel, so that one can see which way the air goes.
         this.enamel.lathe(l.x,l.n,[[.02,y-.10*k],[.055*k,y-.14*k],[.05*k,y-.22*k],[.035*k,y-.25*k],[.085*k,y-.60*k],[0,y-.60*k]],[rose,teal,0xd9a21f][i%3],10)
      }
   }
   private column(c:V,r:number,y0:number,y1:number){
      const {grain,s}=this,p=(y:number)=>c.clone().setY(y)
      sweep(grain,[hoop(p(y0),r),hoop(p((y0+y1)/2),r*.96),hoop(p(y1),r*.9)],new T.Color(honey).multiplyScalar(this.dice(.9,1.06)),{sides:14,divisions:24,length:.8,ribs:a=>1+.035*Math.cos(a*8)})
      for(const [y,k] of [[y0+.2,1.5],[41,1.24],[52.2,1.24],[63.2,1.24],[y1-.2,1.45]] as const)s.slab.lathe(c.x,-c.z,[[r*.9,y-.34],[r*k*.94,y-.26],[r*k,y-.08],[r*k*.96,y+.08],[r*1.08,y+.2],[r*.9,y+.3]],0xc9b083,16)
   }
   // Pigeonholes: boards that cross, and in nearly every hole some letters
   // that are still waiting.
   private cabinet(w:Wall,o:Opening){
      const {s,paper}=this,r=this.dice,deep=.74,inks=[paper_,paper_,0xf6ecd2,0xe3c9a0,0xe8b9a2,0xb9cdd2,kraft]
      const back=(d:Smith,c:number)=>{
         const k=d.count,t=ink(c),line:[number,number][]=[[o.mid-half,o.y0]]
         for(let i=0;i<=14;i++){const u=o.mid-half*Math.cos(i/14*Math.PI);line.push([u,archY(o,u)])}
         line.push([o.mid+half,o.y0])
         d.point(w.face(o.mid,o.y0+2,deep),t,0,0,.55,0,0)
         for(const [u,y] of line)d.point(w.face(u,y,deep),t,u-o.mid,y,.5,0,0)
         for(let i=1;i<=line.length;i++){const j=i%line.length+1;w.flip?d.triangle(k,k+i,k+j):d.triangle(k,k+j,k+i)}
      }
      back(s.board,0x5a4030)
      // It stands on a board, with a lip that keeps the letters in.
      block(s.board,w,o.mid-half-.04,o.mid+half+.04,o.y0-.07,o.y0+.03,-.07,deep,0x8a5f38)
      const cols=9,wide=2*half/cols,rows=Math.floor((o.y1+rise-o.y0)/.62),tall=.62,span=(y:number)=>y<=o.y1?half:half*Math.sqrt(Math.max(0,1-((y-o.y1)/rise)**2))
      for(let i=1;i<cols;i++){const u=o.mid-half+wide*i;block(s.board,w,u-.028,u+.028,o.y0,archY(o,u),.06,deep,i%3?0x8a5f38:0x9c6e42,'nbt'.replace('n',''))}
      for(let j=1;j<=rows;j++){const y=o.y0+tall*j,h=span(y+.03);if(h<.4)continue;block(s.board,w,o.mid-h,o.mid+h,y-.026,y+.026,.03,deep,j%4?0x8a5f38:0x9c6e42)}
      for(let i=0;i<cols;i++)for(let j=0;j<=rows;j++){
         const u=o.mid-half+wide*(i+.5),y=o.y0+tall*j+(j?.03:.01)
         if(span(y+.45)<Math.abs(u-o.mid)+wide*.5||r()<.2)continue
         const c=new T.Color(inks[Math.floor(r(0,inks.length-.01))]).multiplyScalar(r(.8,1.05)),k=r()
         if(k<.56){let h=0;const n=1+Math.floor(r(0,3.9));for(let q=0;q<n;q++){const t=r(.05,.11),e=r(.0,.12);block(paper,w,u-wide*.40+r(0,.05),u+wide*.40-r(0,.05),y+h,y+h+t,.10+e,deep-.12,q%2?c:c.clone().multiplyScalar(.9),k_(w));h+=t+.004}}
         else if(k<.9){const n=2+Math.floor(r(0,4)),a=u-wide*.36;for(let q=0;q<n;q++){const e=r(.0,.10);block(paper,w,a+q*.075,a+q*.075+.045,y,y+r(.32,.48),.08+e,deep-.14,q%2?c:c.clone().multiplyScalar(.86),k_(w))}}
         else{block(paper,w,u-wide*.34,u+wide*.34,y,y+.36,.10,deep-.1,kraft,k_(w));block(this.enamel,w,u-.03,u+.03,y,y+.365,.09,deep-.1,rose,k_(w))}
      }
   }
   // An enamel sign: an oval plate with a rolled rim.
   private shield(c:V,x:V,z:V,a:number,b:number,colour:number,rim:number){
      const {enamel}=this,y=new V(0,1,0),k=enamel.count,n=40,t=ink(colour),e=ink(rim),p=(g:number,f:number,h:number)=>{const s=Math.sin(g),q=Math.cos(g),pow=(v:number)=>Math.sign(v)*Math.abs(v)**.72;return c.clone().addScaledVector(x,pow(q)*a*f).addScaledVector(y,pow(s)*b*f).addScaledVector(z,h)}
      enamel.point(c.clone().addScaledVector(z,.07),t,0,0,1)
      for(const [f,h,o] of [[.86,.06,t],[.9,.055,e],[.96,.085,e],[1,.05,e],[.99,-.02,e]] as const)for(let i=0;i<=n;i++)enamel.point(p(i/n*TAU,f,h),o,0,0,1)
      for(let i=0;i<n;i++)enamel.triangle(k,k+1+i,k+2+i)
      for(let j=0;j<4;j++)for(let i=0;i<n;i++){const q=k+1+j*(n+1)+i;enamel.quad(q,q+n+1,q+n+2,q+1)}
   }
   // ----------------------------------------------- ribs of wood, and lamps
   private vault(){
      const {grain,s}=this,rib=(a:V,b:V,w=.34)=>{
         // A quarter of a circle, up from a column and over into the ceiling.
         const line:V[]=[];for(let i=0;i<=8;i++){const g=i/8*Math.PI/2;line.push(new V(mix(a.x,b.x,1-Math.cos(g)),mix(a.y,b.y,Math.sin(g)),mix(a.z,b.z,1-Math.cos(g))))}
         sweep(grain,line.map((p,i)=>hoop(p,w*(1.05-.2*i/8),w*.8)),new T.Color(honey).multiplyScalar(this.dice(.86,1.04)),{sides:9,divisions:16,length:.9})
      }
      for(const w of walls)for(const u of [-8,0,8]){
         if(w.name==='n'&&u===0)continue
         // Over the landing at the foot of the clock stairs somebody walks: only
         // a short knee under the ceiling there, higher than his head.
         if(landing(w.face(u,0,0))){rib(w.face(u,77.5,-.1),w.face(u,ceil-.4,-1.5),.24);continue}
         rib(w.face(u,71.6,-.2),w.face(u,ceil-.45,-6.6))
         for(const k of [-1,1])rib(w.face(u,72.6,-.2),w.face(u+k*3.8,ceil-.35,-1.2),.2)
      }
      for(const x of [x0,x1])for(const n of [n0,n1])if(landing(at(x,n,0)))rib(at(mix(x,mx,.01),mix(n,mn,.01),77.3),at(mix(x,mx,.11),mix(n,mn,.11),ceil-.4),.3);else rib(at(mix(x,mx,.02),mix(n,mn,.02),71),at(mix(x,mx,.42),mix(n,mn,.42),ceil-.45),.44)
      // Beams across, and boards between them.
      for(const u of [-8,0,8]){
         if(u!==0)grain.beam(at(mx+u,n0,ceil-.36),at(mx+u,n1,ceil-.36),.30,.34,honey,0,1)
         else{grain.beam(at(mx,n0,ceil-.36),at(mx,-68,ceil-.36),.3,.34,honey,0,1);grain.beam(at(mx,-56,ceil-.36),at(mx,n1,ceil-.36),.3,.34,honey,0,1)}
         grain.beam(at(x0,mn+u,ceil-.34),at(u===0?46:steps.x-1.7,mn+u,ceil-.34),.26,.32,honey,0,1);if(u===0)grain.beam(at(54,mn,ceil-.34),at(steps.x-1.7,mn,ceil-.34),.26,.32,honey,0,1)
      }
      const hole={a:steps.x-1.4,b:steps.x+1.4}
      for(let i=0;i<40;i++){
         const n=n0+(n1-n0)*i/40,m=n0+(n1-n0)*(i+1)/40,c=ink(0x9b7347).clone().multiplyScalar(this.dice(.8,1.1)),open=m>steps.n0+.02&&n<steps.n1-.02
         if(!open)s.board.box(x0,x1,n+.01,m-.01,ceil-.06,ceil+.04,c,{skip:'tew'});else{s.board.box(x0,hole.a,n+.01,m-.01,ceil-.06,ceil+.04,c,{skip:'tw'});s.board.box(hole.b,x1,n+.01,m-.01,ceil-.06,ceil+.04,c,{skip:'te'})}
      }
      for(const [a,b,c,d] of [[hole.a-.16,hole.a,steps.n0,steps.n1],[hole.b,hole.b+.16,steps.n0,steps.n1],[hole.a-.16,hole.b+.16,steps.n0-.16,steps.n0],[hole.a-.16,hole.b+.16,steps.n1,steps.n1+.16]] as const)s.board.box(a,b,c,d,ceil-.1,floor+.06,0x7b5432)
   }
   // Under every loft: a round edge, bent braces, and strings of letters that
   // somebody pegged up to dry.
   private lofts(){
      const {grain,enamel}=this,r=this.dice
      const edge=(a:[number,number],b:[number,number],y:number)=>{grain.beam(at(a[0],a[1],y-.16),at(b[0],b[1],y-.16),.17,.21,walnut,0,1)}
      const brace=(wall_:V,out:V)=>{const line:V[]=[];for(let i=0;i<=7;i++){const g=i/7*Math.PI/2;line.push(new V(mix(wall_.x,out.x,1-Math.cos(g)),mix(wall_.y,out.y,Math.sin(g)),mix(wall_.z,out.z,1-Math.cos(g))))}
         sweep(grain,line.map((p,i)=>hoop(p,.21-.05*i/7,.17)),new T.Color(walnut).multiplyScalar(r(.9,1.12)),{sides:8,divisions:12,length:.9})}
      const bunting=(a:V,b:V,n:number)=>{
         const drop=.35+.07*a.distanceTo(b),p=(f:number)=>{const q=a.clone().lerp(b,f);q.y-=4*drop*f*(1-f);return q}
         grain.cord(a,b,.014,0x9a835f,drop)
         const x=b.clone().sub(a).setY(0).normalize(),z=new V(x.z,0,-x.x)
         for(let i=0;i<n;i++){
            const f=(i+.6)/(n+.2),c=p(f),t=r(-.12,.12),y=new V(0,1,0).addScaledVector(x,t).normalize(),e=new V().crossVectors(y,z)
            this.paper.solid(c.clone().addScaledVector(y,-.17),e,y,z,.20,.14,.008,new T.Color([paper,0xf6ecd2,0xe8b9a2,0xb9cdd2][i%4]))
            enamel.solid(c.clone().addScaledVector(y,-.02),e,y,z,.018,.05,.016,[rose,teal,0xd9a21f][i%3])
         }
      }
      // West loft, ledge, east loft, reception, street and what belongs to it.
      edge([westLoft.x1,westLoft.n0],[westLoft.x1,westLoft.n1],westLoft.y);edge([x0,westLoft.n1],[westLoft.x1,westLoft.n1],westLoft.y);edge([x0,westLoft.n0],[westLoft.x1,westLoft.n0],westLoft.y)
      for(const n of [-67.6,-62.4,-57.4])brace(at(x0+.1,n,westLoft.y-3.6),at(westLoft.x1-.5,n,westLoft.y-.45))
      for(const n of [-65.4,-61.2,-57])brace(at(x1-.1,n,ledgeA.y-3.2),at(ledgeA.x0+.5,n,ledgeA.y-.45))
      edge([ledgeA.x0,ledgeA.n0],[ledgeA.x0,ledgeA.n1],ledgeA.y);edge([ledgeA.x0,ledgeA.n1],[x1,ledgeA.n1],ledgeA.y);edge([ledgeA.x0,ledgeA.n0],[x1,ledgeA.n0],ledgeA.y)
      for(const n of [-68.4,-64,-60,-55.8])brace(at(x1-.1,n,eastLoft.y-3.4),at(eastLoft.x0+.5,n,eastLoft.y-.45))
      edge([eastLoft.x0,eastLoft.n0],[eastLoft.x0,eastLoft.n1],eastLoft.y);edge([eastLoft.x0,eastLoft.n1],[x1,eastLoft.n1],eastLoft.y);edge([eastLoft.x0,eastLoft.n0],[x1,eastLoft.n0],eastLoft.y)
      edge([x0,reception.n0],[62,reception.n0],reception.y);edge([62,-55.2],[x1,-55.2],reception.y)
      for(const x of [36,42,58,64])brace(at(x,n1-.1,reception.y-5.4),at(x,reception.n0+.5,reception.y-.45))
      edge([x0,-71.4],[street.x0,-71.4],street.y);edge([street.x0,street.n1+.15],[street.x1,street.n1+.15],street.y-.6);edge([street.x1,-71.4],[street.x1,arm.n0],street.y);edge([arm.x0,arm.n1],[x1,arm.n1],street.y)
      for(const x of [36,40.2,44.6,49,53.2,57.6,62.4])brace(at(x,n0+.1,street.y-4),at(x,-72.3,street.y-.7))
      for(const n of [-62,-68.6])brace(at(x1-.1,n,eastEnd.y-3.4),at(eastEnd.x0+.4,n,eastEnd.y-.5))
      for(const x of [48.6,55.4])brace(at(x,n1-.1,crown.y-7.4),at(x,crown.n0+3,crown.y-.4))
      edge([crown.x0,crown.n0],[crown.x1,crown.n0],crown.y);edge([crown.x0,crown.n0],[crown.x0,crown.n1],crown.y);edge([crown.x1,crown.n0],[crown.x1,crown.n1],crown.y)
      for(const x of [58.6,64])brace(at(x,n0+.1,shelf.y-4.4),at(x,shelf.n1-.5,shelf.y-.45))
      edge([shelf.x0,shelf.n0],[shelf.x0,shelf.n1],shelf.y);edge([shelf.x0,shelf.n1],[62.2,shelf.n1],shelf.y)
      bunting(at(36,-54,45.4),at(47,-54.4,45.2),12);bunting(at(53.6,-55,45.6),at(61,-56.4,46.6),8)
      bunting(at(x0+.6,-69.6,50.4),at(46.4,-73,50.8),13);bunting(at(53.4,-72.6,50.6),at(65.2,-70.2,50.6),12)
      bunting(at(40.6,-55.6,56.6),at(47.4,-49,56.8),9);bunting(at(53.2,-52,56.6),at(60,-55.4,56),8)
      bunting(at(47,-55.4,74),at(35,-52,74.4),12);bunting(at(57,-56,74.2),at(65,-60,74.2),9);bunting(at(38,-64,66.4),at(47.2,-60.4,69),10)
   }
   // The reception: a counter, scales, sacks and parcels, and a big carpet.
   private bench(){
      const {s,enamel,grain,paper}=this,Y=reception.y
      for(const [a,b] of [[at(35.4,-46.7,Y),at(39.4,-46.7,Y)]] as const){
         for(let i=0;i<=3;i++){const p=a.clone().lerp(b,i/3);grain.beam(p,p.clone().setY(Y+1.02),.09,.09,walnut)}
         grain.beam(a.clone().add(new V(-.3,1.08,0)),b.clone().add(new V(.3,1.08,0)),.62,.09,honey,0,1)
         s.board.box(35.2,39.6,-46.5,-46.35,Y+.1,Y+.98,0x8a5f38)
      }
      // A carpet runner from the door to the shaft, frayed at both ends.
      const mat=(x_0:number,x_1:number,n_0:number,n_1:number,y:number,c:number,e:number)=>{
         enamel.box(x_0,x_1,n_0,n_1,y+.002,y+.026,c,{skip:'b'});enamel.box(x_0+.14,x_1-.14,n_0+.14,n_0+.26,y+.02,y+.032,e,{skip:'b'});enamel.box(x_0+.14,x_1-.14,n_1-.26,n_1-.14,y+.02,y+.032,e,{skip:'b'})
         enamel.box(x_0+.14,x_0+.26,n_0+.26,n_1-.26,y+.02,y+.032,e,{skip:'b'});enamel.box(x_1-.26,x_1-.14,n_0+.26,n_1-.26,y+.02,y+.032,e,{skip:'b'})
         for(let x=x_0+.05;x<x_1;x+=.11)for(const [n,k] of [[n_0,-1],[n_1,1]] as const)enamel.box(x-.018,x+.018,Math.min(n,n+k*.12),Math.max(n,n+k*.12),y+.002,y+.016,cream,{skip:'b'})
      }
      mat(48.6,51.4,-52.6,-46.6,Y,0x8f3b30,0xe0b050);mat(35.2,37.8,-61,-57,westLoft.y,0x35606b,0xe0c080);mat(62.6,65.2,-67.4,-64.2,eastLoft.y,0x5c7a3c,0xe8d08a)
      for(const [x,n,y,k,t] of heaps)this.sack(x,n,y,k,t)
      for(const [x,n,y,w,h,t,c,q] of boxes)this.packet(at(x,n,y),w,h,t,c,q)
      // Loose sheets that nobody has picked up.
      const r=this.dice
      for(const [x,n,y,wx,wn,m] of [[41,-49.6,Y,6,2.6,14],[57,-50.4,Y,3,2,7],[37,-62,westLoft.y,2.4,5,10],[62.8,-62,ledgeA.y,2.2,3.6,7],[62.6,-61.6,eastLoft.y,2.6,6,9],[36,-74.6,street.y,1.8,2.4,6],[63.4,-70,street.y,1.8,6,9],[52,-57.8,crown.y,4,2,8],[61.6,-73.4,shelf.y,3,3.6,8],[46,-62,floor,10,12,18]] as const)for(let i=0;i<m;i++){
         const g=r(0,TAU);paper.block(at(x+r(-wx,wx),clamp(n+r(-wn,wn),n0+.3,n1-.3),y+.012+.004*i),.42,.012,.29,g,new T.Color([paper_,0xf6ecd2,0xe8b9a2,0xb9cdd2][i%4]))
      }
   }
   private sack(x:number,n:number,y:number,k:number,turn:number){
      const c=new T.Color(0xb79a6c).multiplyScalar(this.dice(.86,1.1)),h=1.05*k
      this.enamel.lathe(x,n,[[0,y],[.36*k,y+.02],[.47*k,y+.16*k],[.49*k,y+.40*k],[.41*k,y+.66*k],[.22*k,y+.82*k],[.15*k,y+.88*k],[.17*k,y+.93*k],[.27*k,y+h],[.24*k,y+h+.02],[.12*k,y+.95*k]],c,18)
      this.grain.lash(at(x,n,y+.87*k),.135*k,.02,2.2)
      mark(this.enamel,1,flatOn(at(x+Math.sin(turn)*.475*k,n-Math.cos(turn)*.475*k,y+.36*k),new V(Math.cos(turn),0,-Math.sin(turn)),new V(0,1,0),new V(Math.sin(turn),0,Math.cos(turn))),.13*k,0x7a4a2c,0x5a3420)
   }
   // A parcel: soft corners, and a ribbon both ways with a bow on top.
   private packet(c:V,w:number,h:number,turn:number,colour:number,ribbon:number){
      const {paper,enamel}=this,s=Math.sin(turn),k=Math.cos(turn),X=new V(k,0,-s),Y=new V(0,1,0),Z=new V(s,0,k),m=c.clone().setY(c.y+h/2)
      paper.solid(m,X,Y,Z,w/2,h/2,w*.4,colour)
      enamel.solid(m,X,Y,Z,w*.055,h/2+.012,w*.4+.012,ribbon);enamel.solid(m,X,Y,Z,w/2+.012,h/2+.013,w*.05,ribbon)
      for(const q of [-1,1])sweep(enamel,[hoop(c.clone().setY(c.y+h+.02),.03*w),hoop(c.clone().addScaledVector(X,q*.17*w).setY(c.y+h+.16*w),.055*w,.03*w),hoop(c.clone().addScaledVector(X,q*.27*w).setY(c.y+h+.06*w),.05*w,.03*w),hoop(c.clone().setY(c.y+h+.03),.02*w)],new T.Color(ribbon),{sides:6,divisions:9})
   }
   // -------------------------------------------------------- tubes of glass
   private pipes(){
      const {glass,s,enamel}=this,p=new V(),d=new V(),R=.94
      const done=new Set<string>()
      for(const c of courses){
         const n=Math.ceil(c.long/.8),line=[...Array(n+1)].map((_,i)=>c.point(c.long*i/n,new V()))
         // The three from the reception begin as one.
         const from=c.o.id==='toEast'||c.o.id==='toSouth'?6:0
         sweep(glass,line.slice(Math.max(0,from-1)).map(q=>hoop(q,R)),ink(0xffffff),{sides:16,divisions:line.length-1-Math.max(0,from-1),close:false,bend:0})
         for(let at_=from*.8+.9;at_<c.long-.5;at_+=2.3){c.point(at_,p);c.along(at_,d);this.collar(p,d)}
         c.point(c.long,p);c.along(c.long-.2,d);this.trumpet(p,d)
         const key=c.o.mouth.join()
         if(done.has(key))continue
         done.add(key)
         // The mouth: a brass horn low over the floor, and its sign.
         const [ix,iz]=[c.o.in[0],-c.o.in[1]],m=at(c.o.mouth[0],c.o.mouth[1],c.o.mouth[2]),q=c.point(0,new V()),to=c.along(.1,new V())
         this.trumpet(q,to.clone().negate())
         s.iron.lathe(m.x,-m.z,[[1.06,m.y+.004],[1.02,m.y+.05],[.9,m.y+.05],[.86,m.y+.02],[0,m.y+.018]],brass,26)
         const back=m.clone().add(new V(ix*.95,2.7,iz*.95)),x=new V(iz,0,-ix).negate(),z=new V(-ix,0,-iz)
         if(c.o.id!=='toWest'){this.shield(back,x,z,.62,.62,c.o.mark===3?0x35564a:c.o.mark===1?0x6b4a24:teal,cream);if(c.o.mark)mark(enamel,c.o.mark,flatOn(back.clone().addScaledVector(z,.08),x,new V(0,1,0),z),.36);else this.arrow(back.clone().addScaledVector(z,.08),x,z)}
         else [1,2,3].forEach((k,i)=>{const b=back.clone().addScaledVector(x,(i-1)*1.25).setY(back.y+(i===1?.5:.2));this.shield(b,x,z,.54,.54,teal,cream);mark(enamel,k as 1|2|3,flatOn(b.clone().addScaledVector(z,.08),x,new V(0,1,0),z),.31)})
      }
   }
   private arrow(c:V,x:V,z:V){
      const y=new V(0,1,0),f=flatOn(c,x,y,z),t=new T.Color(cream)
      sweep(this.enamel,[hoop(f(0,-.34,.03),.06),hoop(f(0,.2,.03),.06)],t,{sides:7,divisions:2});for(const k of [-1,1])sweep(this.enamel,[hoop(f(k*.24,.06,.03),.055),hoop(f(0,.34,.03),.06)],t,{sides:7,divisions:2})
   }
   private collar(c:V,d:V){this.hoops.push(facing(c,d))}
   // Flared like the end of a horn.
   private trumpet(c:V,d:V){this.horns.push(facing(c,d))}
   private brasses(inner:T.Group){
      const R=.94,collar=new Smith(818),horn=new Smith(8181),n=44,m=8,t=ink(brass),dim=ink(0xa9843c)
      // What was measured along the paint of the horns begins at nought, so the hoops stay below it.
      for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const g=i/n*TAU,h=j/m*TAU+Math.PI,a=R+.03+.055*Math.cos(h);collar.point(new V(Math.cos(g)*a,Math.sin(g)*a,.0825*Math.sin(h)),t,i/n,-2+.43*j/m,1,0,.35)}
      collar.join(0,m,n)
      // From the rolled edge at the back over the outside to the lip, down the flare, over a bead, and along the band.
      const back=R-.03,line:[number,number,number][]=[[R+.02,-.555,.8],[R+.06,-.54,1],[R+.078,-.50,1],[R+.06,-.462,.6],[R+.045,-.44,0],[R+.05,-.22,0],[R+.078,-.19,.9],[R+.07,-.155,.3],[R+.155,-.02,0],[R+.225,.085,0],[R+.265,.135,0],
         [R+.29,.142,.8],[R+.325,.17,1],[R+.322,.212,1],[R+.285,.235,1],[R+.248,.215,.7],[R+.232,.18,0],[R+.12,.0,0],[R+.03,-.13,0],[R-.015,-.165,.2],[R-.052,-.188,1],[R-.052,-.216,1],[back,-.236,0],[back,-.44,0],[R-.052,-.458,1],[R-.054,-.492,1],[R-.03,-.535,.9],[R+.02,-.555,.8]]
      const along:number[]=[0];line.forEach(([r,z],j)=>{if(j)along.push(along[j-1]+Math.hypot(r-line[j-1][0],z-line[j-1][1]))})
      line.forEach(([r,z,worn],j)=>{for(let i=0;i<=n;i++){const g=i/n*TAU;horn.point(new V(Math.cos(g)*r,Math.sin(g)*r,z),j<16?t:dim,i/n,along[j],worn>0?1:j>16?.80:.9,0,worn)}})
      horn.join(0,n,line.length-1)
      // Four rivets to a plate, eight plates to a round. Their heads look inwards.
      for(let k=0;k<32;k++){
         const g=(k+.5)/32*TAU,c=Math.cos(g),q=Math.sin(g),first=horn.count,sides=8,rings=[[.030,0],[.025,.013],[.012,.021]] as const
         for(const [r,h] of rings)for(let i=0;i<sides;i++){const f=i/sides*TAU,x=r*Math.cos(f);horn.point(new V(c*(back-h)-q*x,q*(back-h)+c*x,-.338-r*Math.sin(f)),t,(k+.5)/32,along[22]+.1,h?1:.5,1,h?.7:0)}
         for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){const e=first+j*sides,o=(i+1)%sides;horn.quad(e+i,e+o,e+sides+o,e+sides+i)}
         const top=first+sides*(rings.length-1);for(let i=1;i<sides-1;i++)horn.triangle(top,top+i,top+i+1)
      }
      const round=material(this.lamplight,shy+turnedBrass({flare:[along[16],along[18]],band:[along[22],along[23]]}))
      // These fittings stay fixed. Visibility can select individual hoops and horns in every view.
      for(const [d,all,name] of [[collar,this.hoops,'Hoops round the tubes'],[horn,this.horns,'Horns of the tubes']] as const){const o=new T.InstancedMesh(closed(d.geometry()),round,all.length);o.name=name;all.forEach((q,i)=>o.setMatrixAt(i,q));o.computeBoundingSphere();inner.add(o)}
   }
   // --------------------------------------------------- the stamping street
   private lane(){
      const {s,glass,grain,enamel}=this,{x0:a,x1:b,n0:c,n1:d,y,roof,mid}=street,skin=(x:number)=>{for(const n of [c,d])s.iron.beam(at(x,n,y-.1),at(x,n,roof),.13,.13,brass,{skip:'tb'})}
      // Hoops of brass over the belt with panes between, like a greenhouse.
      const bows=Math.round((b-a)/2.45)
      for(let i=0;i<=bows;i++){
         const x=a+(b-a)*i/bows,line:V[]=[]
         for(let k=0;k<=10;k++){const g=k/10*Math.PI;line.push(at(x,mid-(d-c)/2*Math.cos(g)*1.02,roof-1.1+1.35*Math.sin(g)))}
         this.cage.tube([at(x,c,y-.2),...line,at(x,d,y-.2)],.07,brass,{turn:.05,sides:8,steps:1})
         if(i===bows)break
         const e=a+(b-a)*(i+1)/bows,k=glass.count
         for(const q of [x+.05,e-.05])for(let j=0;j<=12;j++){const p=j===0?at(q,d,y+.1):j===12?at(q,c,y+1.1):line[10-Math.round((j-1)*10/10)].clone().setX(q);glass.point(p,ink(0xffffff),q,j*.6,1)}
         glass.join(k,12,1)
      }
      void skin
      for(const n of [c+.02,d+.13]){grain.beam(at(a,n,y+.02),at(b,n,y+.02),.16,.24,walnut,0,1)}
      s.iron.box(a,b,c,d,y-.72,y-.42,0x3a2c26);for(let x=a+.5;x<b;x+=1.1)s.iron.drum(at(x,c+.05,y-.22),at(x,d-.05,y-.22),.17,steel,{sides:12})
      // A frame for each gate, with its picture over it.
      for(const f of flaps){
         if(f.id==='flapNone')continue
         const z=new V(-f.way[0],0,f.way[1]),x=new V(z.z,0,-z.x),o=at(f.x,f.n,f.y),h=f.half+.12,side=(k:number,q:number)=>o.clone().addScaledVector(x,k*h).setY(f.y+q),big=f.half>2
         for(const k of [-1,1])s.iron.tube([side(k,0),side(k,f.high+.1)],big?.13:.10,brass,{sides:10,caps:true})
         const bow:V[]=[];for(let i=0;i<=12;i++){const g=i/12*Math.PI;bow.push(o.clone().addScaledVector(x,-Math.cos(g)*h).setY(f.y+f.high+.1+Math.sin(g)*(big?.35:.62)))}
         s.iron.tube(bow,big?.13:.10,brass,{turn:.05,sides:10,steps:1})
         const c_=o.clone().setY(f.y+f.high+(big?-.05:.55)).addScaledVector(z,big?.22:.16)
         if(big){for(const q of [1,-1]){const e=o.clone().setY(f.y+f.high-.2).addScaledVector(z,.2*q),zz=z.clone().multiplyScalar(q),xx=x.clone().multiplyScalar(q);this.shield(e,xx,zz,.72,.72,teal,cream);mark(enamel,f.mark,flatOn(e.clone().addScaledVector(zz,.08),xx,new V(0,1,0),zz),.42)}}
         else{this.shield(c_,x,z,.6,.6,teal,cream);mark(enamel,f.mark,flatOn(c_.clone().addScaledVector(z,.08),x,new V(0,1,0),z),.36)}
      }
      // The three cages round the ring: bars that bend together at the top.
      for(const o of [south,westDeck,northDeck]){
         const across=o===westDeck?'n':'x',lo=across==='x'?o.x0:o.n0,hi=across==='x'?o.x1:o.n1,q0=across==='x'?o.n0:o.x0,q1=across==='x'?o.n1:o.x1,p=(u:number,q:number,h:number)=>across==='x'?at(u,q,h):at(q,u,h),half_=(hi-lo)/2,m=(lo+hi)/2
         for(let q=q0+.1;q<=q1;q+=.62){const line:V[]=[p(lo+.06,q,ring.y)];for(let i=0;i<=10;i++){const g=i/10*Math.PI;line.push(p(m-Math.cos(g)*(half_-.06),q,ring.y+3.2+Math.sin(g)*1.5))}line.push(p(hi-.06,q,ring.y));this.cage.tube(line,.032,brass,{turn:.05,sides:5,steps:1})}
         const end=o===northDeck||across==='n'&&false?q0+.14:q1-.14
         for(let u=lo+.3;u<hi;u+=.46){const c_=Math.abs(u-m)<1.2?ring.y+2.5:ring.y,h=ring.y+3.2+1.5*Math.sqrt(Math.max(0,1-((u-m)/half_)**2));this.cage.tube([p(u,end,c_),p(u,end,h)],.03,brass,{sides:5})}
         for(const h of [1.1,3.2])for(const u of [lo+.06,hi-.06])this.cage.tube([p(u,q0,ring.y+h),p(u,q1,ring.y+h)],.045,brass,{sides:6})
      }
   }
   // ------------------------------------------- what the trays hang from
   private heart(){
      const {s,grain}=this,{x,n,low,high,off}=spine
      // Two posts on either side of the chain, from the letters to the crown.
      for(const k of [-1,1]){
         const m=n+k*1.7
         sweep(grain,[hoop(at(x,m,foot),.34),hoop(at(x,m,52),.30),hoop(at(x,m,high+1),.26)],new T.Color(honey),{sides:12,divisions:30,length:.8})
         for(const y of [low,high]){s.iron.drum(at(x,m-.34,y),at(x,m+.34,y),.52,brass,{sides:20});s.iron.drum(at(x,m-.44,y),at(x,m+.44,y),.22,dark,{sides:12})}
         for(let y=36;y<high-3;y+=7.6)s.iron.lathe(x,m,[[.32,y-.16],[.42,y-.12],[.42,y+.12],[.32,y+.16]],brass,14)
         sweep(grain,[hoop(at(x,m,high+1),.26),hoop(at(x,m+k*.6,high+3.6),.24),hoop(at(x,m+k*2.4,ceil-.5),.22)],new T.Color(honey),{sides:10,divisions:10})
      }
      s.iron.drum(at(x,n-1.9,low),at(x,n+1.9,low),.16,steel,{sides:12});s.iron.drum(at(x,n-1.9,high),at(x,n+1.9,high),.16,steel,{sides:12})
      for(const y of [low,high])for(const k of [-1,1]){const g=gear(20,.16,y===low?0x9a7a3a:brass,{spokes:6,rim:.16},off*2/20/.3376),m=g.mesh(this.paints.brass,'Sprocket');m.position.copy(at(x,n+k*1.32,y));m.userData.viewDistance=90;this.inner.add(m);this.spinners.push({node:m,speed:1/off})}
      // The track the ring runs on, and what carries it.
      const R=ring.r1-.35,y=ring.y-ring.thick-.16,line:V[]=[];for(let i=0;i<=56;i++){const g=i/56*TAU;line.push(at(ring.x+Math.sin(g)*R,ring.n+Math.cos(g)*R,y))}
      s.iron.tube(line,.15,steel,{turn:.02,sides:9,steps:1})
      for(let i=0;i<16;i++){const g=(i+.5)/16*TAU,c=at(ring.x+Math.sin(g)*R,ring.n+Math.cos(g)*R,y+.16),d=new V(Math.sin(g),0,-Math.cos(g));s.iron.drum(c.clone().addScaledVector(d,-.12),c.clone().addScaledVector(d,.12),.13,brass,{sides:12})}
      for(let i=0;i<4;i++){
         const g=i*Math.PI/2+Math.PI/4,d=new V(Math.sin(g),0,-Math.cos(g)),c=at(ring.x,ring.n,0),p=(r:number,h:number)=>c.clone().addScaledVector(d,r).setY(h)
         sweep(grain,[hoop(p(20.6,ring.y-9),.36),hoop(p(16.2,ring.y-3.4),.31),hoop(p(11.4,ring.y-1.2),.27),hoop(p(R+.1,y-.1),.22)],new T.Color(walnut),{sides:10,divisions:16,length:.8})
      }
   }
   private turntable(){
      const g=new T.Group(),b=new Smith(831),m=new Smith(832),e=new Smith(833),{r0,r1,thick}=ring,n=54,r=rng(77)
      g.name='Sorting ring'
      for(let i=0;i<n;i++){
         const a=i/n*TAU,c=(a+(i+1)/n*TAU)/2,d=new V(Math.sin(c),0,-Math.cos(c)),t=new V(-d.z,0,d.x),k=b.count,tone=new T.Color(i%9===4?0x9c5b3c:0xa87c4b).multiplyScalar(r(.84,1.1))
         // Every board is a wedge, and none of them is quite level.
         const w=(q:number)=>q*Math.PI/n-.012,h=r(-.006,.006),p=(q:number,s:number,y:number)=>new V().addScaledVector(d,q).addScaledVector(t,s*w(q)).setY(y),soft=.022
         const ringOf=[[r0+.22,-1,-.07],[r1-.22,-1,-.07],[r1-.22,1,-.07],[r0+.22,1,-.07]] as const
         for(const [q,s,y] of ringOf)b.point(p(q,s,y),tone,q-(r0+r1)/2,s*w(q),.8,(r1-r0)/2,.4)
         for(const [q,s] of ringOf)b.point(p(q+(q<6?soft:-soft),s*(1-soft/w(q)),h),tone,q-(r0+r1)/2,s*w(q),1,(r1-r0)/2,.4)
         b.quad(k+4,k+5,k+6,k+7);for(let j=0;j<4;j++){const j2=(j+1)%4;b.quad(k+j,k+j2,k+4+j2,k+4+j)}
      }
      const lip=(R:number,s:number)=>m.lathe(0,0,(s>0?[[R-.26,-thick],[R,-thick+.02],[R+.02,-thick+.1],[R+.02,-.06],[R,.012],[R-.04,.03],[R-.20,.03],[R-.24,.01],[R-.26,-.1]]:[[R+.26,-.1],[R+.24,.01],[R+.20,.03],[R+.04,.03],[R,.012],[R-.02,-.06],[R-.02,-thick+.1],[R,-thick+.02],[R+.26,-thick]]).slice(s>0?0:0) as [number,number][],brass,88)
      lip(r1,1);lip(r0,-1)
      b.lathe(0,0,[[r1-.24,-.1],[r1-.24,-thick+.03],[r0+.24,-thick+.03],[r0+.24,-.1]],0x5e432c,72)
      for(let i=0;i<44;i++){const a=i/44*TAU,d=new V(Math.sin(a),0,-Math.cos(a));m.solid(d.clone().multiplyScalar(r1+.07).setY(-.28),new V(-d.z,0,d.x),new V(0,1,0),d,.16,.12,.09,0xa8842f)}
      // Pictures let into the boards, and arrows that say which way it goes.
      for(let i=0;i<6;i++){const a=(i+.5)/6*TAU,d=new V(Math.sin(a),0,-Math.cos(a)),x=new V(-d.z,0,d.x),c=d.clone().multiplyScalar((r0+r1)/2).setY(.0);mark(e,(1+i%3) as 1|2|3,(p,q,z)=>c.clone().addScaledVector(x,p).addScaledVector(d,q).setY(.004+z*.10),.62)}
      g.add(b.mesh(this.paint.board,'Ring boards'),m.mesh(this.paint.iron,'Ring brass'),e.mesh(this.paints.enamel,'Ring pictures'))
      g.position.copy(at(ring.x,ring.n,ring.y))
      return moving(g)
   }
   // ------------------------------------------------------------ the bottom
   private bottom(){
      const {s,enamel,grain}=this,o=office
      // Letters, letters, letters. They are higher along the walls, and the
      // light only reaches the topmost.
      const b=this.heap,k=b.count,N=44,c=ink(0xffffff),r=this.dice
      for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
         const x=mix(x0,x1,i/N),n=mix(n0,n1,j/N),h=heapAt(x,n)
         b.point(at(x,n,h),c,0,0,mix(.72,1,smooth(foot,foot+1.2,h)),0,0)
      }
      b.join(k,N,N)
      // Those on top, which one can take in one's hand.
      const tones=[paper,0xf6ecd2,paper,0xe8b9a2,0xb9cdd2,kraft],X=new V(),Y=new V(),Z=new V()
      for(let i=0;i<1500;i++){
         const edge=r()<.6,a=r(0,1),b_=edge?Math.abs(r(0,1)*r(0,1))*.16:r(0,1),[u,v]=r()<.5?[a,r()<.5?b_:1-b_]:[r()<.5?b_:1-b_,a],x=mix(x0+.2,x1-.2,u),n=mix(n0+.2,n1-.2,v),h=heapAt(x,n)
         if(x>o.x0-.6&&x<o.x1+.6&&n>o.n0-.6)continue
         const g=r(0,TAU),slope=(heapAt(x+.1,n)-heapAt(x-.1,n))/.2,rise_=(heapAt(x,n+.1)-heapAt(x,n-.1))/.2
         Y.set(-slope+r(-.3,.3),1,rise_+r(-.3,.3)).normalize();X.set(Math.cos(g),0,Math.sin(g)).addScaledVector(Y,-(Math.cos(g)*Y.x+Math.sin(g)*Y.z)).normalize();Z.crossVectors(X,Y)
         this.paper.solid(at(x,n,h+r(.01,.07)),X,Z.negate(),Y,.225,.155,.011,ink(tones[Math.floor(r(0,5.99))]).clone().multiplyScalar(r(.84,1.06)),{skip:'n'})
      }
      s.brick.box(o.x0-.4,55.9,o.n0,o.n0+.4,o.y,o.top,post_,{skip:'b'});s.brick.box(58.1,o.x1+.4,o.n0,o.n0+.4,o.y,o.top,post_,{skip:'b'});s.brick.box(55.9,58.1,o.n0,o.n0+.4,o.y+2.4,o.top,post_)
      for(const x of [o.x0-.4,o.x1])s.brick.box(x,x+.4,o.n0+.4,o.n1,o.y,o.top,post_,{skip:'b'})
      for(let i=0;i<14;i++){const x=mix(o.x0-.55,o.x1+.55,i/14);s.board.box(x+.01,x+.82,o.n0-.25,o.n1,o.top,o.top+.16,ink(0x7b5432).clone().multiplyScalar(this.dice(.85,1.12)))}
      grain.beam(at(o.x0-.6,o.n0-.2,o.top-.05),at(o.x1+.6,o.n0-.2,o.top-.05),.2,.2,walnut,0,1)
      for(const x of [55.7,58.3])grain.beam(at(x,o.n0-.06,o.y),at(x,o.n0-.06,o.y+2.6),.13,.15,walnut);grain.beam(at(55.4,o.n0-.06,o.y+2.62),at(58.6,o.n0-.06,o.y+2.62),.16,.17,walnut,0,1)
      const c0=at(57,o.n0-.14,o.y+3.35),x=new V(-1,0,0).negate(),z=new V(0,0,1);this.shield(c0,x,z,1.5,.5,0x35564a,cream);mark(enamel,0,flatOn(c0.clone().addScaledVector(z,.08),x,new V(0,1,0),z),.3)
      for(const [x_,n_] of drawers){s.board.box(x_-.6,x_+.6,n_-.3,n_+.3,o.y,o.y+2.2,0x8a5f38,{skip:'b'});for(let q=0;q<4;q++){s.board.box(x_-.52,x_+.52,n_-.33,n_-.3,o.y+.14+q*.5,o.y+.56+q*.5,0xa87c4b);s.iron.drum(at(x_,n_-.4,o.y+.35+q*.5),at(x_,n_-.32,o.y+.35+q*.5),.05,brass,{sides:8})}}
      // Beams, braces, a window with a light in it, and a pot of flowers: some-
      // body has made himself at home down there.
      {
         const h=o.top,f=o.n0-.05,g_=(a:V,b_:V,w=.13)=>grain.beam(a,b_,w,w*.9,walnut,0,1)
         for(const x of [o.x0-.34,54.2,59.8,o.x1+.34])g_(at(x,f,o.y),at(x,f,h),.16)
         for(const [x,e] of [[52.2,53.9],[61.9,60.1]] as const){g_(at(x,f,o.y+2.1),at(e,f,h-.1),.11);g_(at(x-(x<57?.2:-.2),f,o.y+2.05),at(e+(x<57?.2:-.2),f,o.y+2.05),.12)}
         for(const n of [o.n0,(o.n0+o.n1)/2,o.n1-.2])for(const x of [o.x0-.46,o.x1+.46])g_(at(x,n,o.y),at(x,n,h),.15)
         for(const x of [o.x0-.46,o.x1+.46]){g_(at(x,o.n0,o.y+2.1),at(x,o.n1,o.y+2.1),.12);g_(at(x,o.n0,o.y),at(x,(o.n0+o.n1)/2,o.y+2.1),.10)}
         for(const x of [53.05,60.95]){
            this.glow.solid(at(x,f+.02,o.y+3.02),new V(1,0,0),new V(0,1,0),new V(0,0,1),.62,.52,.05,0xffb45a);for(const k of [-1,0,1])g_(at(x+k*.62,f-.06,o.y+2.46),at(x+k*.62,f-.06,o.y+3.58),.06);for(const k of [0,.55,1.1])g_(at(x-.66,f-.06,o.y+2.48+k),at(x+.66,f-.06,o.y+2.48+k),.06)
            s.board.box(x-.72,x+.72,f-.34,f-.04,o.y+2.12,o.y+2.38,0xa0683a)
         }
      }
      // The pipe that drips.
      s.iron.pipe([at(x0,-74.6,39.4),at(41,-74.6,39.4),at(41,-72.4,39.4),at(41,-72.4,38.6)],.22,copper,{turn:.5});s.iron.lathe(41,-72.4,[[1.35,foot+.02],[1.30,foot+.12],[1.18,foot+.13],[1.12,foot+.05],[0,foot+.04]],0x7d8f86,28)
   }
   // ----------------------------------------------------- the clock chamber
   private chamber(){
      const {s,grain,pane}=this,b=s.brick
      for(const w of walls){
         const flat=(u:number,y:number)=>w.face(u,y,0)
         if(w.name==='n'){this.rose(this.coat,flat,floor,top,!w.flip);this.back();this.exit(this.coat,b,w.face,floor-1,top+.2,w.flip,post_,.1);continue}
         const o:Opening[]=bays.map(mid=>({mid,half:1.7,y0:83.4,y1:89}))
         sheet(this.coat,flat,-16,16,floor-1,83.4,[],post_,w.flip)
         o.forEach((a,i)=>{bay(this.coat,flat,a,-16+8*i,-8+8*i,()=>top+.2,post_,w.flip);reveal(b,w.face,a,post_,W*.5,.1,!w.flip);glazing(s.iron,pane,w.face,a,3,W*.5,.2)})
         this.belt(w,-16,16,82.6,.18);this.belt(w,-16,16,93.6,.22)
      }
      for(const w of walls)for(const u of w.name==='n'?[-11.6,11.6]:[-8,0,8])this.pillar(w.face(u,0,-.02),.34,floor,92.6)
      for(const x of [x0+.2,x1-.2])for(const n of [n0+.2,n1-.2])this.pillar(at(x,n,0),.55,floor,93.2)
      // Under the roof: rafters that meet at the top, and rings of beams.
      const tip=at(mx,mn,peak-1.6),R=(f:number)=>16*(1-f)
      for(let i=0;i<8;i++){const g=i*Math.PI/4,k=i%2?Math.SQRT2:1,a=at(mx+Math.sin(g)*16*k*.985,mn+Math.cos(g)*16*k*.985,top-.6);const line:V[]=[];for(let q=0;q<=6;q++){const f=q/6,p=a.clone().lerp(tip,f);p.y-=1.5*Math.sin(f*Math.PI);line.push(p)}sweep(grain,line.map((p,q)=>hoop(p,.36-.02*q,.30)),new T.Color(honey),{sides:9,divisions:14,length:.8})}
      for(const f of [.02,.36,.66]){const e=R(f)-.1,y=mix(top-.6,peak-1.6,f)-1.5*Math.sin(f*Math.PI)-.1;for(const [p,q] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]] as const)grain.beam(at(mx+p[0]*e,mn+p[1]*e,y),at(mx+q[0]*e,mn+q[1]*e,y),.24,.26,walnut,0,1)}
      const n=18;for(const w of walls)for(let i=0;i<n;i++){
         // Boards that follow the bend of the roof.
         for(let j=0;j<6;j++){const k=s.board.count,t=ink(0x86603a).clone().multiplyScalar(this.dice(.8,1.08)),f0=j/6,f1=(j+1)/6;for(const [q,f] of [[i,f0],[i+1,f0],[i+1,f1],[i,f1]] as const){const e=16*(1-f),y=mix(top+.1,peak-.8,f)-1.3*Math.sin(f*Math.PI);s.board.point(w.face(mix(-e,e,q/n),y,16-e<0?0:-(16-e)),t,mix(-.8,.8,(q-i)),f*3,1,.85,1.2)}s.board.quad(k,k+1,k+2,k+3,w.flip)}
      }
      // A sun is let into the floor, and twelve hours round it.
      {
         const e=this.enamel,c=(r:number,g:number,h=.012)=>at(mx+Math.sin(g)*r,mn+Math.cos(g)*r,floor+h),flat_=(r0:number,r1:number,g0:number,g1:number,m:number,t:number,h=.012)=>{const k=e.count;for(let i=0;i<=m;i++)for(const r of [r0,r1])e.point(c(r,mix(g0,g1,i/m),h),ink(t),0,0,1);for(let i=0;i<m;i++)e.quad(k+2*i,k+2*i+1,k+2*i+3,k+2*i+2)}
         flat_(5.9,6.2,0,TAU,72,brass,.014);flat_(4.7,4.85,0,TAU,64,brass,.014);flat_(4.85,5.9,0,TAU,72,0x7f4a35);flat_(0,1.5,0,TAU,40,0xd9a63c,.016)
         for(let i=0;i<16;i++){const g=i/16*TAU,l=i%2?3.5:4.5,k=e.count;for(const [r,a] of [[1.6,-.13],[l,0],[1.6,.13]] as const)e.point(c(r,g+a),ink(i%2?0xb5653a:0xd9a63c),0,0,1);e.triangle(k,k+1,k+2)}
         for(let i=0;i<12;i++){const g=i/12*TAU;mark(e,(1+i%3) as 1|2|3,(a,b,z)=>{const d=new V(Math.sin(g),0,-Math.cos(g)),x=new V(-d.z,0,d.x);return c(5.37,g,.012+z*.06).addScaledVector(d,b).addScaledVector(x,a)},.36,0xf0dfae,0xd8c08a)}
      }
      // What carries its works.
      this.clockwork()
      for(const [x,m] of [[41,-52],[59,-72.4]] as const)this.pillar(at(x,m,0),.3,floor,floor+7)
      this.bell()
   }
   private pillar(c:V,r:number,y0:number,y1:number){
      sweep(this.grain,[hoop(c.clone().setY(y0),r),hoop(c.clone().setY(y1),r*.88)],new T.Color(honey),{sides:12,divisions:10,length:.8})
      for(const [y,k] of [[y0+.2,1.5],[y1-.2,1.5]] as const)this.s.slab.lathe(c.x,-c.z,[[r*.9,y-.3],[r*k*.94,y-.24],[r*k,y-.06],[r*k*.96,y+.08],[r*1.05,y+.2],[r*.9,y+.28]],0xc9b083,16)
   }
   // Beside the dial somebody goes out to the balcony. What is a door has to
   // go through the wall, and so this piece of it is built round one: `e` is
   // the side of the dial, and the corner lies beyond it.
   private exit(b:Smith,rim:Smith,face:Face,y0:number,y1:number,flip:boolean,colour:number,proud:number){
      const flat=(u:number,y:number)=>face(u,y,0),s=face(1,0,0).x>face(0,0,0).x?1:-1,mid=s*((doorway.x0+doorway.x1)/2-mx),half=(doorway.x1-doorway.x0)/2,o:Opening={mid,half,y0:floor,y1:doorway.y1-bow}
      for(const side of [-1,1]){
         const [a,e]=side<0?[-16,-flank]:[flank,16]
         if(side!==s){sheet(b,flat,a,e,y0,y1,[],colour,flip);continue}
         sheet(b,flat,a,e,y0,floor,[],colour,flip);bay(b,flat,o,a,e,()=>y1,colour,flip,bow)
         reveal(rim,face,o,colour,W*.5+.01,proud,!flip,bow)
      }
   }
   // The north wall with a round hole in it, as big as a house.
   private rose(b:Smith,flat:(u:number,y:number)=>V,y0:number,y1:number,flip:boolean){
      const {y:cy,r:R}=dial,n=64,k=b.count,t=ink(post_)
      for(let i=0;i<=n;i++){
         const g=i/n*TAU,s=Math.sin(g),c=Math.cos(g),f=Math.min(s>0?flank/s:s<0?-flank/s:1e9,c>0?(y1+.2-cy)/c:c<0?(y0-1-cy)/c:1e9)
         const o:[number,number]=[s*f,cy+c*f],q:[number,number]=[s*(R+.5),cy+c*(R+.5)]
         b.point(flat(q[0],q[1]),t,q[0],q[1],1,0,0);b.point(flat(o[0],o[1]),t,o[0],o[1],1,0,0)
      }
      // Corners need a point of their own, or the wall would be cut off there.
      for(let i=0;i<n;i++)b.quad(k+2*i,k+2*i+1,k+2*i+3,k+2*i+2,flip)
      for(const [u,y] of [[-flank,y0-1],[flank,y0-1],[flank,y1+.2],[-flank,y1+.2]] as const){let best=0,d=1e9;for(let i=0;i<n;i++){const p=b.p,j=3*(k+2*i+1),e=flat(u,y).distanceTo(new V(p[j],p[j+1],p[j+2]));if(e<d){d=e;best=i}}const c=b.point(flat(u,y),t,u,y,1,0,0),a=k+2*best+1,p=k+2*((best+1)%n)+1,q=k+2*((best+n-1)%n)+1;b.triangle(a,c,p);b.triangle(q,c,a)}
      void flip
   }
   private back(){
      const {milk:d,s}=this,{y,r:R}=dial,n=56,k=d.count,f=(u:number,v:number,q:number)=>at(mx+u,n1+q,y+v)
      for(let j=0;j<=4;j++)for(let i=0;i<=n;i++){const g=i/n*TAU,r=(R+.1)*j/4;d.point(f(Math.sin(g)*r,Math.cos(g)*r,W-.35),ink(0xffffff),0,0,1)}
      d.join(k,n,4)
      const b=s.brick,q=b.count,t=ink(post_).clone().multiplyScalar(.9)
      for(let i=0;i<=n;i++)for(const z of [0,W-.3]){const g=i/n*TAU;b.point(f(Math.sin(g)*(R+.5),Math.cos(g)*(R+.5),z),t,z,i/n*TAU*R,1,-1,0)}
      for(let i=0;i<n;i++)b.quad(q+2*i,q+2*i+1,q+2*i+3,q+2*i+2)
      const loop_=(r:number,w:number,c:number,z:number)=>{const line:V[]=[];for(let i=0;i<=n;i++){const g=i/n*TAU;line.push(f(Math.sin(g)*r,Math.cos(g)*r,z))}s.iron.tube(line,w,c,{turn:.02,sides:9,steps:1})}
      loop_(R+.42,.26,brass,-.02);loop_(R+.02,.13,brass,W-.5);loop_(R*.62,.08,dark,W-.5)
      // Seen from behind the hours run the other way round.
      for(let i=0;i<12;i++){const g=i/12*TAU,l=i%3?.42:.6;s.iron.solid(f(Math.sin(g)*R*.82,Math.cos(g)*R*.82,W-.48),new V(Math.cos(g),-Math.sin(g),0),new V(Math.sin(g),Math.cos(g),0),new V(0,0,1),i%3?.12:.2,l,.05,dark)
         s.iron.beam(f(0,0,W-.5),f(Math.sin(g+.26)*R,Math.cos(g+.26)*R,W-.5),.07,.07,dark)}
   }
   private clockwork(){
      const {iron}=this.s,g=this.grain
      iron.drum(at(mx,n1-.2,dial.y),at(mx,n1-6.4,dial.y),.2,steel,{sides:12});for(const n of [n1-2.2,n1-5.6]){g.beam(at(mx-1.6,n,floor),at(mx-.2,n,dial.y-.4),.22,.24,walnut);g.beam(at(mx+1.6,n,floor),at(mx+.2,n,dial.y-.4),.22,.24,walnut);g.beam(at(mx-1.2,n,floor+2),at(mx+1.2,n,floor+2),.16,.18,walnut)}
      iron.drum(at(40.5,-62.4,86.6),at(36.4,-60,86.6),.01,steel,{sides:4});iron.drum(at(37.8,-60,86.6),at(41.6,-60,86.6),.18,steel,{sides:10});iron.drum(at(37.8,-54.4,86),at(41.6,-54.4,86),.16,steel,{sides:10})
      for(const n of [-60,-54.4])g.beam(at(38,n,floor),at(38,n,n===-60?86.8:86.2),.24,.26,walnut)
   }
   private bell(){
      const {iron}=this.s,y=96.4
      iron.lathe(mx,mn,[[0,y+2.9],[.4,y+2.86],[.86,y+2.5],[1.06,y+1.8],[1.2,y+.9],[1.62,y+.2],[1.72,y+.02],[1.62,y],[1.45,y+.14],[1.05,y+.9],[.9,y+1.8],[.6,y+2.4],[0,y+2.5]],0xb98f3a,30)
      iron.drum(at(mx,mn,y+2.7),at(mx,mn,y+4.4),.09,dark,{sides:8});iron.lathe(mx,mn,[[0,y-.5],[.26,y-.4],[.34,y-.14],[.24,y+.12],[.07,y+.3],[.06,y+2.4]],dark,12)
      this.grain.beam(at(mx-5.2,mn,y+4.4),at(mx+5.2,mn,y+4.4),.34,.38,walnut,0,1)
   }
   // --------------------------------------------------------- from outside
   private outside(){
      const {brick:b,slab:l,iron:s,pane:p,grain}=this.out,deep=(w:Wall):Face=>(u,y,d)=>w.face(u,y,W-d)
      for(const w of walls){
         const f=deep(w),flat=(u:number,y:number)=>f(u,y,0),door=w.name==='n'?[[-2.1,2.1,41,44.2]] as [number,number,number,number][]:[],low=w.name==='s'?arches.high.y0:arches.middle.y0
         sheet(b,flat,-17.4,17.4,w.name==='n'?6:18,low,door,brick,!w.flip)
         const rows=w.name==='s'?[arches.high]:[arches.middle,arches.high]
         rows.forEach((o,k)=>bays.forEach((mid,i)=>{
            const a:Opening={mid,half,y0:o.y0,y1:o.y1},y1=k===rows.length-1?ceil+1:rows[k+1].y0
            bay(b,flat,a,i?-16+8*i:-17.4,i<3?-8+8*i:17.4,()=>y1,brick,!w.flip);reveal(b,f,a,brick,W*.45,.12,w.flip);glazing(s,p,f,a,5,W*.26,10)
            const c=f(mid,o.y0,-.2),e=f(mid,o.y0,.3);l.box(Math.min(c.x,e.x)-(w.name==='n'||w.name==='s'?half+.4:0),Math.max(c.x,e.x)+(w.name==='n'||w.name==='s'?half+.4:0),-Math.max(c.z,e.z)-(w.name==='e'||w.name==='w'?half+.4:0),-Math.min(c.z,e.z)+(w.name==='e'||w.name==='w'?half+.4:0),o.y0-.4,o.y0,stone)
         }))
         if(w.name==='n'){this.rose(b,flat,ceil+1,top+1.6,w.flip);this.exit(b,b,f,ceil,top+1.8,!w.flip,brick,.12);l.box(doorway.x0-.02,doorway.x1+.02,n1-.12,n1+W+.16,floor-.35,floor+.012,0x9c8a70)}
         else{
            sheet(b,flat,-17.4,17.4,ceil+1,83.4,[],brick,!w.flip)
            bays.forEach((mid,i)=>{const a:Opening={mid,half:1.7,y0:83.4,y1:89};bay(b,flat,a,i?-16+8*i:-17.4,i<3?-8+8*i:17.4,()=>top+1.6,brick,!w.flip);reveal(b,f,a,brick,W*.45,.1,w.flip);glazing(s,p,f,a,3,W*.45,10)})
         }
         // Belts of stone all round, thicker towards the top.
         for(const [y,q] of [[52,.24],[62.9,.26],[79.4,.42],[95.6,.5]] as const){const line=[...Array(9)].map((_,i)=>f(-17.7+35.4*i/8,y,-.1));sweep(l,line.map(o=>hoop(o,q*1.2,q)),ink(stone),{sides:8,divisions:8});sweep(l,line.map(o=>hoop(o.clone().setY(y-q*1.5),q*.6)),ink(0x9c8a70),{sides:7,divisions:8})}
      }
      // Between the windows the wall comes forward, and under every belt it
      // stands on a row of little brackets.
      for(const w of walls){
         const f=deep(w)
         for(const u of [-8,0,8]){
            if(w.name==='n'&&u===0)continue
            const foot_=w.name==='s'?hillAt(mx+u,n0)-1:46
            block(b,w,u-.62,u+.62,foot_,78.4,W,W+.34,brick,'b')
            for(const [y,q] of [[foot_+.5,.24],[62.4,.2],[78.6,.26]] as const)block(l,w,u-.86,u+.86,y-.28,y+.28,W-.05,W+.38+q,stone)
            if(w.name!=='n')block(b,w,u-.5,u+.5,80.2,94.6,W,W+.26,brick)
         }
         if(w.name==='n'){block(b,w,-.62,.62,53,62.4,W,W+.34,brick,'b');block(b,w,-.62,.62,63.4,78.4,W,W+.34,brick,'b')}
         for(const [y,q] of [[78.75,.3],[94.7,.42]] as const)for(let i=0;i<24;i++){const u=-15.6+31.2*i/23;block(l,w,u-.22,u+.22,y-.62,y-.05,W-.02,W+q,i%2?stone:0xa8967a)}
         // A hood of stone over every window.
         const hood=(mid:number,h:number,y1:number,q:number)=>{const line:V[]=[];for(let i=0;i<=12;i++){const g=i/12*Math.PI;line.push(f(mid-Math.cos(g)*(h+.72),y1+Math.sin(g)*(rise+.72),-q))}sweep(l,line.map(o=>hoop(o,.17,.15)),ink(0xc4b08c),{sides:7,divisions:14});for(const k of [-1,1])block(l,w,mid+k*(h+.72)-.24,mid+k*(h+.72)+.24,y1-.5,y1+.06,W-.02,W+q+.18,stone)}
         for(const mid of bays){if(w.name!=='s')hood(mid,half,arches.middle.y1,.14);hood(mid,half,arches.high.y1,.14);if(w.name!=='n')hood(mid,1.7,89,.12)}
      }
      // Two long flags with the sign of the house.
      for(const k of [-1,1]){
         const x=mx+k*12.4,d=this.out.enamel,q=d.count,c=ink(0xb5452f),g=ink(0xe0b050),z=(v:number,u:number)=>n1+W+.62+.16*Math.sin(v*5.2+u*1.4+k)+.10*Math.sin(v*11+u*3)
         for(let j=0;j<=22;j++)for(let i=0;i<=8;i++){const v=j/22,u=i/8*2-1,tail=v>.93?(1-Math.abs(u))*1.1*(v-.93)/.07:0;d.point(at(x+u*1.45*(1-.05*Math.sin(v*6)),z(v,u),93.4-12.2*v+tail),Math.abs(u)>.8||v<.03?g:c,u,v,1)}
         d.join(q,8,22,true)
         s.drum(at(x-1.8,n1+W+.62,93.5),at(x+1.8,n1+W+.62,93.5),.09,brass,{sides:10});for(const e of [-1.8,1.8])s.lathe(x+e,n1+W+.62,[[0,93.3],[.17,93.4],[.17,93.6],[0,93.7]],brass,10)
         for(const e of [-1.3,1.3])s.beam(at(x+e,n1+W,93.9),at(x+e,n1+W+.62,93.5),.07,.07,dark)
         mark(d,1,flatOn(at(x,z(.42,0)+.10,88.6),new V(-1,0,0),new V(0,1,0),new V(0,0,-1)),.92,0xf6d66a,0xe0b050)
      }
      threshold(l,n1+W,n1+W-.2)
      // Round towers at the corners, that carry little roofs of their own.
      for(const x of [x0-W+.3,x1+W-.3])for(const n of [n0-W+.3,n1+W-.3]){
         const y=Math.min(hillAt(x,n),40)-6
         b.lathe(x,n,[[1.9,y],[1.75,46],[1.6,62],[1.55,95.2]],brick,20)
         for(const h of [52,62.9,79.4])l.lathe(x,n,[[1.6,h-.5],[1.95,h-.3],[2,h],[1.92,h+.2],[1.6,h+.34]],stone,20)
         l.lathe(x,n,[[1.55,94.8],[2.1,95.2],[2.2,95.7],[2.05,96.1],[1.6,96.2],[1.5,99]],stone,20);s.lathe(x,n,[[2.25,98.8],[2.05,99],[1.35,100.6],[.7,102.4],[.22,104.4],[.1,105.6],[.24,105.9],[.16,106.2],[0,106.3]],0x4f8a7c,20)
      }
      // The big roof: copper gone green, and bent like a bell.
      const rows=9,cols=14,roof=(f:number)=>18.6*Math.pow(1-f,1.18)+.35*(1-f),up=(f:number)=>mix(96.4,peak+1.4,Math.pow(f,.92))
      for(const w of walls){
         const k=s.count
         for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const f=j/rows,e=roof(f);s.point(w.face(mix(-e,e,i/cols),up(f)-.24*Math.abs(Math.sin(i/cols*Math.PI*7))*(1-f)*0,-(16-e)),ink(i%2?0x4f8a7c:0x5b9685),(i/cols-.5)*2*e,f*22,1,0,0)}
         s.join(k,cols,rows,!w.flip)
         for(let i=0;i<=cols;i++){const line:V[]=[];for(let j=0;j<=rows;j++){const f=j/rows,e=roof(f);line.push(w.face(mix(-e,e,i/cols),up(f)+.03,-(16-e)))}s.tube(line,i===0||i===cols?.16:.07,0x7fb09c,{turn:.05,sides:6,steps:1})}
         const e=roof(0),eave=[...Array(9)].map((_,i)=>w.face(-e+2*e*i/8,up(0)-.05,-(16-e)));sweep(s,eave.map(o=>hoop(o,.26,.22)),ink(0x6d7672),{sides:8,divisions:8})
      }
      s.lathe(mx,mn,[[1.2,peak-.6],[1.3,peak+.4],[.7,peak+1.4],[.5,peak+3],[.9,peak+3.5],[.9,peak+4],[.3,peak+4.6],[.09,peak+6],[.07,peak+9.4]],0x4f8a7c,18)
      mark(this.out.enamel,1,flatOn(at(mx,mn,peak+9.8),new V(1,0,0),new V(0,1,0),new V(0,0,1)),1.7);mark(this.out.enamel,1,flatOn(at(mx,mn,peak+9.8),new V(-1,0,0),new V(0,1,0),new V(0,0,-1)),1.7)
      this.dialFace()
      // The bridge, hung between two arches of wood.
      const Y=41
      for(const x of [48.2,51.8]){
         const line:V[]=[];for(let i=0;i<=10;i++){const f=i/10;line.push(at(x,mix(-31.3,-45,f),Y-.5-4.2*(1-4*(f-.5)**2)*0-3.6*Math.pow(2*f-1,2)))}
         sweep(grain,line.map(o=>hoop(o,.26,.2)),new T.Color(walnut),{sides:9,divisions:20,length:.8})
         for(let i=1;i<10;i++)if(i!==5)grain.beam(line[i],at(x,mix(-31.3,-45,i/10),Y-.36),.09,.09,walnut)
      }
      for(const n of [-33.6,-38.1,-42.6]){
         const bow:V[]=[];for(let i=0;i<=12;i++){const g=i/12*Math.PI;bow.push(at(50-Math.cos(g)*1.86,n,Y+2.5+Math.sin(g)*1.15))}
         sweep(grain,[at(48.14,n,Y-.4),at(48.14,n,Y+1.4),...bow,at(51.86,n,Y+1.4),at(51.86,n,Y-.4)].map(o=>hoop(o,.11)),new T.Color(honey),{sides:8,divisions:34,length:.8})
      }
      for(const k of [-1,0,1])grain.beam(at(50+k*1.35,-31.4,Y+(k?3.35:3.66)),at(50+k*1.35,-44.6,Y+(k?3.35:3.66)),.07,.08,honey,0,1)
   }
   private dialFace(){
      const d=this.out.enamel,s=this.out.iron,{y,r:R}=dial,f=(u:number,v:number,z:number)=>at(mx+u,n1+W+z,y+v),k=d.count,n=60
      // Milk glass, a ring of brass and twelve marks. The two hands are drawn where
      // they can run.
      d.point(f(0,0,-.2),ink(0xf6e9c6),0,0,1);for(let i=0;i<=n;i++){const g=i/n*TAU;d.point(f(Math.sin(g)*R,Math.cos(g)*R,-.2),ink(0xecd9ab),0,0,1)}
      for(let i=0;i<n;i++)d.triangle(k,k+i+2,k+i+1)
      const ringAt=(r:number,w:number,c:number,z:number)=>{const line:V[]=[];for(let i=0;i<=48;i++){const g=i/48*TAU;line.push(f(Math.sin(g)*r,Math.cos(g)*r,z))}s.tube(line,w,c,{turn:.02,sides:9,steps:1})}
      ringAt(R+.32,.4,brass,.05);ringAt(R-.1,.12,dark,-.08);ringAt(R*.62,.07,brass,-.12)
      for(let i=0;i<12;i++){const g=i/12*TAU,q=i%3===0;d.solid(f(Math.sin(g)*R*.82,Math.cos(g)*R*.82,-.1),new V(Math.cos(g),-Math.sin(g),0),new V(Math.sin(g),Math.cos(g),0),new V(0,0,-1),q?.24:.13,q?.62:.46,.06,0x5a3420)}
      s.drum(f(0,0,-.1),f(0,0,.24),.46,brass,{sides:20})
   }
   // Wherever there is a window something has found its way in. Seeds come
   // with the mail as well.
   private garden(u:Fields){
      const v=new Vines('Tower vines'),o=new Vines('Ivy'),r=this.dice,pulse={value:0}
      const fall=(p:V,long:number,seed:number,out:V)=>{const line=[p.clone()];for(let i=1;i<=5;i++)line.push(p.clone().addScaledVector(out,.25*Math.sin(i*1.3+seed)+.06*i).add(new V(r(-.16,.16),-long*i/5,r(-.16,.16))));v.stem(line,{r0:.045,r1:.014,sides:5,steps:3,ink:0x64703a,leaves:Math.round(long*6.5),seed})}
      const spots:[number,number,number,number,number,number][]=[]
      for(const w of walls)for(const [i,mid] of bays.entries())if((i+w.name.charCodeAt(0))%3!==1){const p=w.face(mid+(i%2?2:-2),arches.high.y0+.1,-.3),q=w.face(mid,0,-1).sub(w.face(mid,0,0));spots.push([p.x,p.y,p.z,q.x,q.z,i])}
      spots.forEach(([x,y,z,a,b,i],k)=>{for(let q=0;q<3;q++)fall(new V(x+r(-.8,.8)*Math.abs(b),y+r(0,.2),z+r(-.8,.8)*Math.abs(a)),r(1.6,4.6),900+k*7+q+i,new V(a,0,b))})
      for(const [x,n,y] of [[40.6,-66.4,46],[40.6,-58,46],[59.9,-66,47.6],[59.1,-69,52],[59.1,-55,52],[44,-53.5,41],[56.6,-53.5,41],[47,-58,70],[57,-60,70],[57.4,-72,76],[38.6,-71.3,58],[61,-60.2,58]] as const)for(let q=0;q<4;q++)fall(at(x+r(-.3,.3),n+r(-.5,.5),y-.1),r(.7,2.3),1200+x*3+n+q,new V(0,0,0))
      // Outside, ivy climbs up from the hill.
      const climb=(w:Wall,mid:number,from:number,to:number,seed:number)=>{
         const line:V[]=[],q=W+.10,d=w.face(0,0,1).sub(w.face(0,0,0)),puff=(p:V)=>p.addScaledVector(d,r(.02,.20));for(let i=0;i<=8;i++)line.push(w.face(mid+1.5*Math.sin(i*1.1+seed)+r(-.3,.3),mix(from,to,i/8),q))
         o.stem(line,{r0:.20,r1:.05,sides:6,steps:4,leaves:Math.round((to-from)*7),leafSize:3.2,seed})
         // It spreads as it climbs, and is thickest where it began.
         for(let i=0;i<8;i++)for(const k of [-1,1]){const p=line[i],l=mix(4.6,1.6,i/8)*r(.7,1.2);o.stem([p.clone(),puff(w.face(0,0,0).sub(w.face(0,0,0)).add(p).add(w.face(k*l*.4,l*.34,0).sub(w.face(0,0,0)))),puff(p.clone().add(w.face(k*l,l*r(.35,.9),0).sub(w.face(0,0,0))))],{r0:.07,r1:.02,sides:4,steps:3,leaves:Math.round(l*9),leafSize:3.4,seed:seed*7+i*2+k})}
      }
      for(const [k,m,h] of [[0,-15,26],[0,-10.6,34],[0,11.4,30],[0,15.6,22],[3,-13,44],[3,-5,50],[3,8,42],[2,12,46],[2,-4,52],[2,-14,44]] as const){const w=walls[k],p=w.face(m,0,W);climb(w,m,hillAt(p.x,-p.z)-1,h+6,2000+k*31+m)}
      const bark=barkOf(u,pulse),leaf=leafOf(u)
      this.inner.add(v.build(bark,leaf).root);this.outer.add(o.build(bark,leaf).root)
   }
}
const paper_=paper
// Seen from the front nobody needs the back and the sides of a letter.
const k_=(w:Wall)=>w.name==='n'?'nb':w.name==='s'?'sb':w.name==='e'?'eb':'wb'
export const dial={y:87.6,r:5.5}
// How far the wall round the dial goes, and how high the door beside it is bent.
const flank=6.4,bow=.42
// How high the letters lie. In the middle one can walk on them.
export const heapAt=(x:number,n:number)=>{
   const e=Math.min(x-x0,x1-x,n-n0,n1-n),free=x>51&&x<63&&n>-55.4||Math.hypot(x-42,n+49)<2.6||Math.hypot(x-41,n+72.4)<2?0:1
   return foot+.03+free*(1.5*smooth(2.4,.1,e)+.10*(1+Math.sin(x*1.9+n*.7)*Math.cos(n*1.7-x*.4))*smooth(0,3,e))
}
// Sacks and boxes: where, how big, which way round.
export const heaps:[x:number,n:number,y:number,size:number,turn:number][]=[
   [35,-48.6,41,1.05,.7],[35.2,-49.8,41,.9,1.2],[65.2,-46.9,41,1,-.6],[63.9,-46.7,41,.86,-.1],[34.8,-56.9,46,1,1.4],[65.3,-57,47.6,.9,-1.2],[65.2,-69,52,1.05,-.8],[64,-69,52,.85,-.3],[34.8,-77.2,58,1,.8],[65.3,-77.3,58,1.05,-.6],[64.1,-77.4,58,.85,.2],[47.7,-55.7,70,.9,.6],[65.2,-77.2,76,1,-.7],[35,-47.2,80,1.1,.8],[36.3,-47,80,.9,.3],[65,-77,80,1.1,-.8]]
export const boxes:[x:number,n:number,y:number,w:number,h:number,turn:number,ink:number,ribbon:number][]=[
   [58.9,-46.8,41,.9,.62,.1,kraft,rose],[58.9,-46.85,41.62,.6,.42,.5,0xd8b27a,sky],[45,-46.7,41,.8,.55,-.2,0xd8b27a,0x5b9a58],[35.1,-68.4,46,.9,.7,.2,kraft,sky],[65.2,-64.6,47.6,.85,.6,-.2,0xd8b27a,rose],[65.2,-62,58,.9,.66,.3,kraft,0xd9a21f],[56.3,-60.1,70,.7,.5,.3,0xd8b27a,sky],[58.3,-69.6,76,.8,.6,.1,kraft,rose],[41.8,-76.8,80,1.1,.8,.2,kraft,sky],[43.2,-77,80,.8,.5,-.3,0xd8b27a,rose],[41.9,-76.8,80.8,.7,.5,.6,0xd8b27a,0x5b9a58]]
