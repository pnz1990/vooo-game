import * as T from 'three'
import {V,TAU,mix,noise,rng,smooth,up} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {tuft} from '../../src/art/meadow'
import {pieces} from '../../src/art/pieces'
import {ring,sweep} from '../../src/art/sweep'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {STILL,type Shades} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {granite,turf} from '../render/ground'
import {sheer,shy} from '../../src/render/shy'
import {blossom,leaf} from './awakening'
import {free,barrow,bellArm,boarded,eye,gangway,halfAt,inKnot,knot,nest,nestGap,nestGate,poles,railAt,rails,ramps,south,stair,stairLength,standOf,stands,stepAt,walk,type Stand} from './canopy'
import {boughs,type Bough} from './crown'
import {glowing,lantern} from './crafts'
import {hide} from './elder'
import {arch,barrowSkin,barrowSpot,burlR,crown,hole,mound,mouths,porch,roomR,type Mouth} from './knotwork'

// What people have built up there, a dance at a time: a gangway and boards,
// four platforms with lanterns, a stair under red gates. And what was there
// before them: the knot with the eye, the cranes' nest, the green barrow.
type Dice=ReturnType<typeof rng>
const oak=0x9d7450,pale=0xb99266,grey=0x9c8468,dark=0x6a4a38,rope=0xc9a878,red=0xb9483a,ink=0x40302e
const tones=[oak,pale,grey],white=new T.Color(1,1,1)
interface Kit{wood:Carpenter;posts:Carpenter;lacquer:Carpenter;metal:Draft;paper:Draft;cords:Draft;leaf:Draft;bloom:Draft;r:Dice}

