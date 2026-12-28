import * as T from 'three'
import {V,TAU,clamp,damp,mix,noise,rng,smooth,up,wrap} from '../../math'
import {Draft} from '../../art/mesh'
import {loft,oval} from '../../art/loft'
import {ring as hoop,sweep} from '../../art/sweep'
import {panel} from '../../cast/form'
import {Tubes} from '../../cast/limbs'
import {celPaint} from '../../cast/paint'
import type {Fields} from '../../render/field'
import {shier} from '../../render/shy'
import type {Clouds} from '../../render/steam'

// Bannamageddon, as on the sheet: a banana as tall as a house door is wide,
// whose lower end is the bow of a machine on tracks. The stern face is only
// painted on the peel. Under it there is a screen, and that has been smiling
// at nobody for eighty years.
const yellow=0xf0bd2c,ripe=0xd99422,green=0x93a83a,brown=0x5a3a22,steel=0x7c868a,gun=0x4a4a50,rubber=0x37333a,enamel=0xe3a323,honey=0xc79a45,teal=0x2f7f78
export const cables=5
// What one can see of his headlights: how far, and half of how wide.
export const beam={far:12.5,half:.40}
export interface FistSeen{readonly side:number;readonly state:string;readonly p:V;readonly v:V;readonly age:number;readonly spin:number}
/** What one sees of him. Whoever has rules for him, on his island or in the castle, answers this. */
export interface BannoSeen{
   readonly king:{
      readonly p:V;readonly yaw:number;readonly phase:string;readonly act:string;readonly f:number;readonly age:number;readonly hp:number;readonly mended:boolean
      readonly run:readonly number[];readonly fists:readonly FistSeen[];readonly cutAt:readonly number[];readonly impact:number;readonly landed:number
      readonly why:string;readonly gaze:number;readonly dizzy:unknown;readonly aloft:unknown;readonly dark:unknown;readonly line:number;readonly open:unknown
      readonly story?:string;readonly saying:number;readonly sentence:number
      socket(i:number,out:V):unknown
   }
   readonly r:{readonly hero:{readonly p:V}};readonly trail:{readonly scene?:{readonly id:string;readonly age:number}}
   readonly dusk:number
}
const hue=(c:number,k=1)=>new T.Color(c).multiplyScalar(k)
// ------------------------------------------------------------ the shape of him
// From the tip of his nose, back between the tracks and up to the stalk: how
// far in front, how high, how thick.
const spine:[number,number,number][]=[[2.30,.60,.05],[2.24,.62,.17],[2.04,.70,.31],[1.72,.86,.48],[1.32,1.10,.64],[.92,1.44,.76],[.60,1.90,.83],[.36,2.42,.85],[.24,2.96,.81],[.25,3.44,.70],[.36,3.88,.52],[.52,4.20,.32],[.66,4.44,.175],[.80,4.68,.135],[.92,4.88,.155],[.95,4.92,.10],[.95,4.92,0]]
const cat=(a:number,b:number,c:number,d:number,t:number)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
const last=spine.length-1
const bone=(s:number)=>{
   const k=clamp(s,0,last-1e-6),i=Math.floor(k),t=k-i,q=(j:number)=>spine[clamp(j,0,last)],v=(n:0|1|2)=>cat(q(i-1)[n],q(i)[n],q(i+1)[n],q(i+2)[n],t)
   return {z:v(0),y:v(1),r:Math.max(0,v(2))}
}
// Five soft edges, as every banana has. In front it is flat, for a face.
const ridge=(a:number,s:number)=>1-.050*Math.cos(5*a)*smooth(1.5,4,s)*smooth(13,10,s)
const skin=(s:number,a:number,lift=0,out=new V())=>{
   const c=bone(s),e=bone(s+.02),d=bone(s-.02),tz=e.z-d.z,ty=e.y-d.y,l=Math.hypot(tz,ty)||1,r=(c.r+lift)*ridge(a,s)
   return out.set(Math.sin(a)*r,c.y-tz/l*Math.cos(a)*r,c.z+ty/l*Math.cos(a)*r)
}
// Above this he can bend. Below it he is bolted to his tracks.
export const waist=new V(0,2.02,.54)
const root=6.35,brow=9.55
// Five strips of peel: the face, two at the sides and two at the back.
const strips=[{a:0,half:.80},{a:1.40,half:.60},{a:-1.40,half:.60},{a:2.56,half:.585},{a:-2.56,half:.585}]
// The one in front lies over a screen and its frame.
const proud=[.115,.030,.030,.030,.030]
const taper=(v:number)=>v<.70?1:Math.cos((v-.70)/.30*Math.PI*.5)**.62
const coat=/*glsl*/`
   vec3 g=brush(patchUV*vec2(1.7,2.3)+A.zy*.7);
   base*=.90+.20*g.r;wrap=.14;rim=.24;spice=.24;
`
// What is painted on the front strip, by somebody who had a break to fill.
const mask=/*glsl*/`
   float u_=patchUV.x,v_=patchUV.y;
   vec3 g=brush(vec2(u_*.7+A.y*3.1,v_*1.3));
   if(gl_FrontFacing){
      base*=.90+.20*g.r;
      // The seams between the strips, and freckles that come with age.
      base=mix(base,dye(vec3(.62,.36,.10)),.75*smoothstep(.90,.99,abs(u_)));
      vec2 k_=vec2(u_*3.1+A.y*5.,v_*7.),c_=floor(k_),w_=fract(k_)-.5-.5*(vec2(rand(c_),rand(c_+7.))-.5);
      base=mix(base,dye(vec3(.42,.24,.10)),.62*(1.-smoothstep(.05,.10,length(w_*vec2(1.,.6))))*step(.62,rand(c_+3.)));
      if(A.y<.5){
         vec2 f=vec2(u_*.66,(v_-.50)*1.84);
         float sx=f.x<0.?-1.:1.,ax=abs(f.x),px=fwidth(f.y)*.9+.003,mad=mood.x;
         vec3 ink=dye(vec3(.20,.075,.045)),milk=dye(vec3(1.,.96,.84)),tint=ink;float cover=0.;
         vec2 e=vec2(ax-.245-sx*look.x*.045,f.y-.08-look.y*.04)/vec2(.125,.190);
         if(mood.y>.5){
            float l=length(e*vec2(.86,1.)),turn=atan(e.y,e.x*sx),s=abs(fract(l*1.7-turn/6.2831853-t*.6*sx)-.5);
            cover=1.-smoothstep(1.12,1.12+px*7.,l);tint=mix(ink,milk,smoothstep(.20,.20+px*5.,s));
            float ringed=1.-smoothstep(.08,.08+px*7.,abs(l-1.12));tint=mix(tint,ink,ringed);cover=max(cover,ringed);
         }else{
            float open_=1.-.93*mood.z,l=length(vec2(e.x,e.y/open_)),lid=e.y-(.72-.62*max(0.,mad)+(e.x+.5)*.62*max(0.,mad));
            float body=(1.-smoothstep(1.,1.+px*6./open_,l))*smoothstep(px*4.,-px*4.,lid);
            float shine=1.-smoothstep(.8,1.05,length((e-vec2(-.26*sx,.20))/vec2(.30,.24)));
            tint=mix(ink,milk,shine*step(.5,open_));cover=body;
         }
         float bx=(ax-.245)/.185,by=.335+bx*.100*mad-.03*bx*bx-.05*max(0.,mad)+.05*max(0.,-mad)+look.y*.02,brow=(1.-smoothstep(.034,.034+px,abs(f.y-by)*(1.+.4*bx)))*(1.-smoothstep(.9,1.05,abs(bx)));
         tint=mix(tint,ink,brow);cover=max(cover,brow);
         float mx=f.x/.215,my=-.275,bend=mix(.075,-.060,smoothstep(-.6,.8,mad)),line_=(1.-smoothstep(.026,.026+px,abs(f.y-my-bend*(mx*mx-.4))))*(1.-smoothstep(.95,1.06,abs(mx)))*(1.-smoothstep(.1,.3,mood.w));
         vec2 mo=(f-vec2(0.,my))/vec2(.17,.02+.12*mood.w);float hole=(1.-smoothstep(1.,1.+px*9.,length(mo)))*smoothstep(.1,.3,mood.w);
         tint=mix(tint,ink,max(line_,hole));tint=mix(tint,milk,hole*smoothstep(.30,.42,mo.y));cover=max(cover,max(line_,hole));
         cover*=.90+.10*g.g;base=mix(base,tint,cover);
         float cheek=length(vec2(ax-.43,f.y+.13)/vec2(.085,.06));base=mix(base,dye(vec3(.86,.40,.13)),.50*smoothstep(1.1,.5,cheek)*(1.-cover));
      }
   }else{
      // Inside it is pale, with threads that run from end to end.
      base=dye(vec3(.955,.885,.69))*(.92+.14*g.r)*(1.-.10*smoothstep(.55,.8,texture(randomField,vec2(u_*2.1+A.y,v_*.21)).g));
   }
   ao=A.x;wrap=.20;rim=.22;spice=.26;
`
// The screen. Teal glass with lines in it, and a face made of light.
const screen=/*glsl*/`
   vec2 f=patchUV;float px=fwidth(f.y)+.003,wake=face_.x,glad=face_.y,talk=face_.z;
   float edge=max(abs(f.x)*.98,abs(f.y))+.10*pow(abs(f.x*f.y),2.);
   vec3 deep=mix(vec3(.018,.075,.085),vec3(.045,.235,.240),1.-.55*length(f));
   float scan=.90+.10*sin(P.y*190.);
   float sx=f.x<0.?-1.:1.,ax=abs(f.x);vec2 e=vec2(ax-.42-look.x*sx*.05,f.y-.20-look.y*.05);
   float blink=1.-.92*face_.w,eyeA=1.-smoothstep(.0,px*2.+.02,length(e/vec2(1.,1.35*blink))-.135);
   float bow=abs(e.y-.09+e.x*e.x*4.6)-.050,eyeB=(1.-smoothstep(0.,px*2.+.015,bow))*step(abs(e.x),.20);
   float eye=mix(eyeA,eyeB,step(.5,glad));
   float my=-.30,smile=(1.-smoothstep(0.,px*2.+.015,abs(f.y-my-.55*f.x*f.x*(.4+.6*max(glad,.35))+.02)-.040))*step(ax,.36);
   vec2 m=(f-vec2(0.,my))/vec2(.26,.05+.17*talk);float mouth=mix(smile,(1.-smoothstep(1.,1.12,length(m))),step(.12,talk));
   float idle=(1.-smoothstep(0.,px*2.+.01,abs(f.y+.02*sin(f.x*9.+t*2.))-.018))*step(ax,.7);
   float on=mix(idle*.55,max(eye,mouth),smoothstep(.3,.7,wake));
   float halo=exp(-3.2*length(max(vec2(0.),abs(f-vec2(0.,-.02))-vec2(.42,.22))));
   base=deep;add=(deep*1.5+vec3(.05,.42,.40)*halo*.42*wake+vec3(.62,1.35,1.18)*on*scan)*(.55+.45*wake);
   add*=1.-smoothstep(.90,1.0,edge)*.8;rim=.05;ao=1.;
`
// ------------------------------------------------------------ what he is made of
function trunk(from:number,to:number,rows:number){
   const b=new Draft(),n=56,p=new V(),c=new T.Color()
   for(let j=0;j<=rows;j++){const s=mix(from,to,j/rows);for(let i=0;i<=n;i++){
      const a=(i/n*2-1)*Math.PI;skin(s,a,0,p)
      c.setHex(yellow).lerp(hue(ripe),.50*smooth(4.5,1.2,s)+.10*Math.cos(5*a)**2).lerp(hue(green),smooth(10,12,s)*.92).lerp(hue(brown),Math.max(smooth(1.05,.6,s),smooth(13.6,14.1,s))).multiplyScalar(mix(.93,1.05,noise(a*2.2,s*1.3)))
      // Where the peel may come off, the shader wants to know where it is.
      b.point(p,c,i/n*5,s*.8,1,s>root&&s<brow+.5?(s-root)/(brow-root):-1,a)
   }}
   b.join(0,n,rows);return b
}
const under=/*glsl*/`
   vec3 g=brush(patchUV*vec2(.6,.9));base*=.90+.20*g.r;
   if(A.y>=0.){
      // Pale flesh wherever a strip has been. Above its point it stays yellow.
      float v=A.y,a=A.z,b_=abs(a),half_=b_<.80?.80:b_<2.0?.60:.585,mid_=b_<.80?0.:b_<2.0?1.40:2.56;
      float w=v<.70?1.:pow(max(0.,cos((v-.70)/.30*1.5707963)),.62),in_=smoothstep(.02,-.02,abs(b_-mid_)/half_-w+.13)*smoothstep(.05,.07,v)*smoothstep(.955,.935,v);
      base=mix(base,dye(vec3(.955,.870,.66))*(.90+.16*g.g),in_);
   }
   vec2 k_=vec2(patchUV.x*2.3,patchUV.y*2.1),c_=floor(k_),w_=fract(k_)-.5-.5*(vec2(rand(c_),rand(c_+7.))-.5);
   base=mix(base,dye(vec3(.42,.24,.10)),.55*(1.-smoothstep(.05,.10,length(w_*vec2(1.,.6))))*step(.70,rand(c_+3.))*step(A.y,0.));
   wrap=.16;rim=.24;spice=.28;
`
// A box without a corner anywhere, laid along z.
const lay=new T.Quaternion().setFromAxisAngle(new V(1,0,0),Math.PI/2)
function hull(){
   const b=new Draft(),at=(x:number,y:number,z:number)=>new V(x,y,z)
   // The engine, in yellow enamel, and what carries it.
   loft(b,[[-1.76,.30,.24],[-1.74,.70,.50],[-1.62,.86,.62],[-1.2,.90,.66],[-.5,.90,.66],[.1,.84,.62],[.3,.6,.5],[.32,0,0]],enamel,{segments:40,steps:3,flatten:.42,origin:at(0,1.22,0),rotation:lay,pigment:(c,_a,y)=>{c.multiplyScalar(mix(.86,1.04,smooth(-1.7,-1.1,y)))}})
   for(const z of [-1.34,-.62])sweep(b,Array.from({length:33},(_,i)=>{const a=i/32*TAU,e=.42,x=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**e,y=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**e;return hoop(at(x*.915,1.22+y*.675,z),.045,.07)}),hue(gun,1.5),{sides:8,divisions:64})
   for(const s of [-1,1])for(let i=0;i<4;i++)oval(b,at(s*.895,1.52-i*.17,-.98),.035,.050,.23,hue(0x5a3a1e),{segments:12,steps:6})
   // Between the tracks he is dark and oily.
   loft(b,[[-1.5,.5,.2],[-1.4,.86,.30],[1.0,.86,.30],[1.5,.6,.2],[1.52,0,0]],gun,{segments:26,steps:2,flatten:.5,origin:at(0,.62,0),rotation:lay})
   for(const z of [-1.44,-.5,.5,1.44])sweep(b,[hoop(at(-1.24,z*z>2?.82:.34,z),.12),hoop(at(1.24,z*z>2?.82:.34,z),.12)],hue(gun),{sides:9,divisions:1})
   // Where a hand stands on him: a plate with a rounded edge and a brass rim.
   loft(b,[[1.76,1.52,1.24],[1.79,1.68,1.36],[1.88,1.72,1.40],[1.925,1.64,1.33],[1.93,.02,.02]],teal,{segments:52,steps:2,flatten:.46,origin:at(0,0,-.52),mask:(_a,y)=>[1,y>1.92?2:0,0]})
   sweep(b,Array.from({length:49},(_,i)=>{const a=i/48*TAU,q=(v:number)=>Math.sign(v)*Math.abs(v)**.46;return hoop(at(q(Math.sin(a))*1.715,1.86,-.52+q(Math.cos(a))*1.395),.050)}),hue(honey),{sides:8,divisions:96})
   // Mudguards, drawn in one line from the front to the back.
   for(const s of [-1,1]){
      const line:[number,number][]=[[1.99,.74],[1.98,1.02],[1.84,1.32],[1.56,1.52],[1.1,1.62],[.2,1.67],[-1.0,1.66],[-1.55,1.56],[-1.86,1.30],[-1.96,.98]],k=b.count,rows=30,cols=8,cv=new T.CatmullRomCurve3(line.map(([z,y])=>at(0,y,z)),false,'centripetal')
      for(let j=0;j<=rows;j++){const p=cv.getPoint(j/rows);for(let i=0;i<=cols;i++){const f=i/cols*2-1,x=s*1.30+f*.47,drop=.10*Math.abs(f)**5;b.point(at(x,p.y-drop,p.z),hue(enamel,mix(1,.86,Math.abs(f)**4)),f,j/rows*4,1,0,0)}}
      b.join(k,cols,rows);for(const f of [-1,1])sweep(b,Array.from({length:15},(_,j)=>{const p=cv.getPoint(j/14);return hoop(at(s*1.30+f*.47,p.y-.10,p.z),.038)}),hue(ripe),{sides:7,divisions:40})
      // Pipes, three of them, each with its own idea of up.
      const pipe=(pts:V[],r:number)=>{sweep(b,pts.map(p=>hoop(p,r)),hue(steel),{sides:12,divisions:pts.length*6});const e=pts[pts.length-1],d=e.clone().sub(pts[pts.length-2]).normalize();sweep(b,[hoop(e.clone().addScaledVector(d,-.10),r*1.02),hoop(e.clone().addScaledVector(d,-.04),r*1.42),hoop(e.clone().addScaledVector(d,.06),r*1.42),hoop(e.clone().addScaledVector(d,.07),r*.9)],hue(steel,1.12),{sides:12,divisions:3})}
      pipe([at(s*.72,1.5,-1.10),at(s*1.02,1.86,-1.24),at(s*1.06,2.36,-1.34),at(s*1.02,2.84,-1.52),at(s*1.06,3.10,-1.74)],.125);pipe([at(s*.70,1.5,-.72),at(s*1.16,1.90,-.86),at(s*1.24,2.22,-.92),at(s*1.22,2.52,-1.06),at(s*1.26,2.70,-1.24)],.100)
      // A post for his arm, with a joint on top like a doorknob.
      loft(b,[[1.86,.24,.24],[1.95,.23,.23],[2.02,.15,.15],[2.28,.14,.14],[2.34,.17,.17],[2.36,0,0]],steel,{segments:18,steps:2,origin:at(s*1.12,0,-.10)});oval(b,at(s*1.12,2.46,-.10),.225,.225,.225,hue(steel,1.1),{segments:20,steps:12});sweep(b,Array.from({length:19},(_,i)=>hoop(at(s*(1.12+.0),2.46+Math.sin(i/18*TAU)*.235,-.10+Math.cos(i/18*TAU)*.235),.032)),hue(honey),{sides:7,divisions:28})
   }
   // The board on his back that all the cables go into.
   loft(b,[[-1.86,.02,.02],[-1.86,.56,.36],[-1.80,.62,.42],[-1.70,.60,.40]],gun,{segments:34,steps:2,flatten:.6,origin:at(0,1.42,0),rotation:lay,reverse:false})
   for(const [x,y,r] of ports)sweep(b,Array.from({length:17},(_,i)=>hoop(at(x+Math.sin(i/16*TAU)*r*1.35,y+Math.cos(i/16*TAU)*r*1.35,-1.87),.030)),hue(honey),{sides:7,divisions:24})
   // A collar of steel round his waist, and eight bolts to hold it.
   for(const [lift,r,tone] of [[.03,.105,steel],[.10,.045,honey]] as const)sweep(b,Array.from({length:41},(_,i)=>hoop(skin(6.1,i/40*TAU,lift),r)),hue(tone),{sides:9,divisions:64})
   for(let i=0;i<10;i++)oval(b,skin(6.1,(i+.5)/10*TAU,.14),.045,.045,.045,hue(steel,1.25),{segments:9,steps:6})
   // His number: he was the first, and the only one.
   for(const s of [-1,1]){const c=at(s*1.30,1.70,.72);void c}
   return b
}
const ports=[[-.36,1.60,.095],[.36,1.60,.095],[-.36,1.24,.095],[.36,1.24,.095],[0,1.42,.15]] as const
// One tread, one wheel. The track is a line round four rollers and two wheels.
function tread(){const b=new Draft();panel(b,new V(0,0,0),.80,.205,.085,.05,.022,rubber,3);panel(b,new V(0,0,.062),.74,.075,.055,.030,.018,0x474149,3);return b}
function wheel(){
   const b=new Draft(),turn=new T.Quaternion().setFromAxisAngle(new V(0,0,1),-Math.PI/2)
   loft(b,[[-.30,.02,.02],[-.30,.80,.80],[-.26,.94,.94],[-.20,1,1],[.20,1,1],[.26,.94,.94],[.29,.80,.80],[.24,.70,.70],[.22,.34,.34],[.30,.30,.30],[.34,.18,.18],[.345,0,0]],gun,{segments:28,steps:1,rotation:turn,pigment:(c,_a,y)=>{if(y>.21)c.setHex(enamel).multiplyScalar(y>.27?1:.84)}})
   for(let i=0;i<6;i++){const a=i/6*TAU;oval(b,new V(.245,Math.cos(a)*.52,Math.sin(a)*.52),.05,.085,.085,hue(gun,1.2),{segments:10,steps:6})}
   return b
}
const rollers:[number,number,number][]=[[1.50,.80,.44],[-1.50,.76,.42],[.96,.34,.24],[.32,.32,.24],[-.32,.32,.24],[-.96,.34,.24]]
function trackLine(){
   const p:[number,number][]=[];for(const [z,y,r] of rollers)for(let i=0;i<40;i++){const a=i/40*TAU;p.push([z+Math.cos(a)*(r+.06),y+Math.sin(a)*(r+.06)])}
   p.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
   const half=(l:[number,number][])=>{const h:[number,number][]=[];for(const q of l){while(h.length>1){const a=h[h.length-2],b=h[h.length-1];if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>0)break;h.pop()}h.push(q)}h.pop();return h}
   const h=[...half(p),...half(p.slice().reverse())],far=[0];h.forEach((a,i)=>{const b=h[(i+1)%h.length];far.push(far[i]+Math.hypot(a[0]-b[0],a[1]-b[1]))})
   const whole=far[h.length]
   return {whole,at:(s:number)=>{const q=((s%whole)+whole)%whole;let i=0;while(far[i+1]<q)i++;const a=h[i],b=h[(i+1)%h.length],f=(q-far[i])/(far[i+1]-far[i]||1);return [mix(a[0],b[0],f),mix(a[1],b[1],f),Math.atan2(b[1]-a[1],b[0]-a[0])] as const}}
}
// A fist like a boxing glove, with a cuff of steel and a nozzle behind it.
function fist(s:number){
   const b=new Draft(),o=(x:number,y:number,z:number)=>new V(x*s,y,z)
   oval(b,o(0,0,.02),.44,.41,.42,hue(yellow),{segments:26,steps:14,deform:(p)=>{p.x=Math.sign(p.x)*Math.abs(p.x/.44)**.85*.44}})
   for(let i=0;i<4;i++){const x=-.285+i*.19;oval(b,o(x,.10-.02*Math.abs(i-1.5),.38),.112,.150,.135,hue(yellow,1.03),{segments:14,steps:9});oval(b,o(x*.98,-.13,.36),.108,.125,.120,hue(yellow,.97),{segments:14,steps:8})}
   oval(b,o(-.36,-.12,.30),.120,.135,.24,hue(yellow,1.05),{segments:14,steps:9,rotation:new T.Quaternion().setFromAxisAngle(new V(0,1,0),.55*s)})
   loft(b,[[-.64,.16,.16],[-.62,.24,.24],[-.52,.26,.26],[-.48,.36,.36],[-.40,.40,.40],[-.30,.40,.40],[-.24,.34,.34]],steel,{segments:26,steps:2,rotation:lay});sweep(b,Array.from({length:21},(_,i)=>hoop(new V(Math.sin(i/20*TAU)*.405,Math.cos(i/20*TAU)*.405,-.35),.045)),hue(honey),{sides:8,divisions:32})
   for(let i=0;i<7;i++){const a=(i+.5)/7*TAU;oval(b,new V(Math.sin(a)*.27,Math.cos(a)*.27,-.56),.035,.035,.035,hue(steel,1.3),{segments:8,steps:5})}
   return b
}
// The same hand, open.
function palm(s:number){
   const b=new Draft(),o=(x:number,y:number,z:number)=>new V(x*s,y,z)
   oval(b,o(0,.06,0),.36,.36,.17,hue(yellow),{segments:24,steps:12})
   for(let i=0;i<4;i++){const a=(i-1.5)*.24,q=(r:number,z:number)=>o(Math.sin(a)*r+(i-1.5)*.05,.06+Math.cos(a)*r,z);sweep(b,[hoop(q(.22,0),.115),hoop(q(.46,.01),.110),hoop(q(.68-.03*Math.abs(i-1.5),.05),.095),hoop(q(.76-.03*Math.abs(i-1.5),.07),.045)],hue(yellow,1.03),{sides:12,divisions:9})}
   sweep(b,[hoop(o(-.22,-.02,.03),.12),hoop(o(-.44,.12,.07),.11),hoop(o(-.56,.32,.10),.09),hoop(o(-.59,.38,.11),.04)],hue(yellow,1.05),{sides:12,divisions:9})
   loft(b,[[-.52,.16,.16],[-.50,.22,.22],[-.40,.23,.23],[-.36,.30,.22],[-.26,.31,.20],[-.20,.27,.17]],steel,{segments:24,steps:2});return b
}
function lampHead(){
   const b=new Draft()
   loft(b,[[-.30,0,0],[-.28,.10,.10],[-.20,.20,.20],[-.04,.265,.265],[.06,.27,.27],[.10,.30,.30],[.15,.30,.30],[.17,.25,.25]],enamel,{segments:26,steps:2,rotation:lay});sweep(b,Array.from({length:21},(_,i)=>hoop(new V(Math.sin(i/20*TAU)*.285,Math.cos(i/20*TAU)*.285,.13),.040)),hue(honey),{sides:8,divisions:32})
   sweep(b,[hoop(new V(0,-.22,-.05),.06),hoop(new V(0,-.42,-.10),.06),hoop(new V(0,-.60,-.12),.08)],hue(steel),{sides:9,divisions:6});return b
}
// Two cones of light with dust in them. Only in the dark, and never a wall.
const ray=/*glsl*/`
   vec3 v=normalize(cameraPosition-P);float f=patchUV.y,dust=texture(randomField,P.xz*.10+vec2(t*.012,P.y*.13)).g,edge=pow(abs(dot(normalize(N),v)),1.6);
   base=vec3(0.);rim=0.;add=vec3(1.15,.80,.34)*beaming*edge*pow(1.-f,1.5)*(.35+.9*dust)*.30*smoothstep(.6,3.,distance(cameraPosition,P));
`
interface Strip{pos:T.BufferAttribute;nor:T.BufferAttribute;mesh:T.Mesh;open:number;speed:number}
const rows=14,cols=8
export class Bannamageddon{
   readonly root=new T.Group()
   private frame=new T.Group();private top=new T.Group();private head=new T.Group()
   private peel:Strip[]
   private mood={value:new T.Vector4(.8,0,0,0)};private look={value:new T.Vector2()};private face={value:new T.Vector4()}
   private treads:T.InstancedMesh;private wheels:T.InstancedMesh
   private track=trackLine()
   private arms:Tubes;private hoses:Tubes
   private lit={value:new Float32Array(cables)}
   private fists:{node:T.Group;shut:T.Mesh;open:T.Mesh;flame:T.Mesh}[]
   private lamps:T.Group[];private cones:T.Mesh;private glow={value:0};private bulb={value:.2}
   private stars:T.InstancedMesh
   private pose=new T.Object3D()
   private was=-1
   // How he leans, and what the wind of driving does to him.
   private lean=new V();private drag=new V();private from=new V();private speed=new V()
   private smoked=0
   constructor(u:Fields,readonly hall:BannoSeen,readonly clouds:Clouds,private readonly middle:{x:number;n:number}={x:0,n:0}){
      this.root.name='Bannamageddon'
      const cel=(paint:string,extra:Record<string,T.IUniform>={},head='')=>{const m=celPaint(u,paint,extra);if(head)m.fragmentShader=head+'\n'+m.fragmentShader;return m}
      const metal=cel(coat+'if(A.y>1.5){float q=max(abs(fract(patchUV.x*1.)-.5),0.);base*=.94+.10*g.g;}'),fleshy=cel(under),peel=cel(mask,{mood:this.mood,look:this.look},'uniform vec4 mood;uniform vec2 look;')
      const add=(b:Draft,m:T.Material,name:string,to:T.Object3D)=>{const o=b.mesh(m,name);to.add(o);return o}
      add(hull(),metal,'His machine',this.frame);add(trunk(0,6.75,44),fleshy,'His lower half',this.frame)
      this.top.position.copy(waist);this.head.position.copy(waist).negate();this.top.add(this.head);this.frame.add(this.top);this.root.add(this.frame)
      add(trunk(5.5,last,64),fleshy,'Banana',this.head)
      {
         // The screen lies in the flesh, with a frame of steel round it.
         const b=new Draft(),n=16,m=14,at=(x:number,y:number,lift:number)=>skin(8.05+y*1.02,x*.62,lift);for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const x=i/n*2-1,y=j/m*2-1,k=1-.07*(x*x*y*y);b.point(at(x*k,y*k,.012),hue(0xffffff),x,y,1,0,0)}b.join(0,n,m)
         add(b,cel(screen,{face_:this.face,look:this.look},'uniform vec4 face_;uniform vec2 look;'),'The face behind the face',this.head)
         const f=new Draft(),q=(v:number)=>Math.sign(v)*Math.abs(v)**.42;sweep(f,Array.from({length:49},(_,i)=>{const a=i/48*TAU;return hoop(at(q(Math.sin(a))*1.02,q(Math.cos(a))*1.03,.018),.050)}),hue(steel),{sides:9,divisions:96});add(f,metal,'Frame of the screen',this.head)
      }
      this.peel=strips.map((_,i)=>{
         const b=new Draft(),c=new T.Color();for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){const v=j/rows,x=k/cols*2-1;c.setHex(yellow).lerp(hue(ripe),.25*(1-v)+.12*Math.abs(x)).lerp(hue(green),smooth(.8,1.05,v)*.35);b.point(new V(),c,x,v,mix(.80,1,smooth(0,.12,v)),i,0,up)}
         b.join(0,cols,rows);const mesh=b.mesh(peel,'Strip of peel '+i),pos=mesh.geometry.getAttribute('position') as T.BufferAttribute,nor=mesh.geometry.getAttribute('normal') as T.BufferAttribute
         pos.setUsage(T.DynamicDrawUsage);nor.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;this.head.add(mesh)
         return {pos,nor,mesh,open:-1,speed:0}
      })
      const many=(b:Draft,m:T.Material,n:number,name:string)=>{const o=new T.InstancedMesh(b.geometry(),m,n);o.name=name;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);this.frame.add(o);return o}
      const dull=cel(coat+'rim=.16;spice=.05;');this.treads=many(tread(),dull,Math.floor(this.track.whole/.235)*2,'Treads');this.wheels=many(wheel(),metal,rollers.length*2,'Wheels')
      // Hoses with rings in them, for arms and for everything that holds him.
      const ribbed='vec3 g=brush(patchUV*vec2(.7,3.));base*=(.88+.2*g.r)*(.80+.26*smoothstep(.25,.75,abs(fract(patchUV.y*ringed)-.5)*2.));rim=.2;wrap=.1;'
      this.arms=new Tubes(cel(ribbed.replace('ringed','15.')),[[steel,steel],[steel,steel]],{along:14,round:11,name:'His arms'})
      this.hoses=new Tubes(cel(shier+ribbed.replace('ringed','(A.y>3.5&&A.y<4.5?70.:52.)')+/*glsl*/`float on_=0.;for(int i=0;i<${cables};i++)if(abs(float(i)-A.y)<.5)on_=lit[i];float run_=fract(patchUV.y*3.-t*1.1);add=vec3(1.25,.72,.16)*on_*(.16+.9*smoothstep(.5,1.,run_)*smoothstep(1.,.94,run_)+.75*smoothstep(.90,1.,patchUV.y)*(.7+.3*sin(t*9.)));`,{lit:this.lit},`uniform float lit[${cables}];`),
         [[0x9c3b30,0xb5452f],[0x5a4168,0x6b4a72],[0x8f2c3c,0xa8324a],[0x4f6a35,0x62803f],[0x6a4a2c,0x8a6a38]],{along:26,round:9,name:'Cables'})
      this.root.add(this.hoses.mesh);this.frame.add(this.arms.mesh)
      const fire=celPaint(u,/*glsl*/`float f=patchUV.y,a=texture(randomField,vec2(patchUV.x*2.,f*.6-t*1.9)).g;base=vec3(0.);rim=0.;diffuseOnly=1.;add=mix(vec3(2.6,1.7,.55),vec3(1.7,.42,.07),smoothstep(0.,.7,f))*smoothstep(1.,.1,f+.7*(a-.4));`);fire.transparent=true;fire.depthWrite=false;fire.blending=T.AdditiveBlending
      const jet=new Draft();loft(jet,[[0,.15,.15],[.18,.21,.21],[.5,.17,.17],[.9,.09,.09],[1.25,0,0]],0xffffff,{segments:16,steps:3,rotation:new T.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2),origin:new V(0,0,-.60)})
      this.fists=[1,-1].map(s=>{const node=new T.Group(),shut=fist(s).mesh(metal,'Fist'),open=palm(s).mesh(metal,'Hand'),flame=jet.mesh(fire,'Flame');flame.userData.noShade=true;open.visible=false;node.add(shut,open,flame);this.root.add(node);return {node,shut,open,flame}})
      // Two lamps that look for whoever does not work.
      const housing=lampHead(),disc=new Draft();oval(disc,new V(0,0,.11),.245,.245,.075,hue(0xffe2a0),{segments:20,steps:8});const shine=cel('base=C*.35;add=C*bulb;rim=0.;',{bulb:this.bulb},'uniform float bulb;')
      this.lamps=[-1,1].map(s=>{const g=new T.Group();g.add(housing.mesh(metal,'Lamp'),disc.mesh(shine,'Light'));g.position.set(s*1.30,2.20,1.02);this.frame.add(g);return g})
      const c=new Draft();for(const w of [1,.55]){const first=c.count,n=30,m=8;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const v=j/m,g=i/n*TAU,l=beam.far*1.05*v+.05,r=.24+Math.tan(beam.half*.86)*l*w;c.point(new V(Math.sin(g)*r,Math.cos(g)*r*.62-l*.10,l),hue(0xffffff),i/n,v)}c.join(first,n,m)}
      const haze=cel(ray,{beaming:this.glow},'uniform float beaming;');haze.transparent=true;haze.depthWrite=false;haze.blending=T.AdditiveBlending
      this.cones=c.mesh(haze,'Beams');this.cones.userData.noShade=true;this.cones.renderOrder=18;this.cones.position.set(0,2.2,1.1);this.frame.add(this.cones)
      const star=new Draft(),dice=rng(5);{const k=star.count,m=star.point(new V(0,0,.05),hue(0xfff2c4)),bk=star.point(new V(0,0,-.05),hue(0xffd36a));for(let i=0;i<10;i++){const a=i/10*TAU,r=i%2?.085:.18;star.point(new V(Math.sin(a)*r,Math.cos(a)*r,0),hue(i%2?0xffd36a:0xffe9a8))}for(let i=0;i<10;i++){star.triangle(m,k+2+(i+1)%10,k+2+i);star.triangle(bk,k+2+i,k+2+(i+1)%10)}}void dice
      this.stars=new T.InstancedMesh(star.geometry(),celPaint(u,'add=C*.55;wrap=.5;rim=.1;'),9);this.stars.frustumCulled=false;this.stars.userData.noShade=true;this.root.add(this.stars)
      this.root.traverse(o=>{o.userData.noClip=true})
   }
   // How a strip lies: along the banana, or folded back and hanging over.
   private lay(i:number,open:number,t:number){
      const lift=(v:number)=>.02+(proud[i]-.02)*Math.min(1,v*7,(1-v)*7+.15),s=this.peel[i],{a,half}=strips[i],{pos,nor}=s,e=smooth(0,1,open),long:number[]=[],tilt:number[]=[],d=new V(Math.sin(a),0,Math.cos(a)),side=new V(Math.cos(a),0,-Math.sin(a)),p=new V(),q=new V(),c=new V(),grid:V[]=[]
      const mid=Array.from({length:rows+1},(_,j)=>skin(mix(root,brow,j/rows),a,lift(j/rows))),friend=this.hall.king.mended
      for(let j=0;j<rows;j++){p.subVectors(mid[j+1],mid[j]);long.push(p.length());tilt.push(Math.atan2(p.dot(d),p.y))}
      c.copy(mid[0])
      for(let j=0;j<=rows;j++){
         const v=j/rows,k=Math.min(j,rows-1),sway=(.10*Math.sin(t*2.3+i*1.9+v*2)+clamp(-d.dot(this.drag)*1.4,-.6,.6))*v
         const hang=friend?mix(.45,1.95,smooth(0,.62,v))-.55*smooth(.6,1,v):mix(.42,2.05,smooth(0,.42,v))+.55*smooth(.5,1,v),th=mix(tilt[k],hang+sway,e)
         const s0=mix(root,brow,v),r=bone(s0).r*ridge(a,s0)+lift(v),w=half*taper(v)
         for(let x=0;x<=cols;x++){
            const f=(x/cols*2-1)*w
            // Shut, it is a piece of the skin itself.
            skin(s0,a+f,lift(v),p)
            q.copy(c).addScaledVector(side,Math.sin(f)*r*mix(1,.92,e));const dip=(Math.cos(f)-1)*r*mix(1,.42,e);q.addScaledVector(d,Math.cos(th)*dip);q.y-=Math.sin(th)*dip
            grid.push(p.clone().lerp(q,Math.min(1,e*1.6)))
         }
         if(j<rows){c.addScaledVector(d,Math.sin(th)*long[j]);c.y+=Math.cos(th)*long[j]}
      }
      const w=cols+1,n=new V(),g=(j:number,x:number)=>grid[clamp(j,0,rows)*w+clamp(x,0,cols)]
      for(let j=0;j<=rows;j++)for(let x=0;x<=cols;x++){const k=j*w+x;p.subVectors(g(j,x+1),g(j,x-1));q.subVectors(g(j+1,x),g(j-1,x));n.crossVectors(p,q);if(n.lengthSq()<1e-9)n.copy(d);n.normalize();const o=grid[k];pos.setXYZ(k,o.x,o.y,o.z);nor.setXYZ(k,n.x,n.y,n.z)}
      pos.needsUpdate=nor.needsUpdate=true
   }
   private world(v:V,out=new V()){return this.frame.localToWorld(out.copy(v))}
   render(t:number,now:number){
      const {hall,pose,frame,top,lean,mood,face}=this,j=hall.king,dt=clamp(t-this.was,0,.05),jump=t<this.was||t-this.was>.4;this.was=t
      const {act,phase,f,age}=j,fight=phase==='fight',hp=j.hp,mended=j.mended,r=hall.r,h=r.hero.p,scene=hall.trail.scene
      // ------------------------------------------------------------ his mood
      let pitch=0,roll=.02*Math.sin(t*1.7),mad=.85,open=0,dizzy=0,tip=0,bob=.012*Math.sin(t*31)*Number(!mended),tilt=0
      const hit=now-j.impact,since=j.hp<cables?now-j.cutAt[clamp(cables-1-j.hp,0,cables-1)]:9
      if(fight){
         if(act==='turn'){const w=smooth(0,.6,f);pitch=-.14*w;tip=-.035*w;roll=.030*Math.sin(t*38)*w;open=.6*w}
         else if(act==='charge'){pitch=.26;tip=.03;open=.9;roll=.02*Math.sin(t*44)}
         else if(act==='dazed'){const a=Math.exp(-age*2.4);dizzy=1;pitch=j.why==='wall'?mix(.30,-.34,a)+.07*Math.sin(t*2.6):mix(-.16,-.46,a)+.05*Math.sin(t*2.6);roll=.13*Math.sin(t*2.1);tip=-.05*a*Math.sin(age*24);mad=-.4;open=.35+.2*Math.sin(t*3)}
         else if(act==='cut'){const a=Math.exp(-age*1.7);pitch=.30*a*Math.cos(age*9);roll=.22*a*Math.sin(age*13);mad=mix(-.9,.4,smooth(.5,2.2,age));open=.8*a+.1;dizzy=Number(age<.4)}
         else if(act==='fists'){const a=Math.max(...j.fists.map(o=>o.state==='out'?Math.exp(-o.age*3):0)),wind=smooth(.25,.95,age)*smooth(1.05,.98,age)+smooth(1.4,2.1,age)*smooth(2.2,2.13,age);pitch=-.16*wind+.18*a;roll=.05*Math.sin(t*20)*wind;open=a}
         else if(act==='pack'){pitch=-.20+.03*Math.sin(t*9);roll=.06*Math.sin(t*4.5);open=.5}
         else if(act==='search'){pitch=.10;roll=-.10*j.gaze;mad=.45;top.rotation.y=j.gaze*.55}
         else if(act==='notice'){pitch=-.18*smooth(0,.2,f);open=1;mad=1}
         else if(act==='rise'||act==='hang'){tilt=.10*Math.sin(t*1.1);tip=.07*Math.cos(t*.9);pitch=.10*Math.sin(t*1.3);roll=.10*Math.cos(t*1.1);mad=mix(.6,-.5,.5+.5*Math.sin(t*.4));open=.3}
         else{pitch=.03*Math.sin(t*2.2);open=.05}
      }else if(phase==='fall'){const a=smooth(.55,.9,age);tilt=.14*Math.sin(age*7)*(1-smooth(1.9,2.4,age));pitch=-.30*a+.30*smooth(1.9,2.3,age);mad=-1;open=a;dizzy=Number(age>1.95&&age<4)}
      else if(phase==='settle'){pitch=.12*(1-f);mad=-.6;roll=.10*Math.sin(t*3)*(1-f);dizzy=Number(f<.25)}
      else if(mended){roll=.055*Math.sin(t*1.9);pitch=.035*Math.sin(t*3.8);mad=-.8}
      else if(scene?.id==='arrive'){const wake=smooth(6.7,7.1,scene.age);mad=mix(.2,.95,wake);pitch=mix(.12,-.05,wake)+.10*Math.exp(-((scene.age-7.3)**2)*8);mood.value.z=1-wake;open=.5*Math.exp(-((scene.age-7.4)**2)*5)}
      else{pitch=.05;mad=.6}
      const talking=j.story&&j.saying<2.4?.5+.5*Math.sin(j.saying*19)*Math.sin(j.saying*7.1):0
      if(j.story)open=Math.max(open,talking*.8)
      const s=1-Math.exp(-dt*(jump?999:11))
      lean.x+=(pitch-lean.x)*s;lean.y+=(roll-lean.y)*s;lean.z+=(tip-lean.z)*s
      top.rotation.x=lean.x;top.rotation.z=lean.y;top.rotation.y=act==='search'&&fight?top.rotation.y:damp(top.rotation.y,0,8,dt)
      mood.value.x=damp(mood.value.x,mad,10,dt);mood.value.y=dizzy;mood.value.w=damp(mood.value.w,open,18,dt)
      if(scene?.id!=='arrive'){const b=(t*.31)%1;mood.value.z=b<.03?Math.sin(b/.03*Math.PI):0}else if(scene.age<6.7)mood.value.z=1
      const a=wrap(Math.atan2(h.x-j.p.x,h.z-j.p.z)-j.yaw),far=Math.max(1,Math.hypot(h.x-j.p.x,h.z-j.p.z))
      this.look.value.set(damp(this.look.value.x,clamp(a,-1,1),8,dt),damp(this.look.value.y,clamp((h.y+.8-j.p.y-3)/far*1.4,-1,1),8,dt))
      const joy=phase==='friend'?1:phase==='after'?.6:0,wake=mended?smooth(2.2,3.2,phase==='fall'?age:9):0;face.value.set(wake,joy>.5&&!(j.story&&talking>.2)?1:0,mended?talking:0,mood.value.z)
      // ---------------------------------------------------------- where he is
      const vx=dt>0?(j.p.x-this.from.x)/dt:0,vz=dt>0?(j.p.z-this.from.z)/dt:0,co=Math.cos(j.yaw),si=Math.sin(j.yaw),sq=hit>=0&&hit<.4?.10*Math.sin(hit/.4*Math.PI):0,land=now-j.landed,flat=land>=0&&land<.7?.14*Math.exp(-land*6)*Math.cos(land*16):0
      if(jump)this.drag.setScalar(0);else{const lx=clamp((vx*co-vz*si)*.05,-.7,.7),lz=clamp((vx*si+vz*co)*.05,-.7,.7);this.speed.set(lx,0,lz);this.drag.x=damp(this.drag.x,lx,5,dt);this.drag.z=damp(this.drag.z,lz,5,dt)}
      this.from.copy(j.p)
      frame.position.copy(j.p);frame.position.y+=bob*Number(!j.aloft)
      frame.rotation.set(lean.z+(j.aloft?.5*tip:0),j.yaw,j.aloft?tilt:0,'YXZ');frame.scale.set(1+flat*.6,1-flat-sq*.4,1+flat*.6-sq)
      frame.updateMatrixWorld(true)
      // -------------------------------------------------------------- tracks
      const per=this.treads.count/2,step=this.track.whole/per
      for(const k of [0,1]){
         const x=(k?1:-1)*1.28,run=j.run[k]
         for(let i=0;i<per;i++){const [z,y,g]=this.track.at(i*step-run);pose.position.set(x,y,z);pose.rotation.set(Math.PI/2-g,0,0);pose.scale.setScalar(1);pose.updateMatrix();this.treads.setMatrixAt(k*per+i,pose.matrix)}
         rollers.forEach(([z,y,q],i)=>{pose.position.set(x,y,z);pose.rotation.set(run/q,0,0);pose.scale.set((k?1:-1)*1.12,q,q);pose.rotation.set((k?1:1)*run/q,k?0:0,0);pose.updateMatrix();this.wheels.setMatrixAt(k*rollers.length+i,pose.matrix)})
      }
      this.treads.instanceMatrix.needsUpdate=this.wheels.instanceMatrix.needsUpdate=true
      // ---------------------------------------------------------------- peel
      // One strip for every cable: first the back, then the sides, then the face.
      const off=[4,3,1,2,0]
      strips.forEach((_,i)=>{
         const e=this.peel[i],gone=off.indexOf(i)<cables-hp,late=i===0&&phase==='fall'?Number(age>2.1):1,goal=gone?late:i&&fight&&act==='dazed'?.07:0
         if(jump||e.open<0){e.open=goal;e.speed=0}else{e.speed+=((goal-e.open)*46-e.speed*6.4)*dt;e.open=clamp(e.open+e.speed*dt,0,1.12);if(!e.open&&e.speed<0)e.speed=0}
         this.lay(i,e.open,t)
      })
      // ------------------------------------------------------- arms and fists
      const reach=new V(),base=new V(),mid=new V()
      j.fists.forEach((o,i)=>{
         const n=this.fists[i],s=o.side,free=o.state!=='on'
         let calm=mended&&phase!=='fall'
         base.set(s*1.12,2.46,-.10)
         if(free)n.node.position.copy(o.p)
         else{
            // At rest they hang a little, and they work when he works.
            const w=smooth(.25,.95,age)
            reach.set(s*1.72,2.26+.05*Math.sin(t*2.3+i),.62)
            if(fight&&act==='turn')reach.set(s*1.66,2.30+.06*Math.sin(t*36+i),.10-.5*w)
            else if(fight&&act==='charge')reach.set(s*1.46,2.36,1.12)
            else if(fight&&act==='dazed')reach.set(s*1.86,1.72+.05*Math.sin(t*3+i*2),.35)
            else if(fight&&act==='fists')reach.set(s*1.74,2.62,-.55*smooth(.2,.8,age)+.3)
            else if(fight&&act==='pack')reach.set(s*1.52,3.55+.16*Math.sin(t*9+i*3),.45)
            else if(phase==='fall')reach.set(s*1.9,3.3+.25*Math.sin(t*22+i*2),.0)
            else if(calm&&phase==='friend'&&i===0)reach.set(s*1.75,3.55,.35)
            else if(calm)reach.set(s*1.70,2.05+.05*Math.sin(t*2+i),.75)
            this.world(reach,mid);if(jump||dt===0)n.node.position.copy(mid);else n.node.position.lerp(mid,1-Math.exp(-dt*(act==='turn'?30:16)))
         }
         n.open.visible=calm;n.shut.visible=!calm;n.flame.visible=o.state==='out'||o.state==='back'||o.state==='orbit'
         if(free){n.node.rotation.set(0,Math.atan2(o.v.x,o.v.z),0,'YXZ');if(o.state==='home'||o.state==='back'){const q=o.state==='back'?j.p:base;n.node.rotation.y=o.state==='back'?Math.atan2(q.x-o.p.x,q.z-o.p.z):Math.atan2(o.p.x-j.p.x,o.p.z-j.p.z)}n.node.rotation.z=o.spin*(o.state==='orbit'?.25:1);n.node.scale.setScalar(1.30);n.flame.scale.set(1,1,.8+.3*Math.sin(t*47+i))}
         else if(calm){n.node.rotation.set(-.12,j.yaw+s*.1,s*(i===0&&phase==='friend'?-.12+.42*Math.sin(t*6.4):-1.9),'YXZ');n.node.scale.setScalar(1)}
         else{n.node.rotation.set(fight&&act==='pack'?-1.1:fight&&act==='dazed'?.6:.05,j.yaw+s*.06,0,'YXZ');n.node.scale.setScalar(1.18)}
         // From the joint to the cuff, or to nothing, when the fist is away.
         const end=free?mid.set(s*1.55,2.52,.30):frame.worldToLocal(mid.copy(n.node.position)).add(new V(0,calm?-.38:0,calm?0:-.44))
         const bow=new V(s*.42,.02,-.05).add(base).lerp(end,.30),two=end.clone().add(new V(s*.10,calm?-.35:.0,calm?-.1:-.42));this.arms.set(i,base,bow,two,end,.125,.115)
      })
      this.arms.done()
      // -------------------------------------------------------------- cables
      const sock=new V(),plug=new V(),p1=new V(),p2=new V(),back=new V(-si,0,-co)
      for(let i=0;i<cables;i++){
         const cut=i<cables-hp,age_=now-j.cutAt[i],big=i===cables-1,thick=big?.155:.095
         j.socket(i,sock)
         if(!cut){
            const [x,y]=ports[i];this.world(new V(x,y,-1.86),plug);const d=Math.hypot(plug.x-sock.x,plug.z-sock.z)
            if(big){p1.copy(sock).setY(sock.y-8);p2.copy(plug).addScaledVector(back,j.aloft?1.2:2.2);p2.y=plug.y+(j.aloft?5.5:4.2)}
            else{p1.copy(sock).lerp(plug,.16).setY(sock.y-1.2-.07*d);p2.copy(plug).addScaledVector(back,1.8+.05*d).setY(plug.y+1.1+.04*d)}
            // It trembles while he works.
            const q=.05*Math.sin(t*17+i*2)*Number(fight&&!j.dizzy);p1.x+=q;p2.z+=q
            this.hoses.set(i,sock,p1,p2,plug,thick,thick);this.lit.value[i]=damp(this.lit.value[i],Number(i===j.line&&j.open&&since>.3),7,dt)
         }else{
            // What is left swings to and fro under its socket, and gives sparks.
            const w=age_<20?Math.exp(-age_*.55)*Math.sin(age_*2.5+.9):0,out=Math.atan2(sock.x-this.middle.x,sock.z+this.middle.n),l=big?9:5.6,k=big?1:-1,fall=smooth(0,.5,age_)
            const q=(v:number,o:V)=>o.set(sock.x+Math.sin(out)*k*w*v*v*2.4+Math.cos(out)*w*.5*v,sock.y-l*v*mix(.6,1,fall),sock.z+Math.cos(out)*k*w*v*v*2.4-Math.sin(out)*w*.5*v)
            this.hoses.set(i,sock,q(.34,p1),q(.68,p2),q(1,plug),thick,thick*.94);this.lit.value[i]=age_<2.4&&Math.random()<.4?.8*Math.exp(-age_):0
            if(age_>=0&&age_<1.6&&dt>0&&Math.random()<dt*26)this.clouds.puff(t,plug.x,plug.y,plug.z,.10,(Math.random()-.5)*2,-1.2,(Math.random()-.5)*2,-.6,.5,.9,0xffd58a)
         }
      }
      this.hoses.done()
      // --------------------------------------------------------------- lamps
      const dark=hall.dusk;this.glow.value=damp(this.glow.value,j.dark&&act!=='dazed'?dark*(act==='notice'?1.5:1):0,9,dt);this.bulb.value=mix(mended?.35:.55,3.2,clamp(dark))*(act==='dazed'?.35+.5*Number(Math.sin(t*31)>0):1)
      for(const l of this.lamps)l.rotation.set(.10+.05*Math.sin(t*2),act==='search'?j.gaze:0,0,'YXZ')
      this.cones.visible=this.glow.value>.01;this.cones.rotation.set(0,act==='search'?j.gaze:0,0)
      // --------------------------------------------------- smoke, dust, stars
      const hard=fight&&(act==='turn'||act==='charge')?1:fight?.45:mended?.12:.25
      this.smoked+=dt*(2+11*hard)
      while(this.smoked>1){this.smoked--;const s=Math.random()<.5?-1:1,big=Math.random()<.6;this.world(big?mid.set(s*1.06,3.18,-1.78):mid.set(s*1.26,2.76,-1.30),plug);this.clouds.puff(t,plug.x,plug.y,plug.z,.18+.16*hard,(Math.random()-.5)*.5-si*.7,1.3+hard,(Math.random()-.5)*.5-co*.7,.35,1.5+.7*Math.random(),.30+.28*hard,mended?0xfff4df:0xb9a894)}
      if(fight&&act==='charge'&&dt>0&&Math.random()<dt*34){const s=Math.random()<.5?-1:1;this.world(mid.set(s*1.3,.15,-1.7),plug);this.clouds.puff(t,plug.x,plug.y,plug.z,.34,-si*2,.8,-co*2,.2,.9,.42,0xcdb48c)}
      if(hit>=0&&hit<.06&&dt>0){this.world(mid.set(0,.9,2.2),plug);this.clouds.burst(t,plug,16,.62,4.6,2.2,1.3,.55,0xd6bd96)}
      const daze=dizzy>0&&this.root.visible;this.stars.visible=daze
      if(daze){this.world(mid.set(0,4.5,.6).applyAxisAngle(new V(1,0,0),lean.x*.35),plug);for(let i=0;i<9;i++){const g=t*2.9+i*TAU/9;pose.position.set(plug.x+Math.sin(g)*1.35,plug.y+.12*Math.sin(t*5+i*2),plug.z+Math.cos(g)*1.35);pose.rotation.set(0,t*2.4+i,.4*Math.sin(t*3+i));pose.scale.setScalar(i%3?1.25:1.7);pose.updateMatrix();this.stars.setMatrixAt(i,pose.matrix)}this.stars.instanceMatrix.needsUpdate=true}
   }
}
