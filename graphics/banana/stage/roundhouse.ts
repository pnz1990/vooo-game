import * as T from 'three'
import {V,TAU,clamp,mix,wrap} from '../../src/math'
import type {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {pennants} from '../../src/art/cloth'
import {brickPaint} from '../../src/render/buildings'
import {material} from '../../src/render/surface'
import type {Fields} from '../../src/render/field'
import {apex,depot,domeAt,gates,inner,lights,loge,outer,pane,portal,sockets,vault,vents,west} from './depot'
import {emblem} from './crests'
import {Kit,type Stuffs} from './kit'
import {glassOf} from './mailroom'
import {hall,portico} from './plan'
import {Smith,at,brass,ink} from './smith'

// The Shipping Hall, inside and out. Nothing in it is straight but the way in:
// it was built round, so that whatever stands in the middle has everything
// within reach. Walls that somebody once painted, a gallery on curled brackets,
// and over it all a dome of iron and glass like a tree in winter.
const C=depot,honey=0xa8743c,walnut=0x6f4a2c,teal=0x2f7f78,deepTeal=0x215c58,rock=0xc9b792,green=0x4d8579
export const on=(g:number,r:number,y:number)=>at(C.x+Math.sin(g)*r,C.n+Math.cos(g)*r,y)
const swing=(a:number,b:number)=>Math.abs(wrap(a-b))
// ------------------------------------------------------------------- paints
// patchUV runs along the wall and up it, in metres.
const wallPaint=brickPaint.replace('A.y<-.5?patchUV/vec2(.215,.60):w/size','patchUV/size').replace(/vec2 w=an\.y>\.62[^;]*;/,'vec2 w=patchUV;')+/*glsl*/`
   {
      float h=P.y,u=patchUV.x,soft=.010+fwidth(u)*.7,sh=.010+fwidth(h)*.8;
      // Tiles as high as a hand cart, cream over that, and under the glass the
      // blue of an evening with every star in its place.
      vec3 tone=mix(vec3(.60,.445,.255),vec3(.085,.185,.255),smoothstep(20.9,21.,h));
      float hem=smoothstep(14.02-sh,14.02+sh,h);
      // The frieze under the gallery: everything that ever went out of here.
      float k=u/1.496,id=floor(k),row=h-18.9;vec2 q=vec2((k-id-.5)*1.496,row);
      float which=mod(id,4.),a=atan(q.x,q.y),r=length(q);
      float d=which<.5?max(length(q-vec2(0.,.12))-.42,.35-length(q-vec2(0.,.32))):which<1.5?r-(.26+.095*cos(5.*a)):which<2.5?max(abs(q.x)+.0,abs(q.y))-.29-.05*cos(4.*a):length(vec2(q.x*(2.0+1.5*q.y),q.y))-.38;
      float ribbon=which>1.5&&which<2.5?min(abs(q.x),abs(q.y))-.045:-1.;
      float band=step(abs(row),.78);
      float mark=(1.-smoothstep(-soft,soft,max(d,-ribbon)))*band;
      mark=max(mark,1.-smoothstep(.035,.035+sh,abs(abs(row)-.66)));
      mark=max(mark,(1.-smoothstep(.018,.018+sh,abs(abs(row)-.76))));
      vec3 tint=which<.5?vec3(.66,.40,.075):which<1.5?vec3(.52,.17,.075):which<2.5?vec3(.10,.30,.28):vec3(.24,.35,.12);
      tint=mix(tint,vec3(.52,.17,.075),step(.60,abs(row)));
      // Upstairs: stars of three sizes, and thin gold lines from one to the next.
      vec2 s=vec2(u,h)/1.7,c=floor(s),dice_=fract(sin(vec2(dot(c,vec2(12.9,78.2)),dot(c,vec2(39.3,11.1))))*437.5),z=(s-c-.5-(dice_-.5)*.5)*1.7;
      float g=atan(z.x,z.y)+dice_.x*3.,star=1.-smoothstep(-soft,soft,length(z)-(.09+.15*dice_.y)*(1.+.42*cos(5.*g)));
      float up_=step(20.95,h);
      tint=mix(tint,vec3(.86,.58,.17),up_);mark=mix(mark,star*step(.25,dice_.x),up_);
      vec3 coat=mix(tone,tint,mark*(.80+.20*smoothstep(.3,.6,quick.r)));
      coat*=.84+.24*quick.g+.34*stroke.x-.14*stroke.z+.10*(fine.g-.5);
      coat*=1.-.22*smoothstep(.50,.72,run);
      float wear=slow.g*.50+quick.r*.36+fine.r*.12,off=smoothstep(.565,.577,wear)*hem,lip=smoothstep(.54,.565,wear)*(1.-off);
      coat*=1.-.22*lip;
      // Glazed tiles below, each fired on a different day.
      vec2 t_=vec2(u,h-12.)/vec2(.374,.30);t_.x+=.5*mod(floor(t_.y),2.);vec2 i_=floor(t_),f_=(t_-i_);float one=fract(sin(dot(i_,vec2(12.9,78.2)))*437.5);
      vec2 e_=min(f_,1.-f_)*vec2(.374,.30);float gap=1.-smoothstep(.008,.022+soft,min(e_.x,e_.y)),fade=1.-smoothstep(.10,.30,fwidth(u));
      vec3 glaze=mix(vec3(.070,.225,.215),vec3(.135,.335,.300),one*fade+.5*(1.-fade));glaze=mix(glaze,vec3(.50,.36,.17),step(.93,one)*fade);
      glaze*=.82+.30*quick.g+.30*stroke.x+.16*smoothstep(.2,.9,f_.y)*fade;glaze=mix(glaze,vec3(.055,.045,.04),gap*fade*.8);
      glaze=mix(glaze,vec3(.55,.23,.09)*(.85+.3*quick.g),smoothstep(13.60-sh,13.60+sh,h)*smoothstep(13.88+sh,13.88-sh,h));
      base=mix(mix(glaze,coat,hem),base,off);
      base*=1.-.34*smoothstep(1.1,0.,h-12.)-.30*smoothstep(.9,0.,20.4-h)*step(h,20.4);
      n=normalize(N);if(!gl_FrontFacing)n=-n;n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.07*detail);
      ao=A.x;rough=mix(.80,.95,hem);
   }
`
// The floor is laid in rings, like a tree. In front of every door a lane of
// paint has been worn pale by carts, and the sun rises in the middle.
const floorPaint=/*glsl*/`
   vec2 q=P.xz-vec2(${C.x.toFixed(1)},${(-C.n).toFixed(1)});float r=length(q),a=atan(q.x,-q.y),away=distance(cameraPosition,P);
   vec4 slow=texture(randomField,P.xz*.017+.3),quick=texture(randomField,P.xz*.093),fine=texture(randomField,P.xz*.61);
   vec3 stroke=brush(P.xz*vec2(.17,.21)+slow.gb*.05)*detail;
   float px=fwidth(r)+.002;
   // Which ring of boards, how many there are in it, and which way they lie.
   float w=r<6.2?1.24:1.56,o=r<6.2?0.:12.2,j=floor((r-o)/w),f=(r-o)/w-j,rc=o+(j+.5)*w,odd=mod(j+step(6.2,r),2.);
   float many=floor(6.2831853*rc/(odd>.5?.34:1.9)),k=(a/6.2831853+.5)*many,rows=odd>.5?1.:4.,row=floor(f*rows);k+=.5*mod(row,2.)+.31*j;
   float id=floor(k),fk=k-id,fr=f*rows-row,dice=fract(sin(id*12.9898+(j*7.+row+o)*78.233)*43758.5);
   float along=odd>.5?(f-.5)*w:(fk-.5)*6.2831853*rc/many,cross_=odd>.5?(fk-.5)*6.2831853*rc/many:(fr-.5)*w/rows;
   vec4 grain=texture(randomField,vec2(along*.055+dice*7.,cross_*.95+dice*3.));
   float gapA=min(fk,1.-fk)*6.2831853*rc/many,gapR=min(fr,1.-fr)*w/rows,seam=(1.-smoothstep(.006,.016+px*1.2,min(gapA,gapR)))*min(1.,.02/(px+.006)+.25);
   vec3 wood=mix(vec3(.385,.205,.085),vec3(.560,.335,.150),dice);wood=mix(wood,vec3(.235,.120,.060),step(.90,fract(dice*7.7)));
   base=wood*(.72+.46*grain.g+.34*stroke.x+.16*(fine.r-.5));
   base=mix(base,base*1.24+.012,smoothstep(.52,.66,slow.r*.55+quick.g*.45)*.65);
   // Lanes to the five doors, with a line on both sides, and chevrons.
   float tread=0.;vec3 paint=vec3(0.);float cover=0.;
   for(int i=0;i<5;i++){
      float g=-1.5707963+float(i+1)*1.0471976;vec2 d=vec2(sin(g),-cos(g)),s=vec2(dot(q,d),dot(q,vec2(-d.y,d.x)));
      if(s.x<12.4)continue;
      float wide=abs(s.y),line=1.-smoothstep(.05,.05+px,abs(wide-1.72)),c=fract((s.x+wide*.85)/1.5),chev=(1.-smoothstep(.17,.17+px,abs(c-.4)))*step(wide,1.2)*step(14.,s.x);
      vec3 ink=i==0?vec3(.52,.10,.07):i==1?vec3(.42,.17,.34):i==2?vec3(.09,.31,.33):i==3?vec3(.60,.13,.14):vec3(.18,.32,.11);
      cover=max(cover,max(line,chev*.85));paint=mix(paint,ink,step(.01,max(line,chev)));tread=max(tread,smoothstep(1.9,.4,wide));
   }
   if(r<6.2){
      // A banana in the sun, as on the roof of the hall.
      vec2 z=q*mat2(.0,-1.,1.,.0);z=vec2(-q.y,q.x)*-1.;vec2 y=vec2(q.y,-q.x)/5.4;float l=length(y),b=atan(y.x,y.y),wd=px/5.4*1.2+.004;
      float moon=max(length(y-vec2(0.,-.10))-.50,.45-length(y-vec2(0.,-.42)));
      float rays=step(.70,l)*step(l,.98)*smoothstep(-.10,.10,cos(b*18.)),ringed=1.-smoothstep(.018,.018+wd,abs(l-.655));
      float disc=1.-smoothstep(-wd,wd,l-.60);
      paint=mix(vec3(.11,.27,.26),vec3(.62,.34,.075),max(rays,ringed));cover=max(max(rays,ringed),disc);
      paint=mix(paint,vec3(.72,.47,.085),1.-smoothstep(-wd,wd,moon));cover*=.92;
   }
   float old_=smoothstep(.36,.60,slow.b*.35+quick.r*.35+fine.g*.30+.10*tread);
   base=mix(base,paint*(.72+.42*grain.g+.3*stroke.x+.2*quick.g),cover*(1.-mix(.42,.80,step(6.2,r))*old_));
   base*=1.-.62*seam;
   // Wheels have been round and round in here.
   float rut=exp(-sq((r-9.6)*1.6))+exp(-sq((r-14.4)*2.4))*.8;base*=1.-.13*rut*smoothstep(.35,.7,quick.b);
   base=mix(base,base*vec3(.62,.56,.55),smoothstep(.60,.72,slow.g*.6+quick.b*.4)*.5);
   n=normalize(n+vec3(fine.g-.5,0.,fine.b-.5)*.10*detail+vec3(grain.g-.5,0.,grain.r-.5)*.08);
   float pit=grit(vec2(along*.16+dice*7.,cross_*1.9),near(P,3.,12.)*detail);
   base*=1.+.55*pit;
   n=emboss(n,P,((.007+.004*dice)*smoothstep(.0,.035,min(gapA,gapR))*near(P,8.,24.)+.005*pit)*detail);
   ao=A.x*(1.-.42*smoothstep(1.3,0.,${C.r.toFixed(1)}-r));rough=.90;rim=.08;
`
export const roundPaints=(u:Fields)=>({wall:material(u,wallPaint),floor:material(u,floorPaint),veil:glassOf(u)})
export type RoundPaints=ReturnType<typeof roundPaints>
// ------------------------------------------------------------------ the wall
export interface Arch{g:number;half:number;y0:number;spring:number;rise:number}
const doorway:Arch={g:west,half:vault.half-.12,y0:C.y,spring:14.78,rise:vault.top-14.78}
const portals:Arch[]=gates.map(o=>({g:o.g,half:portal.half,y0:C.y,spring:portal.spring,rise:portal.top-portal.spring}))
const windows:Arch[]=lights.map(g=>({g,half:pane.half,y0:pane.y0,spring:pane.spring-.9,rise:pane.top-pane.spring+.1}))
const archY=(o:Arch,u:number)=>o.spring+o.rise*Math.sqrt(Math.max(0,1-(u/o.half)**2))
// A round wall with arches cut into it. `inside` says which way it looks.
function roundWall(d:Smith,r:number,y0:number,y1:number,holes:readonly Arch[],tone:number,inside:boolean,levels:readonly number[],ao:(y:number)=>number){
   const cuts:number[]=[],m=132
   for(let i=0;i<m;i++){const g=west+(i+.5)/m*TAU;if(holes.every(h=>swing(g,h.g)>h.half/r+.012))cuts.push(wrap(g-west)<0?wrap(g-west)+TAU:wrap(g-west))}
   for(const h of holes)for(let i=0;i<=18;i++){const u=-h.half*Math.cos(i/18*Math.PI);let g=wrap(h.g+u/r-west);if(g<-1e-6)g+=TAU;cuts.push(g)}
   cuts.sort((a,b)=>a-b)
   const c=ink(tone),nor=(g:number)=>{const s=inside?-1:1;return new V(Math.sin(g)*s,0,-Math.cos(g)*s)}
   const strip=(ga:number,gb:number,la:number,lb:number,ha:number,hb:number)=>{
      if(Math.max(ha-la,hb-lb)<.01)return
      const lo=Math.max(la,lb),hi=Math.min(ha,hb),mid=levels.filter(v=>v>lo+.05&&v<hi-.05),k=d.count,rows=[[la,lb],...mid.map(v=>[v,v]),[ha,hb]]
      for(const [a,b] of rows){d.point(on(ga,r,a),c,(ga-west)*r,a,ao(a),0,0,nor(ga));d.point(on(gb,r,b),c,(gb-west)*r,b,ao(b),0,0,nor(gb))}
      for(let j=1;j<rows.length;j++)d.quad(k+2*j-2,k+2*j-1,k+2*j+1,k+2*j,inside)
   }
   for(let i=0;i<cuts.length;i++){
      const a=west+cuts[i],b=west+(i+1<cuts.length?cuts[i+1]:cuts[0]+TAU);if(b-a<1e-5)continue
      const g=(a+b)/2,h=holes.filter(o=>swing(g,o.g)<o.half/r).sort((p,q)=>p.y0-q.y0)
      let la=y0,lb=y0
      for(const o of h){const ua=wrap(a-o.g)*r,ub=wrap(b-o.g)*r;strip(a,b,la,lb,Math.max(la,o.y0),Math.max(lb,o.y0));la=archY(o,clamp(ua,-o.half,o.half));lb=archY(o,clamp(ub,-o.half,o.half))}
      strip(a,b,la,lb,y1,y1)
   }
}
// Along an arch, from the floor on one side to the floor on the other.
type Face=(u:number,y:number,q:number)=>V
const along=(o:Arch,face:Face)=>{
   const leg=o.spring-o.y0,bow=Math.PI*(o.half+o.rise)/2,whole=2*leg+bow
   return {whole,at:(f:number,out:number,q:number)=>{
      const s=f*whole
      if(s<leg)return face(-o.half-out,o.y0+s,q)
      if(s>leg+bow)return face(o.half+out,o.y0+whole-s,q)
      const g=(s-leg)/bow*Math.PI;return face(-Math.cos(g)*(o.half+out),o.spring+Math.sin(g)*(o.rise+out),q)
   }}
}
type Path=ReturnType<typeof along>
const moulding=(d:Draft,p:Path,out:number,q:number,r:number,tone:number,div=54,flat=r)=>sweep(d,Array.from({length:25},(_,i)=>hoop(p.at(i/24,out,q),r,flat)),ink(tone),{sides:8,divisions:div,length:1})
// Soft stones round an opening, no two of them alike.
function stones(d:Draft,p:Path,wide:number,proud:number,many:number,tone:number,dice:()=>number,from=0,to=1){
   const profile:[number,number][]=[[0,0],[.03,.6],[.12,.9],[.32,1],[.68,1],[.88,.9],[.97,.6],[1,0]]
   for(let i=0;i<many;i++){
      const a=mix(from,to,i/many),b=mix(from,to,(i+1)/many),c=ink(tone).clone().multiplyScalar(mix(.86,1.10,dice())),k=d.count,rows=4,lift=mix(.92,1.08,dice())
      for(let j=0;j<=rows;j++){const t=j/rows,edge=Math.min(1,Math.min(t,1-t)*7+.70),f=mix(a+.0012,b-.0012,t);for(const [r,q] of profile)d.point(p.at(f,wide*(.5+(r-.5)*mix(.965,1,edge)),proud*q*edge*lift),c,f*p.whole,r*wide,mix(.55,1,edge)*(q<.3?.6:1),d.piece,0)}
      d.join(k,profile.length-1,rows)
   }
}
// The inside of an opening, from the front of the wall to the back.
function reveal(d:Draft,p:Path,deep:number,tone:number,from=0){
   const n=30,k=d.count,c=ink(tone);for(const [q,a] of [[from,1],[-deep*.5,.86],[-deep,.62]] as const)for(let i=0;i<=n;i++)d.point(p.at(i/n,0,q),c,i/n*p.whole,q,a*mix(.7,1,clamp(Math.min(i,n-i)/3)),-1,0)
   d.join(k,n,2)
}
// Iron bars and panes in an arched window, on both sides of the glass.
function glaze(k:Kit,p:Face,o:Arch,q:number,flag:number,bars=true){
   const cols=6,rows=3,h=(o.spring-o.y0)/rows
   if(bars){
      for(let i=1;i<cols;i++){const u=-o.half+2*o.half*i/cols;sweep(k.zinc,[hoop(p(u,o.y0,q),.045),hoop(p(u,archY(o,u),q),.045)],ink(green),{sides:7,divisions:1,length:1})}
      for(let j=1;j<=rows;j++)sweep(k.zinc,[-1,-.5,0,.5,1].map(f=>hoop(p(f*o.half,o.y0+h*j,q),j===rows?.075:.04)),ink(green),{sides:7,divisions:6,length:1})
      const a=along(o,p);sweep(k.zinc,Array.from({length:21},(_,i)=>hoop(a.at(i/20,-.06,q),.09)),ink(green),{sides:7,divisions:36,length:1});sweep(k.zinc,[-1,0,1].map(f=>hoop(p(f*o.half,o.y0+.06,q),.09)),ink(green),{sides:7,divisions:4,length:1})
   }
   const d=k.pane;for(let i=0;i<cols;i++)for(let j=0;j<=rows;j++){const a=-o.half+2*o.half*i/cols,b=a+2*o.half/cols,y=o.y0+h*Math.min(j,rows),z=(u:number)=>j<rows?o.y0+h*(j+1):archY(o,u),c=d.count,id=d.dice(),shape=flag===6&&(j===rows||d.dice()<.14)?.2:flag;for(const [u,v] of [[a,y],[b,y],[b,z(b)],[a,z(a)]] as const)d.point(p(u,v,q+.02),ink(0xffffff),u,v,id,shape,0);d.quad(c,c+1,c+2,c+3)}
}
// --------------------------------------------------------------------- inside
export function roundWalls(){
   const d=new Smith(3001),ao=(y:number)=>y<C.y+.02?.55:y<13?.86:y>19.6&&y<20.4?.66:y>25.5?.84:1
   roundWall(d,C.r,C.y,C.spring+.1,[doorway,...portals,...windows],0x8a4f36,true,[12.9,14.4,18,19.7,20.36,21,24,25.6],ao)
   return d
}
export function floors(){
   const d=new Smith(3002),c=ink(0xffffff),disc=(r0:number,r1:number,rows:number)=>{const k=d.count,m=96;for(let j=0;j<=rows;j++)for(let i=0;i<=m;i++){const r=mix(r0,r1,j/rows),g=i/m*TAU;d.point(on(g,r,C.y),c,r,g,1,0,0)}d.join(k,m,rows)}
   disc(.02,inner-.09,3);disc(outer+.09,C.r+.1,5)
   // Through the gateway the boards run straight on.
   const k=d.count;for(let j=0;j<=1;j++)for(let i=0;i<=8;i++)d.point(at(mix(hall.x1-.02,vault.x1+.9,i/8),C.n+(j?1:-1)*vault.half,C.y-.004),c,i,j,.8,0,0);d.join(k,8,1,true)
   return d
}
export function furnish(k:Kit){
   const {brick,enamel,iron,wood,brass:b,cloth,bulb,dice:r}=k
   // -------------------------------------------------- the gateway and its vault
   {
      const f:Face=(u,y,q)=>at(hall.x1+1.2-q,C.n-u,y),o:Arch={g:0,half:vault.half,y0:C.y,spring:14.78,rise:vault.top-14.78},p=along(o,f),d=brick,n=30,c=ink(0x8a5a40)
      const first=d.count;for(let j=0;j<=6;j++)for(let i=0;i<=n;i++)d.point(p.at(i/n,0,-j*1.12),c,i/n*p.whole,j*1.12,mix(.62,1,clamp(Math.min(i,n-i)/3))*(j===0||j===6?.8:1),0,0);d.join(first,n,6,true)
      for(const q of [-1.7,-3.4,-5.1]){moulding(brick,p,-.08,q,.16,rock,54,.24);for(const s of [-1,1])brick.lathe(hall.x1+1.2-q,C.n+s*(vault.half-.06),[[.36,C.y],[.38,C.y+.2],[.30,C.y+.34],[.28,C.y+.6],[0,C.y+.64]],0xbfae8c,16)}
      // The arch in the thick wall of the big hall, seen from this side.
      const e:Face=(u,y,q)=>at(hall.x1+q,portico.n+u,y),a:Arch={g:0,half:portico.half,y0:C.y,spring:portico.spring,rise:portico.top-portico.spring},w=along(a,e);reveal(brick,w,0,0x8a5a40,1.2);stones(brick,along(a,(u,y,q)=>at(hall.x1+1.18+q,portico.n+u,y)),.40,.10,21,rock,r)
      // A lamp hangs in the middle of it.
      const l=at(116.4,C.n,16.9);wood.cord(at(116.4,C.n,vault.top-.1),l,.02,0x3a2c26,0);b.lathe(l.x,-l.z,[[.05,17.0],[.12,16.9],[.42,16.62],[.40,16.58]],brass,20);oval(bulb,l.clone().setY(16.52),.20,.17,.20,0xffd79a,{segments:14,steps:8,mask:()=>[1,1,0]})
   }
   // ---------------------------------------------------------------- the gates
   {
      const f:Face=(u,y,q)=>on(west+u/C.r,C.r-q,y),p=along(doorway,f);stones(brick,p,.72,.34,25,rock,r);moulding(b,p,-.02,.24,.07,brass);moulding(brick,p,.80,.10,.11,0xb7a47e)
   }
   gates.forEach((o,i)=>{
      const f:Face=(u,y,q)=>on(o.g+u/C.r,C.r-q,y),a=portals[i],p=along(a,f)
      stones(brick,p,.58,.40,17,rock,r);reveal(brick,p,C.wall+.5,0x7a4a36);moulding(b,p,-.02,.28,.06,brass);moulding(brick,p,.66,.10,.10,0xb7a47e)
      for(const s of [-1,1])brick.lathe(...((q:V)=>[q.x,-q.z] as const)(f(s*(a.half+.29),0,.10)),[[.50,C.y],[.52,C.y+.12],[.46,C.y+.26],[.44,C.y+.42],[.40,C.y+.52],[0,C.y+.56]],0xbfae8c,18)
      // The step under the door: flags of stone, worn round by many wheels.
      {
         const d=brick,k=d.count,m=10,rows=4,tone=ink(0xb3a283);for(let j=0;j<=rows;j++)for(let i=0;i<=m;i++){const s=i/m*2-1,e=j/rows;d.point(f(s*(a.half+.34),C.y+.035-.02*Math.sin(e*Math.PI),mix(.06,-C.wall-.62,e)),tone,s*(a.half+.34),e*2.1,(1-.35*e)*(Math.abs(s)>.9?.62:1),0,0)}
         d.join(k,m,rows,true);sweep(brick,Array.from({length:9},(_,i)=>hoop(f((i/4-1)*(a.half+.30),C.y,.06),.07,.055)),ink(0xbfae8c),{sides:8,divisions:14,length:1})
      }
      // Over each of them a shield of enamel says who lives there.
      const c=f(0,portal.top+.52,.30),Z=new V(-Math.sin(o.g),0,Math.cos(o.g)),X=new V(-Z.z,0,Z.x).multiplyScalar(-1),Y=new V(0,1,0),frame=(x:number,y:number,z:number)=>c.clone().addScaledVector(X,x).addScaledVector(Y,y).addScaledVector(Z,z)
      const disc=(rad:number,z0:number,z1:number,tone:number)=>enamel.drum(frame(0,0,z0),frame(0,0,z1),rad,tone,{sides:34})
      disc(.92,-.20,.02,0xf1dfb4);sweep(b,Array.from({length:29},(_,j)=>{const g=j/28*TAU;return hoop(frame(Math.cos(g)*.92,Math.sin(g)*.92,.02),.075)}),ink(brass),{sides:8,divisions:44,length:1});disc(.74,.02,.04,[0xcfe0d0,0xe6c9b8,0xbfdcd8,0xe9d2bb,0xd3dfb9][i])
      emblem(enamel,i,(x,y,z)=>frame(x,y,z+.05),.62)
      // The way behind it, and what one sees of the day at the end.
      const back=along({...a},(u,y,q)=>on(o.g+u/C.r,C.r+C.wall+.5-q,y)),n=20,k0=brick.count,tone=ink(0x5a4034);for(let j=0;j<=2;j++)for(let q=0;q<=n;q++)brick.point(back.at(q/n,0,-j*1.1),tone,q/n*back.whole,j,mix(.55,.9,clamp(Math.min(q,n-q)/3)),0,0);brick.join(k0,n,2)
   })
   // -------------------------------------------------------------- the windows
   lights.forEach(g=>{const f:Face=(u,y,q)=>on(g+u/C.r,C.r-q,y),o=windows[0],p=along(o,f);reveal(brick,p,.8,0x8a5a40);stones(brick,p,.34,.16,15,rock,r,.14,.86);glaze(k,f,o,-.55,6);sweep(brick,[-1,-.5,0,.5,1].map(q=>hoop(f(q*(o.half+.35),o.y0-.05,.10),.11,.24)),ink(rock),{sides:8,divisions:8,length:1})})
   // -------------------------------------------------------------- the gallery
   {
      const {y}=loge,boards=[0xa8743c,0x9a6836,0xb48046,0x8f5f32]
      // Its floor: planks that run round, three deep.
      for(let j=0;j<4;j++){const a=loge.r+.10+j*.70,e=a+.68,m=48;for(let i=0;i<m;i++){const g0=(i+.012+(j%2)*.5)/m*TAU,g1=(i+.988+(j%2)*.5)/m*TAU;k.arc(wood,C.x,C.n,[[a,y-.10],[a+.02,y-.01],[(a+e)/2,y+.002],[e-.02,y-.01],[e,y-.10]],g0,g1,ink(boards[Math.floor(r(0,3.99))]).clone().multiplyScalar(r(.86,1.1)),3)}}
      k.arc(wood,C.x,C.n,[[C.r+.05,y-.34],[loge.r+.02,y-.34]],0,TAU,0x7a5232,72)
      // A moulded edge, gilt where it catches the light.
      for(const [rad,h,w,t] of [[loge.r+.02,y-.20,.20,walnut],[loge.r-.10,y-.05,.07,brass],[loge.r-.04,y-.40,.08,0xb7a47e]] as const)k.round(t===walnut?wood:t===brass?b:enamel,C.x,C.n,h,rad,w*.62,t,0,TAU,w)
      // Turned spindles with a handrail on them.
      const spindle=[[.050,0],[.050,.08],[.030,.12],[.046,.24],[.062,.40],[.040,.56],[.028,.66],[.044,.74],[.044,.86]] as const,m=216,R=loge.r+.09
      for(let i=0;i<m;i++){const g=(i+.5)/m*TAU,q=on(g,R,0),c=ink(i%2?honey:0xb48046);if(i%9===0)continue;wood.dice();const k0=wood.count;spindle.forEach(([w,h],j)=>{for(let s=0;s<=6;s++){const e=s/6*TAU;wood.point(new V(q.x+Math.sin(e)*w,y+h,q.z+Math.cos(e)*w),c,s/6,h*3,j<2?.75:1,0,0)}});wood.join(k0,6,spindle.length-1)}
      for(let i=0;i<24;i++){const g=(i*9+.5)/m*TAU,q=on(g,R,0);wood.dice();const k0=wood.count,post=[[.10,0],[.105,.1],[.075,.16],[.085,.5],[.075,.86],[.105,.92],[.10,1.06],[.13,1.10],[.10,1.24],[0,1.30]];post.forEach(([w,h])=>{for(let s=0;s<=10;s++){const e=s/10*TAU;wood.point(new V(q.x+Math.sin(e)*w,y+h,q.z+Math.cos(e)*w),ink(walnut),s/10,h*2,1,0,0)}});wood.join(k0,10,post.length-1)}
      k.round(wood,C.x,C.n,y+.90,R,.055,honey,0,TAU,.085);k.round(wood,C.x,C.n,y+.06,R,.04,walnut,0,TAU,.07)
      // Twelve brackets that curl like ferns, and a lantern on each of them.
      for(let i=0;i<12;i++){
         const g=west+(i+.5)*TAU/12,q=(rad:number,h:number,s=0)=>on(g+s/rad,rad,h)
         sweep(iron,[q(C.r-.02,17.3),q(C.r-.34,17.9),q(C.r-.60,18.8),q(C.r-1.3,19.7),q(loge.r+.5,20.18),q(loge.r+.02,20.25)].map((p,j)=>hoop(p,[.10,.13,.13,.12,.10,.08][j],[.12,.15,.15,.13,.10,.08][j])),ink(0x3f5a55),{sides:9,divisions:26,length:1})
         sweep(iron,[q(C.r-.60,18.8),q(C.r-1.25,18.75),q(C.r-1.62,19.2),q(C.r-1.30,19.55),q(C.r-1.02,19.25),q(C.r-1.2,19.08)].map((p,j)=>hoop(p,.075-.008*j)),ink(0x3f5a55),{sides:8,divisions:26,length:1})
         for(const s of [-1,1])oval(b,q(C.r-.30,17.86,s*.16),.09,.13,.09,brass,{segments:12,steps:7});oval(b,q(loge.r+.0,20.24),.13,.13,.13,brass,{segments:14,steps:8})
         const l=q(loge.r+.30,19.42);wood.cord(q(loge.r+.30,20.2),l,.016,0x3a2c26,0);b.lathe(l.x,-l.z,[[.03,19.44],[.10,19.38],[.30,19.18],[.28,19.15]],brass,18);oval(bulb,l.clone().setY(19.10),.15,.14,.15,0xffd79a,{segments:12,steps:7,mask:()=>[1,1,0]})
      }
      // Pennants hang from bracket to bracket.
      const inks=[0xc8503a,0xe9b04a,0x2f7f78,0xf1dfb4,0x7f9445].map(ink)
      for(let i=0;i<12;i++){const a=west+(i+.5)*TAU/12,e=a+TAU/12,A=on(a,loge.r+.05,20.2),E=on(e,loge.r+.05,20.2),m_=on((a+e)/2,loge.r+.05,20.2).sub(A.clone().add(E).multiplyScalar(.5));pennants(cloth,A.add(m_.clone().multiplyScalar(.5)),E.add(m_.multiplyScalar(.5)),.62,9,inks,.40)}
   }
   // ----------------------------------------------------- the rings in the floor
   for(const [rad,w,t] of [[inner,.12,brass],[outer,.12,brass],[C.r-.55,.05,0x8f7030]] as const)k.round(b,C.x,C.n,C.y-.015,rad,.045,t,0,TAU,w)
   for(let i=0;i<48;i++){const g=(i+.5)/48*TAU;for(const rad of [inner,outer])oval(iron,on(g,rad,C.y+.028),.035,.016,.035,0x5d4636,{segments:8,steps:4})}
   vents.forEach(o=>{
      // A grate like the lid of a stove, with a rim that has been stepped on.
      for(const [rad,w,h] of [[o.r,.13,.05],[o.r*.66,.055,.03],[o.r*.33,.055,.03]] as const)k.round(iron,o.x,o.n,C.y+.012,rad,h,rad===o.r?0x6a5a4c:0x4b403b,0,TAU,w)
      for(let i=0;i<18;i++){const g=i/18*TAU,q=(rad:number,h:number)=>at(o.x+Math.sin(g+rad*.16)*rad,o.n+Math.cos(g+rad*.16)*rad,C.y+h);sweep(iron,[.24,.8,1.25,o.r].map(v=>hoop(q(v,.016),.030,.045)),ink(0x4b403b),{sides:6,divisions:7,length:1})}
      oval(b,at(o.x,o.n,C.y+.02),.26,.05,.26,brass,{segments:16,steps:6});k.arc(brick,o.x,o.n,[[o.r,C.y+.006],[0,C.y+.006]],0,TAU,0x1c1412,24)
   })
   // ------------------------------------------------------------ iron and glass
   dome(k,6,.10);crown(k)
   // Four sockets under the gallery, each over its door, and the big one above.
   for(const o of sockets){
      const g=gates[o.door].g,q=(rad:number,h:number,s=0)=>on(g+s/rad,rad,h)
      sweep(iron,[q(C.r,19.9),q(C.r-1.2,20.25),q(loge.r+.1,20.3),q(loge.r-.25,20.1)].map((p,j)=>hoop(p,[.16,.15,.14,.16][j])),ink(0x5d4636),{sides:10,divisions:16,length:1});b.lathe(o.x,o.n,[[.20,20.22],[.27,20.14],[.27,20.0],[.20,19.94],[.12,19.9]],brass,18)
   }
   b.lathe(C.x,C.n,[[.20,apex.y+1.2],[.42,apex.y+.9],[.56,apex.y+.4],[.56,apex.y+.1],[.40,apex.y-.05],[.24,apex.y-.12]],brass,24)
}
// Ribs that fork once on their way up, hoops, and a pane for every gap. Seen
// from inside every seventh pane has a colour.
const ribs=24,hoops=[1,.86,.70,.53,.35,.17,0]
const reach=C.r+.62,eye=C.eye
const arcAt=(f:number,lift=0)=>{const d=mix(eye,reach,f);return [d,domeAt(Math.max(eye+.001,d))+lift] as const}
export function dome(k:Kit,flag:number,lift:number,bars=true){
   const {zinc,pane:d}=k,step=TAU/ribs
   if(bars){
      for(let i=0;i<ribs;i++){const g=west+(i+.5)*step,main=i%2===0,line=Array.from({length:15},(_,j)=>{const f=1-j/14,[rad,y]=arcAt(f,-.04);return hoop(on(g,rad,y),(main?.17:.085)*mix(.7,1,f),(main?.13:.07)*mix(.7,1,f))});sweep(zinc,line,ink(green),{sides:main?9:7,divisions:22,length:1})}
      for(const f of hoops){const [rad,y]=arcAt(f,-.05);k.round(zinc,C.x,C.n,y,rad,f===1||f===0?.20:.085,green,0,TAU,f===1||f===0?.16:.07)}
      // Between the ribs, iron leaves.
      for(let i=0;i<ribs;i+=2){const g=west+(i+.5)*step,[rad,y]=arcAt(.86,-.12);for(const s of [-1,1])sweep(zinc,[on(g,rad-.05,y-.9),on(g+s*.055,rad-.12,y-.45),on(g+s*.10,rad-.10,y-.20),on(g+s*.115,rad-.10,y-.42),on(g+s*.09,rad-.10,y-.50)].map((p,j)=>hoop(p,.05-.006*j)),ink(0x5f9284),{sides:7,divisions:16,length:1})}
   }
   const rows=11
   for(let i=0;i<ribs;i++)for(let j=0;j<rows;j++){
      const f0=j/rows,f1=(j+1)/rows,g0=west+(i-.5)*step,id=d.dice(),c=d.count,hue=flag===6&&(j===0||j===rows-1||j===4&&i%2===0)?.2:flag
      for(const f of [f0,f1])for(let q=0;q<=2;q++){const [rad,y]=arcAt(f,lift);d.point(on(g0+step*q/2,rad,y),ink(0xffffff),q,f,id,hue,0)}
      for(let q=0;q<2;q++)d.quad(c+q,c+q+1,c+q+4,c+q+3)
   }
}
// The same dome from outside: small panes in thin bars, each hung a little
// differently, and a skirt of copper that carries the rain over the wall.
function glasshouse(k:Kit){
   const {zinc,pane:d}=k,cols=72,rows=16,step=TAU/cols,R=C.r+C.wall,top=C.spring+.3,[rim,foot]=arcAt(1,.14)
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const id=d.dice(),c=d.count,g=west+i*step
      for(const f of [j/rows,(j+1)/rows])for(const q of [0,1]){const [rad,y]=arcAt(f,.14);d.point(on(g+step*q,rad,y),ink(0xffffff),q,f,id,11,0)}
      d.quad(c,c+1,c+3,c+2)
   }
   for(let i=0;i<cols;i++){
      const main=i%6===0,half=i%3===0,n=main?16:12,line=Array.from({length:n},(_,j)=>{const f=1-j/(n-1)*(main||half?1:i%2?.5:.75),[rad,y]=arcAt(f,main?.20:.17);return hoop(on(west+i*step,rad,y),(main?.17:half?.075:.045)*mix(.6,1,f),(main?.14:.06)*mix(.6,1,f))})
      sweep(zinc,line,ink(main?green:0x6f978c),{sides:main?8:5,divisions:main?28:16,length:1})
   }
   for(let j=1;j<rows;j++){const [rad,y]=arcAt(j/rows,.17),wide=j%5===0;k.round(zinc,C.x,C.n,y,rad,wide?.11:.05,wide?green:0x6f978c,0,TAU,wide?.09:.05)}
   const slope=[[R+.62,top+.10],[R+.60,top+.34],[mix(R+.5,rim,.5),mix(top+.5,foot,.42)],[rim+.16,foot-.02],[rim+.02,foot+.20],[rim-.30,foot+.26]] as [number,number][]
   k.arc(zinc,C.x,C.n,slope,0,TAU,0x6fa294,96)
   for(let i=0;i<cols;i++){const g=west+(i+.5)*step;sweep(zinc,slope.slice(1,5).map(([rad,y])=>hoop(on(g,rad+.02,y+.03),.055)),ink(0x5f9284),{sides:5,divisions:8,length:1})}
   k.round(zinc,C.x,C.n,foot+.10,rim+.02,.17,green,0,TAU,.15)
}
// The lantern on top, seen from below: a ring of small windows, and the hatch
// out of which everything comes.
function crown(k:Kit){
   const {zinc,brick,wood,iron,brass:b}=k,y=C.top
   k.arc(zinc,C.x,C.n,[[eye-.05,y-.1],[eye-.05,y+.5]],0,TAU,0x4d6f67,40);k.arc(brick,C.x,C.n,[[eye-.05,y+3.1],[2.6,y+3.7],[0,y+3.9]],0,TAU,0x6a4a38,32)
   for(let i=0;i<16;i++){const g=i/16*TAU;sweep(zinc,[hoop(on(g,eye-.08,y+.4),.09),hoop(on(g,eye-.08,y+3.2),.09)],ink(green),{sides:7,divisions:1,length:1});const c=k.pane.count,id=k.pane.dice();for(const [a,h] of [[0,.5],[1,.5],[1,3.1],[0,3.1]] as const)k.pane.point(on(g+a*TAU/16,eye,y+h),ink(0xffffff),a,h,id,i%4?6:.2,0);k.pane.quad(c,c+1,c+2,c+3)}
   k.round(wood,C.x,C.n,y+.02,eye-.1,.22,walnut,0,TAU,.26);k.round(b,C.x,C.n,y-.18,eye-.18,.06,brass)
   // Beams across it, and the wheel over which the thickest cable runs.
   for(const g of [.4,.4+Math.PI/2])sweep(iron,[-1,-.4,0,.4,1].map(f=>hoop(at(C.x+Math.sin(g)*f*(eye-.1),C.n+Math.cos(g)*f*(eye-.1),y-.25-.10*(1-f*f)),.20,.15)),ink(0x4b3a32),{sides:8,divisions:10,length:1})
}
// -------------------------------------------------------------------- outside
export function outsideOf(k:Kit){
   const {brick,zinc,brass:b,dice:r,enamel,iron}=k,R=C.r+C.wall,top=C.spring+.3
   {
      // Twelve buttresses, a foot that leans, and a crown of bricks set on edge.
      for(let i=0;i<12;i++){const g=west+(i+.5)*TAU/12;for(const [w,h0,h1,p] of [[1.05,5,14,.95],[.85,14,22,.62],[.70,22,top-1.1,.36]] as const){const q=(s:number,o:number,h:number)=>on(g+s*w/R,R-.1+o,h),line=[[-1,0],[-1,.7],[-.72,1],[.72,1],[1,.7],[1,0]] as const,c=brick.count,t=ink(0x7f4732);for(const [h,sh,ao] of [[h0,1,.7],[h1-.35,1,1],[h1,.55,1],[h1+.25,.1,1]] as const)for(const [s,o] of line)brick.point(q(s,o*p*sh,h),t,s*w,h,ao,0,0);brick.join(c,line.length-1,3)}}
      for(const [rad,h,w,hh,t] of [[R+.10,12.2,.20,.18,rock],[R+.08,20.2,.16,.14,0x8f6a52],[R+.16,top-.95,.18,.14,rock],[R+.30,top-.15,.34,.22,rock],[R+.52,top+.12,.16,.13,0x5f9284]] as const)k.round(t===0x5f9284?zinc:brick,C.x,C.n,h,rad,hh,t,0,TAU,w)
      for(let i=0;i<120;i++){const g=(i+.5)/120*TAU;oval(brick,on(g,R+.16,top-.55),.19,.26,.17,i%2?0x9a5a40:0x86492f,{segments:8,steps:5})}
      lights.forEach(g=>{const f:Face=(u,y,q)=>on(g-u/R,R+q,y),o=windows[0],p=along(o,f);stones(brick,p,.40,.16,17,rock,r);reveal(brick,p,.6,0x7a4632);glaze(k,f,o,-.45,10,true)})
      for(const g of [lights[1],lights[3]].map((v,i)=>v+(i?.0:.0))){const f:Face=(u,y,q)=>on(g-u/R,R+q,y),o:Arch={g,half:1.2,y0:14.6,spring:16.8,rise:1.2},p=along(o,f);stones(brick,p,.34,.14,11,rock,r)}
      // Out in the east everything leaves: a door with a roof of its own.
      gates.forEach((o,i)=>{
         const f:Face=(u,y,q)=>on(o.g-u/R,R+q,y),a=portals[i],p=along(a,f);stones(brick,p,.62,.40,17,rock,r);const c=enamel.count,n=20,t=ink(i%2?teal:deepTeal);for(let j=0;j<=n;j++){const u=-a.half*Math.cos(j/n*Math.PI);for(const y of [a.y0,archY(a,u)])enamel.point(f(u,y,-.1),t,u,y,y===a.y0?.7:1,0,0)}for(let j=0;j<n;j++)enamel.quad(c+2*j,c+2*j+2,c+2*j+3,c+2*j+1)
         for(const s of [-1,1])sweep(iron,[f(s*2.3,17.2,0),f(s*2.3,17.6,1.1),f(s*2.3,18.5,2.1)].map(q=>hoop(q,.09)),ink(0x3f5a55),{sides:8,divisions:10,length:1})
         const d=zinc.count,cols=12;for(let j=0;j<=4;j++)for(let q=0;q<=cols;q++){const u=mix(-3.3,3.3,q/cols),e=j/4;zinc.point(f(u,19.6-.95*e-.35*e*e+.30*Math.cos(u/3.3*1.4),.02+2.7*e),ink(0x7fa79b),u,e*2.7,1,0,0)}zinc.join(d,cols,4)
      })
      // The vault over the gateway, between the two houses.
      const line=(f:number)=>{const g=f*Math.PI;return [-Math.cos(g)*(vault.half+.7),14.7+Math.sin(g)*(vault.top-14.7+.9)] as const},c=zinc.count,m=20;for(const x of [hall.x1+1.0,115,117.2,119.4])for(let i=0;i<=m;i++){const [u,y]=line(i/m);zinc.point(at(x,C.n+u,i===0||i===m?8:y),ink(0x7b888d),i,x,1,1,0)}zinc.join(c,m,3)
      for(const x of [115,117.2])sweep(zinc,Array.from({length:15},(_,i)=>{const [u,y]=line(i/14);return hoop(at(x,C.n+u,y+.05),.09)}),ink(0x5f9284),{sides:7,divisions:24,length:1})
   }
   glasshouse(k)
   // The lantern on the very top: windows, a hat of copper, and a parcel in the
   // wind that has been on its way for eighty years.
   const y=C.top;k.arc(zinc,C.x,C.n,[[eye+.42,y-.35],[eye+.34,y+.45],[eye+.10,y+.55]],0,TAU,0x5f9284,40)
   for(let i=0;i<16;i++){const g=i/16*TAU;sweep(zinc,[hoop(on(g,eye+.06,y+.4),.11),hoop(on(g,eye+.06,y+3.2),.11)],ink(green),{sides:7,divisions:1,length:1});const c=k.pane.count,id=k.pane.dice();for(const [a,h] of [[0,.5],[1,.5],[1,3.1],[0,3.1]] as const)k.pane.point(on(g-a*TAU/16,eye+.02,y+h),ink(0xffffff),a,h,id,11,0);k.pane.quad(c,c+1,c+2,c+3)}
   k.arc(zinc,C.x,C.n,[[eye+.75,y+3.0],[eye+.62,y+3.25],[3.6,y+4.0],[2.2,y+4.9],[1.0,y+5.9],[.42,y+7.0],[.30,y+7.6],[.42,y+7.8],[.16,y+8.1]],0,TAU,0x5f9284,40)
   b.lathe(C.x,C.n,[[.10,y+8.0],[.12,y+9.6],[.05,y+9.8]],brass,10);enamel.lathe(C.x,C.n,[[.84,y+9.7],[.90,y+9.76],[.90,y+10.4],[.96,y+10.4],[.96,y+10.7],[0,y+10.78]],0xe9b04a,24);for(const g of [.4,.4+Math.PI/2]){const s=(v:number,h:number)=>at(C.x+Math.sin(g)*v,C.n+Math.cos(g)*v,y+h);sweep(enamel,[s(-.93,9.74),s(-.99,10.6),s(-.6,10.83),s(0,10.84),s(.6,10.83),s(.99,10.6),s(.93,9.74)].map(p=>hoop(p,.05,.10)),ink(0xc8442f),{sides:7,divisions:24,length:1})}
   for(const s of [-1,1])sweep(enamel,[[0,0],[.32,.44],[.68,.42],[.66,.12],[.25,.04],[0,0]].map(([v,q])=>hoop(at(C.x+v*s*.9,C.n+v*s*.4,y+10.85+q),.06,.09)),ink(0xc8442f),{sides:7,divisions:24,length:1})
   // Ivy has found this wall as well.
   for(let i=0;i<9;i++){const g=2.0+i*.11+(i>4?1.5:0),h=r(15,24);k.vines.stem([on(g,R+.45,7.5),on(g+r(-.04,.04),R+.3,h*.5+6),on(g+r(-.06,.06),R+.24,h)],{r0:.09,r1:.03,sides:6,leaves:70,leafSize:2,seed:900+i})}
}
export function outerWalls(){const d=new Smith(3003);roundWall(d,C.r+C.wall,3,C.spring+.3,windows,0x854a33,false,[9,12,20],y=>y<9?.7:1);return d}
export class Roundhouse{
   readonly inner=new T.Group();readonly outer=new T.Group()
   constructor(u:Fields,m:Stuffs){
      const p=roundPaints(u),put=(d:Smith,paint:T.Material,name:string,g:T.Group)=>{const o=d.mesh(paint,name);g.add(o);return o}
      const make=(seed:number,name:string,draw:(k:Kit)=>void,to:T.Group)=>{const k=new Kit(seed,name);draw(k);to.add(k.build(m))}
      put(roundWalls(),p.wall,'Walls of the shipping hall',this.inner);put(floors(),p.floor,'Floor of the shipping hall',this.inner)
      make(3101,'the shipping hall',furnish,this.inner)
      put(outerWalls(),m.brick as T.Material,'Shipping hall from outside',this.outer);make(3201,'the shipping hall from outside',outsideOf,this.outer)
   }
}