// A board across a bough, so far along it and so wide.
const board=(k:Kit,b:Bough,s:number,half:number,h:number,i:number,w=.14)=>{
   const o=b.at_(s),y=b.top(o,0)+h,p=(q:number)=>new V(o.x+o.way[1]*q,y,-(o.n-o.way[0]*q))
   k.wood.beam(p(-half-.10*k.r()),p(half+.10*k.r()).add(new V(0,k.r(-.012,.012),0)),.045,w,tones[i%3],0,1)
}
function planking(k:Kit){
   const {wood,r}=k
   // The gangway hangs from the deck on two ropes.
   const {x,n,y,to,half,sag}=gangway,l=Math.hypot(to.x-x,to.n-n),ux=(to.x-x)/l,un=(to.n-n)/l,count=Math.round(l/.36)
   const at=(f:number,s:number,h:number)=>new V(mix(x,to.x,f)+un*s,mix(y,to.y,f)-sag*Math.sin(f*Math.PI)+h,-(mix(n,to.n,f)-ux*s))
   for(let i=0;i<count;i++){const f=(i+.5)/count;wood.beam(at(f,-half-.10*r(),-.05),at(f,half+.10*r(),-.05),.045,.165,tones[i%3],0,1)}
   for(const s of [-half,half]){
      piping(k.cords,Array.from({length:15},(_,i)=>at(i/14,s,-.10)),.036,rope,6,1)
      piping(k.cords,Array.from({length:15},(_,i)=>at(i/14,s*1.04,.86-.16*Math.sin(i/14*Math.PI))),.030,rope,6,1)
      for(let i=1;i<7;i++)piping(k.cords,[at(i/7,s,-.08),at(i/7,s*1.04,.86-.16*Math.sin(i/7*Math.PI))],.013,rope,4,1)
      for(const f of [0,1]){const q=at(f,s*1.05,-.55);wood.beam(q,q.clone().add(new V(0,1.6,0)),.07,.07,oak,.3,.9);wood.lash(q.clone().add(new V(0,1.36,0)),.072,.014,3)}
   }
   // Rungs where the bark is broad, boards where it is not, and a ramp of
   // boards up to every platform.
   const reach=(b:Bough,from:number,to:number)=>{for(let s=from,i=0;s<to;s+=.92,i++)if(!boarded.some(o=>o.bough===b&&s>o.from-.3&&s<o.to+.3))board(k,b,s+r(-.08,.08),Math.min(1.05,halfAt(b,s)*.74),.012,i,.085)}
   const [perch,window,dock]=ramps,end=(q:typeof perch)=>q.bough.near(q.stand.x,q.stand.n).s-q.stand.r-q.long
   reach(south,south.near(to.x,to.n).s+.6,end(perch));reach(window.bough,window.bough.near(19,-18.4).s,end(window));reach(dock.bough,dock.bough.near(21.4,-6.6).s,end(dock))
   for(const o of boarded){
      let i=0
      for(let s=o.from+.12;s<o.to;s+=.30)board(k,o.bough,s,o.half-.04,.005,i++)
      for(const side of [-1,1])for(let s=o.from;s<o.to-.2;s+=1.2){
         const p=[s,Math.min(o.to,s+1.2)].map(q=>{const c=o.bough.at_(q);return new V(c.x+c.way[1]*side*(o.half-.3),o.bough.top(c,0)-.09,-(c.n-c.way[0]*side*(o.half-.3)))})
         wood.beam(p[0],p[1],.06,.075,dark,0,1)
      }
   }
   for(const q of ramps){
      const s0=q.bough.near(q.stand.x,q.stand.n).s-q.stand.r
      let i=0
      for(let far=.12;far<q.long;far+=.30){const o=q.bough.at_(s0-far);board(k,q.bough,s0-far,q.half-.04,q.stand.y-q.slope*far-q.bough.top(o,0)-.045,i++)}
   }
}
// A round floor of boards on a bough, with struts under it and a rail where
// it looks out over nothing.
function platform(k:Kit,o:Stand,b:Bough){
   const {wood,r}=k,step=.38,m=Math.round(o.r*2/step),c=b.near(o.x,o.n),[wx,wn]=c.way,p=(a:number,s:number,h:number)=>new V(o.x+wx*a+wn*s,o.y+h,-(o.n+wn*a-wx*s))
   for(let i=0;i<m;i++){const a=-o.r+(i+.5)*o.r*2/m,q=Math.sqrt(Math.max(.02,o.r*o.r-a*a))-.02;wood.beam(p(a,-q,-.05),p(a,q,-.05-.012*r()),.05,o.r/m*.965,tones[(i+Math.floor(o.x+90))%3],0,1)}
   for(let i=0;i<20;i++){const a=i*TAU/20,e=(i+1.06)*TAU/20,w=o.r-.05;wood.beam(p(Math.cos(a)*w,Math.sin(a)*w,-.155),p(Math.cos(e)*w,Math.sin(e)*w,-.155),.075,.06,dark,0,1)}
   for(const s of [-.62,.62])wood.beam(p(-o.r*.76,s*o.r,-.24),p(o.r*.76,s*o.r,-.24),.09,.09,dark,0,1)
   for(let i=0;i<6;i++){
      const a=(i+.5)*TAU/6,rim=p(Math.cos(a)*o.r*.84,Math.sin(a)*o.r*.84,-.24),q=b.near(rim.x,-rim.z)
      if(q.d<q.r*.8)continue
      const foot=new V(mix(q.x,rim.x,q.r*.5/q.d),q.axis-q.r*.62,-mix(q.n,-rim.z,q.r*.5/q.d))
      wood.beam(foot,rim,.075,.075,dark,.2,.9)
   }
   for(const q of rails)if(q.stand===o.id){
      const n=Math.max(2,Math.round((q.to-q.from)/36)),spots=Array.from({length:n+1},(_,i)=>mix(q.from,q.to,i/n))
      for(const [i,d] of spots.entries()){
         wood.beam(railAt(o,d,-.3),railAt(o,d,1.0),.062,.062,i%2?pale:oak,r(0,.8),.9);wood.lash(railAt(o,d,.80),.064,.013,3)
         if(!i)continue
         const e=spots[i-1]
         for(const h of [.44,.86])piping(k.cords,[railAt(o,e,h),railAt(o,(d+e)/2,h-.09),railAt(o,d,h)],.022,rope,6,5)
         // A strip of paper here and there, folded for luck.
         const at=railAt(o,(d+e)/2,.77),a=(d+e)/2*Math.PI/180,way=new V(-Math.sin(a),0,-Math.cos(a)),out=new V(Math.cos(a),0,-Math.sin(a)),k0=k.leaf.count
         ;[[0,0],[.03,-.13],[-.03,-.15],[.035,-.29],[-.02,-.31],[.045,-.46]].forEach(([x,y],j)=>{for(const s of [-1,1])k.leaf.point(at.clone().addScaledVector(way,s*.075*(1-.08*j)+x).add(new V(0,y,0)),new T.Color(i%2?0xf3e4c8:0xe58d84).multiplyScalar(j%2?.88:1.05),s,j/5,1,.25*(j/5)**1.4,i*.13,out)})
         for(let j=0;j<5;j++)k.leaf.quad(k0+2*j,k0+2*j+1,k0+2*j+3,k0+2*j+2)
      }
   }
}
function lights(k:Kit){
   for(const [i,o] of poles.entries()){
      k.posts.beam(o.foot.clone().add(new V(0,-.35,0)),o.top,.062,.062,oak,.3,.82)
      k.posts.beam(o.top.clone().add(new V(0,-.06,0)).lerp(o.arm,-.16),o.arm,.036,.036,oak,0,.8)
      k.posts.lash(o.top.clone().add(new V(0,-.13,0)),.055,.012,3)
      lantern(k.metal,k.paper,o.lamp,o.size,.08,i)
   }
}
// Twigs in flower along the flanks of the boughs, tufts of grass and moss
// where rain has gathered. They keep to the sides and stay low.
function verge(k:Kit){
   const {r}=k,o_=new V()
   for(const [i,b] of boughs.entries()){
      const {from,to}=walk[i]
      for(let s=from+.6;s<to-.3;s+=.62){
         const c=b.at_(s),w=halfAt(b,s)
         if(Math.hypot(c.x-knot.x,c.n-knot.n)<knot.r+.4)continue
         for(const side of [-1,1]){
            const f=noise(s*.31+i*7,side*3+5)
            if(r()<.52){
               const d=w+r(.02,Math.max(.06,c.r*.95-w)),p=new V(c.x+c.way[1]*side*d,b.top(c,Math.min(d,c.r*.97))-.05,-(c.n-c.way[0]*side*d))
               if(free(p.x,-p.z,p.y+.3)<.2)tuft(k.leaf,p,r,r(.14,.34)*(f>.5?1.15:.8),r()<.5?5:7,r(.1,.5),false)
            }
            if(f<.46||r()<.45)continue
            // From the flank, out and up.
            const root=new V(c.x+c.way[1]*side*c.r*.86,c.axis+c.r*.42*c.lean,-(c.n-c.way[0]*side*c.r*.86)),out=new V(c.way[1]*side,r(.35,.95),c.way[0]*side).normalize().addScaledVector(new V(c.way[0],0,-c.way[1]),r(-.7,.7)).normalize(),long=r(.7,1.7)
            if(root.y>b.top(c,0)+.4)continue
            const bend=root.clone().addScaledVector(out,long*.55).add(new V(0,-.08*long,0)),tip=root.clone().addScaledVector(out,long).add(new V(0,.10*long,0))
            if(free(tip.x,-tip.z,tip.y)>.3)continue
            sweep(k.cords,[ring(root,.045+.02*long),ring(bend,.026),ring(tip,.009)],new T.Color(0x6a4c40),{sides:5,divisions:5})
            for(let j=0,m=Math.round(4+long*6);j<m;j++){
               const q=r(.3,1.05);o_.set(r(-1,1),r(-.5,1),r(-1,1)).normalize().addScaledVector(out,.5).normalize()
               blossom(k.bloom,(q<.55?root.clone().lerp(bend,q/.55):bend.clone().lerp(tip,(q-.55)/.45)).addScaledVector(o_,.085),o_.clone(),r(.07,.115),r,0)
            }
            for(let j=0;j<2;j++)leaf(k.bloom,bend.clone().lerp(tip,r()),out,new V(r(-1,1),r(-.3,.7),r(-1,1)).normalize(),.16,r,0)
         }
      }
   }
   // A pad of moss that has grown out from the north-eastern bough.
   const o=standOf.get('hollyhock')!
   for(let i=0;i<60;i++){const a=r(0,TAU),q=o.r*Math.sqrt(r(.62,1.06)),p=new V(o.x+Math.cos(a)*q,0,-(o.n+Math.sin(a)*q));p.y=o.leans!.top(o.leans!.near(p.x,-p.z),0)-.36;tuft(k.leaf,p,r,r(.16,.36),6,r(.2,.6),false)}
}
// ------------------------------------------------------------------ the knot
const groove=(f:number)=>{const q=2*(f-Math.floor(f))-1;return Math.sqrt(Math.max(0,1-q*q))}
// Its bark lies in rings round every opening, as it does where a branch once
// broke off, and round the eye most of all.
const gaze=eye.way
function hideOf(along:number,side:number,y:number){
   const r=Math.max(.001,Math.hypot(along,side)),e=Math.min(...mouths.map(o=>{const [out,across]=o.spot(along,side);return out>0?hole(across,y,o):9}))
   const p=inKnot(along,side,y),d=p.sub(new V(knot.x,knot.y,-knot.n)),look=Math.acos(Math.min(1,d.clone().divide(new V(knot.r,knot.h,knot.r)).normalize().dot(gaze.clone().divide(new V(knot.r,knot.h,knot.r)).normalize())))*knot.r,bell=(x:number,m:number,w:number)=>Math.exp(-(((x-m)/w)**2))
   const a=Math.atan2(side,along),fold=groove(a*1.75+y*.16+.35*Math.sin(y*.8+a*2)+.6*noise(a*1.1+9,y*.5)),fine=groove(a*5.2-y*.3+.5*Math.sin(y*1.7-a*3))
   const calm=smooth(.3,1.5,e)*smooth(1.2,2.3,look)
   const h=.40*bell(e,.30,.26)-.13*bell(e,.78,.17)+.17*bell(e,1.13,.17)-.07*bell(e,1.42,.12)+.42*bell(look,1.36,.24)-.52*smooth(1.2,.55,look)-.10*bell(look,1.78,.15)+.16*bell(look,2.06,.16)+calm*(.42*(noise(a*1.4+3,y*.42)-.5)-.24*(1-fold)-.07*(1-fine))
   return {h,r,shade:mix(.46,1,smooth(-.24,.16,h))*mix(1,mix(.55,1,fold)*mix(.8,1,fine),calm),crest:mix(.3,.9,fold)}
}
function burl(k:Kit,bark:Draft){
   const cols=190,rows=84,first=bark.count,p=new V(),y0=knot.y-knot.h*.985,y1=knot.y+knot.h*.9985
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=i/cols*TAU,y=mix(y0,y1,Math.sin((j/rows-.5)*Math.PI)*.5+.5),r=burlR(y),q=hideOf(Math.cos(a)*r,Math.sin(a)*r,y),s=1+q.h/knot.r
      p.copy(inKnot(Math.cos(a)*r*s,Math.sin(a)*r*s,knot.y+(y-knot.y)*s))
      bark.point(p,white,a*knot.r*.9+.2*y,y,q.shade,q.crest,.45)
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const y=mix(y0,y1,Math.sin(((j+.5)/rows-.5)*Math.PI)*.5+.5),a=(i+.5)/cols*TAU,r=burlR(y)
      if(mouths.some(o=>{const [out,across]=o.spot(Math.cos(a)*r,Math.sin(a)*r);return out>0&&hole(across,y,o)<-.04}))continue
      const q=first+j*(cols+1)+i
      bark.quad(q,q+1,q+cols+2,q+cols+1)
   }
   // A lip round each opening, and the way in behind it.
   for(const o of mouths){
      const line=Array.from({length:19},(_,i)=>{const [s,y]=arch(o,i/18,.10),r=burlR(y);return ring(o.at(Math.sqrt(Math.max(.5,r*r-s*s))+.16,s,y),.20+.05*Math.sin(i*1.9))}),from=bark.count
      sweep(bark,line,white,{sides:12,divisions:64,ribs:(g,v)=>1+.09*Math.sin(3*g+v*26)+.05*Math.sin(7*g-v*31)})
      for(let q=from;q<bark.count;q++){bark.uv[2*q]*=1.3;bark.mask[3*q]=.95;bark.mask[3*q+1]=.7;bark.mask[3*q+2]=.45}
      tunnel(bark,o,knot.room-.85,knot.r+.12)
   }
   // The room behind the door, panelled by whoever kept watch here.
   const c0=bark.count
   for(let j=0;j<=16;j++){const y=mix(knot.floor-.1,crown,Math.sin(j/16*Math.PI/2));for(let i=0;i<=64;i++){const a=i/64*TAU,r=roomR(y);bark.point(inKnot(Math.cos(a)*r,Math.sin(a)*r,y),white,a*3,y,mix(.42,.86,smooth(0,2.2,y-knot.floor))*(.8+.2*groove(a*4)),.4,.3)}}
   for(let j=0;j<16;j++)for(let i=0;i<64;i++){
      const y=mix(knot.floor-.1,crown,Math.sin((j+.5)/16*Math.PI/2)),a=(i+.5)/64*TAU,r=roomR(y)
      if(mouths.some(o=>{const [out,across]=o.spot(Math.cos(a)*r,Math.sin(a)*r);return out>0&&hole(across,y,o)<.02}))continue
      const q=c0+j*65+i;bark.quad(q,q+1,q+66,q+65)
   }
   const {wood}=k,m=16
   for(let i=0;i<m;i++){const a=-knot.room+(i+.5)*knot.room*2/m,q=Math.sqrt(Math.max(.04,knot.room**2-a*a));wood.beam(inKnot(a,-q,knot.floor-.05),inKnot(a,q,knot.floor-.05),.05,knot.room/m*.97,tones[i%3],0,1)}
   // The sill that brings one up from the bark, and the first boards outside.
   for(let i=0;i<8;i++){const a=mix(-6,-knot.room+.1,i/7),w=knot.door.half+.02,o=inKnot(a,0,0),h=mix(boughs[7].top(boughs[7].near(o.x,-o.z),0),knot.floor,smooth(-6.2,-4.4,a));wood.beam(inKnot(a,-w,h-.045),inKnot(a,w,h-.045),.045,.20,tones[i%3],0,1)}
   for(let i=0;i<4;i++){const s=knot.room+.05+i*.38;wood.beam(inKnot(-stair.half,s,knot.floor-.05),inKnot(stair.half,s,knot.floor-.05),.05,.18,tones[i%3],0,1)}
   lantern(k.metal,k.paper,inKnot(-.2,-.9,knot.floor+3.05),.62,.9,.4)
}
function tunnel(b:Draft,o:Mouth,from:number,to:number){
   const first=b.count,steps=26
   for(const [i,out] of [from,mix(from,to,.5),to].entries())for(let j=0;j<=steps;j++){const [s,y]=arch(o,j/steps);b.point(o.at(out,s,y),white,j/steps*4,out*2,mix(.42,.85,i/2),.5,.35)}
   b.join(first,steps,2)
}
// ------------------------------------------------------------------ the stair
// One red gate after another, from the knot to the open sky.
function gates(k:Kit){
   const {wood,lacquer,r}=k,rise=(f:number,s=0,h=0)=>stepAt(f,s,h),treads=Math.round(stairLength/.44)
   for(let i=0;i<treads;i++){const f=(i+.6)/treads;wood.beam(rise(f,-stair.half-.12,-.05),rise(f,stair.half+.12,-.05),.05,.20,tones[i%3],0,1)}
   for(const s of [-1,1])for(let i=0;i<60;i++)wood.beam(rise(i/60,s*(stair.half-.14),-.20),rise((i+1.05)/60,s*(stair.half-.14),-.20),.10,.07,dark,0,1)
   for(let i=0;i<22;i++){
      const f=.052+i*.0425,w=stair.half+.17,post=(s:number,h:number)=>rise(f,s,h)
      for(const s of [-w,w]){lacquer.beam(post(s,-.45),post(s*.965,2.92),.115,.115,red,r(0,1),.88);lacquer.beam(post(s,-.5),post(s*.996,.42),.135,.135,ink,r(0,1),.96)}
      lacquer.beam(post(-w-.30,2.36),post(w+.30,2.36),.06,.095,red,0,1)
      // The lintel turns up at its ends, and wears a black cap.
      const line=(h:number,o:number)=>[-1,-.62,-.25,.25,.62,1].map(q=>post(q*(w+.48+o),2.93+h+.20*Math.abs(q)**2.6))
      for(const [h,o,d,c] of [[0,0,.125,red],[.15,.07,.075,ink]] as const){const p=line(h,o);for(let j=1;j<p.length;j++)lacquer.beam(p[j-1].clone().lerp(p[j],-.03),p[j].clone().lerp(p[j-1],-.03),h?.055:.10,d,c,0,1)}
      lacquer.beam(post(0,2.36),post(0,2.95),.05,.10,red,0,1)
      if(i%3===1)lantern(k.metal,k.paper,post(-1.06,1.93),.40,.05,i)
   }
}
// ------------------------------------------------------------------- the nest
// The cranes began it. The dancers laid a floor in it, and left it at that.
function aviary(k:Kit){
   const {wood,r}=k,m=Math.round(nest.r*2/.4),brown=[0x7a5c46,0x96755a,0x5f4738,0xa98a68]
   for(let i=0;i<m;i++){const a=-nest.r+(i+.5)*nest.r*2/m,q=Math.sqrt(Math.max(.02,nest.r**2-a*a));wood.beam(new V(nest.x+a,nest.y-.05,-(nest.n-q)),new V(nest.x+a,nest.y-.05-.01*r(),-(nest.n+q)),.05,nest.r/m*.965,tones[i%3],0,1)}
   const away=(a:number)=>Math.abs(Math.atan2(Math.sin(a-nestGate),Math.cos(a-nestGate)))
   for(let i=0;i<520;i++){
      const a=r(0,TAU),span=r(.22,.62)*(r()<.5?-1:1),b=a+span
      if(away(a)<nestGap||away(b)<nestGap||away((a+b)/2)<nestGap)continue
      const h=r(),spot=(g:number,q:number,y:number)=>new V(nest.x+Math.cos(g)*q,nest.y+y,-(nest.n+Math.sin(g)*q)),q0=nest.r+.12+r(-.34,.40)*(1-.4*h),q1=nest.r+.12+r(-.34,.40)*(1-.4*h),y=-.85+1.45*h,w=r(.016,.042)
      sweep(k.cords,[ring(spot(a,q0,y+r(-.08,.08)),w),ring(spot((a+b)/2,(q0+q1)/2+.10,y+r(-.05,.10)),w*.9),ring(spot(b,q1,y+r(-.08,.14)),w*.4)],new T.Color(brown[i%4]).multiplyScalar(mix(.72,1.12,h)),{sides:5,divisions:5})
   }
   // Three eggs in down, at the back, out of everybody's way.
   const back=nestGate+Math.PI*.80,o=new V(nest.x+Math.cos(back)*2.62,nest.y,-(nest.n+Math.sin(back)*2.62))
   for(let i=0;i<3;i++){const a=i*TAU/3+.4;oval(k.leaf,o.clone().add(new V(Math.cos(a)*.24,.24,Math.sin(a)*.24)),.20,.27,.20,0xdfe6dc,{segments:16,steps:10,pigment:(c,g,y)=>{if(noise(g*3+i*4,y*17+i)>.70)c.multiplyScalar(.66)}})}
   for(let i=0;i<70;i++){const a=r(0,TAU),q=r(.30,.62),p=o.clone().add(new V(Math.cos(a)*q,r(.02,.10),Math.sin(a)*q)),d=new V(-Math.sin(a),r(.1,.9),Math.cos(a)).normalize();leafy(k.leaf,p,d,r(.12,.24),0xf4ece2,r)}
}
const leafy=(b:Draft,at:V,way:V,size:number,c:number,r:Dice)=>{
   const side=new V().crossVectors(way,new V(r(-1,1),r(.2,1),r(-1,1))).normalize().multiplyScalar(size*.24),q=b.count,n=new V().crossVectors(side,way).normalize(),t=new T.Color(c).multiplyScalar(r(.88,1.05))
   for(const p of [at.clone(),at.clone().addScaledVector(way,size*.5).add(side),at.clone().addScaledVector(way,size),at.clone().addScaledVector(way,size*.5).sub(side)])b.point(p,t,0,0,1,0,0,n)
   b.quad(q,q+1,q+2,q+3)
}
// ----------------------------------------------------------------- the barrow
function hillock(k:Kit,green:Draft,stone:Draft){
   const {r}=k,first=green.count
   barrowSkin(green,false,84,20,(a,f)=>.10*Math.sin(a*3+f*4)+.07*Math.sin(a*7-f*5))
   for(let i=first;i<green.count;i++){green.uv[2*i]=6;green.uv[2*i+1]=2.5;green.mask[3*i]=mix(.6,1,smooth(0,.8,green.p[3*i+1]-barrow.y));green.mask[3*i+1]=.30*noise(green.p[3*i]*.7,green.p[3*i+2]*.7+4);green.mask[3*i+2]=0}
   for(let i=0;i<130;i++){
      const a=r(0,TAU),f=r(0,.92),q=mound.out*Math.cos(f*Math.PI/2)**.62,y=mound.top*Math.sin(f*Math.PI/2)-.5*(1-f)
      if(Math.cos(a)>0&&Math.abs(Math.sin(a)*q)<porch.half+.35&&y<porch.tall+.3)continue
      tuft(k.leaf,barrowSpot(Math.cos(a)*q*.97,Math.sin(a)*q*.97,Math.max(-.05,y-.05)),r,r(.16,.34),6,r(.2,.7),false)
   }
   // Old stones hold it open: two that stand, one that lies across, and a
   // ring of small ones that has sunk into the grass.
   const slab=(p:V,w:number,h:number,d:number,turn:number,lean=0)=>{
      const q=new T.Quaternion().setFromEuler(new T.Euler(lean,turn,0,'YXZ')),s=r(0,9)
      loft(stone,[[0,w*.92,d*.9],[h*.08,w,d],[h*.5,w*.96,d*.97],[h*.88,w*.93,d*.92],[h*.985,w*.78,d*.76],[h,0,0]],0xbdb0a0,{origin:p,rotation:q,segments:18,steps:3,flatten:.16,deform:(v,g,y)=>{const e=1+.055*Math.sin(g*3+s+y*2)+.035*Math.sin(g*7-s+y*5);v.x*=e;v.z*=e},pigment:(c,g,y)=>c.multiplyScalar(.86+.24*noise(g*2+s,y*1.4)),mask:()=>[1,s,.14]})
   }
   const t=Math.atan2(barrow.face[0]-barrow.x,-(barrow.face[1]-barrow.n))
   for(const s of [-1,1])slab(barrowSpot(mound.out-.12,s*(porch.half+.26),-.4),.27,porch.tall+.52,.40,t,.02*s)
   {const a=barrowSpot(mound.out-.12,-1.55,porch.tall+.30),b=barrowSpot(mound.out-.12,1.55,porch.tall+.26),q=new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()),l=a.distanceTo(b)
      loft(stone,[[0,.22,.36],[.06,.27,.42],[l*.5,.29,.43],[l-.06,.26,.40],[l,.2,.34]],0xc4b6a4,{origin:a,rotation:q,segments:16,steps:4,flatten:.2,deform:(v,g,y)=>{const e=1+.05*Math.sin(g*3+y*3);v.x*=e;v.z*=e},mask:()=>[1,3,.14]});loft(stone,[[l,.2,.34],[l+.002,0,0]],0xc4b6a4,{origin:a,rotation:q,segments:16,steps:1});loft(stone,[[-.002,0,0],[0,.22,.36]],0xc4b6a4,{origin:a,rotation:q,segments:16,steps:1})}
   for(let i=0;i<13;i++){const a=(i+.5)*TAU/13;if(Math.cos(a)>.72)continue;const p=barrowSpot(Math.cos(a)*(mound.out+.42),Math.sin(a)*(mound.out+.42),-.32);slab(p,r(.16,.30),r(.55,.92),r(.14,.24),r(0,TAU),r(-.14,.14))}
   // The hollow within, and stones laid as a floor.
   const from=stone.count
   barrowSkin(stone,true,48,12)
   for(let i=from;i<stone.count;i++){stone.mask[3*i]=mix(.34,.72,smooth(-.5,1.6,stone.p[3*i+1]-barrow.y));const c=new T.Color(0xa79a8e);stone.c.splice(3*i,3,c.r,c.g,c.b)}
}
// ------------------------------------------------------------------ together
export function aerie(u:Fields,shades?:Shades){
   const root=new T.Group(),r=rng(7021),k:Kit={wood:new Carpenter(815,8),posts:new Carpenter(817,8),lacquer:new Carpenter(816,8),metal:new Draft(),paper:new Draft(),cords:new Draft(),leaf:new Draft(),bloom:new Draft(),r},bark=new Draft(),green=new Draft(),stone=new Draft()
   root.name='Aerie'
   planking(k)
   for(const o of stands){const b=o.id==='perch'?boughs[4]:o.id==='window'?boughs[8]:o.id==='dock'?boughs[1]:o.id==='lookout'?boughs[3]:undefined;if(b)platform(k,o,b)}
   lights(k);verge(k);burl(k,bark);gates(k);aviary(k);hillock(k,green,stone)
   sweep(bark,bellArm.map(([x,n,y,q])=>ring(new V(x,y,-n),q)),white,{sides:9,divisions:26,ribs:(a,v)=>1+.10*Math.sin(3*a+v*11)})
   const skin=hide(u),timber=joinery(u),kept:[Draft,T.Material,string][]=[[k.wood,timber,'Aerie timber'],[k.posts,joinery(u,sheer),'Aerie posts'],[k.lacquer,joinery(u),'Red gates'],[bark,skin,'The knot'],[green,turf(u),'Barrow turf'],[stone,granite(u,shy),'Barrow stones']]
   const loose:[Draft,T.Material,string][]=[
      [k.metal,celPaint(u,sheer+'rim=.18;'),'Aerie metal'],[k.paper,glowing(u),'Aerie lanterns'],[k.cords,celPaint(u,shy+'rim=.16;wrap=.2;'),'Aerie cords'],
      [k.leaf,celPaint(u,shy+'rim=.2;wrap=.34;spice=.2;add=base*.10*day;',{},'P.xz+=A.y*vec2(sin(t*1.7+P.x*1.3),cos(t*1.4+P.z*1.1))*(.4+1.4*wind);'),'Aerie grass'],
      [k.bloom,celPaint(u,shy+'ao=1.;wrap=.42;spice=.3;rim=.2;add=base*vec3(.20,.12,.095)*mix(.5,1.,day);'),'Aerie flowers']]
   const solid=new T.Group()
   for(const [b,m,name] of kept)if(b.faces.length)solid.add(...split(b,m,name))
   for(const [b,m,name] of loose)if(b.faces.length)for(const q of split(b,m,name)){q.userData.noShade=q.userData.noClip=true;root.add(q)}
   for(const q of [...solid.children,...root.children]){q.userData.viewDistance=46;if(!q.name.startsWith('The knot')&&!q.name.startsWith('Red'))q.userData.noClip=true}
   root.add(solid)
   shades?.register(solid,STILL)
   return root
}
// By the part of the crown it is in, so that nobody pays for the far side.
const split=(b:Draft,m:T.Material,name:string)=>pieces(b,m,name,(x,y,z)=>y<60?'orchard':x<-1?'west':x<14?(z>0?'south':'north'):z>0?(x<36?'south-east':'east'):'north-east')
