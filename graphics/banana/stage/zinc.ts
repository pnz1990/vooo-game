import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {pennants,sheet,washing} from '../../src/art/cloth'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {Kit,patina,zincInk,zincPale} from './kit'
import {at,brass,dark,ink,stone} from './smith'
import {boards,camp,dormers,eave,flues,glass,hub,palms,pitch,roofY,skylight,wagon,winch} from './roofs'

// The roof of the great hall. From the harbour it is a grey line. From up here
// it is a meadow: sheets of zinc that have sagged between the rafters, moss
// under every lap, gutters where things have been growing for eighty years.
const x0=-1.85,x1=113.85,end=32.1
// It sags a little between the rafters. Less than anybody's feet would notice.
export const sag=(x:number,q:number)=>-.022*(1-Math.cos(x*TAU/7))-.018*Math.sin(x*.83+q*.4)
export const zincAt=(x:number,n:number)=>roofY(n)+sag(x,Math.abs(n))
const inks=[0xd9543c,0xf0c24a,0x3f8f86,0xf3e6c4,0x5f86b8,0x8fae4c].map(c=>new T.Color(c))
export function meadow(k:Kit){
   const {zinc,wood,iron,brick,dice:r}=k,p=new V()
   // ------------------------------------------------------------------ sheets
   for(const s of [1,-1]){
      const nx=122,nq=12,c=new T.Color(zincInk),first=zinc.count
      for(let j=0;j<=nq;j++)for(let i=0;i<=nx;i++){const x=mix(x0,x1,i/nx),q=mix(glass-.05,end,j/nq);zinc.point(at(x,s*q,zincAt(x,q)-(q<glass?.04:0)),c,x,q,1,1,0)}
      zinc.join(first,nx,nq)
      // Where two sheets meet they are folded over each other, by hand.
      for(let i=0;i<=60;i++){
         const x=1.9*Math.round(x0/1.9)+1.9*i+1.9;if(x>x1-.3)break
         const line=Array.from({length:7},(_,j)=>{const q=mix(glass+.05,end+.1,j/6),w=x+.035*Math.sin(j*1.7+i);return hoop(at(w,s*q,zincAt(w,q)+.03),.055,.034)})
         sweep(zinc,line,new T.Color(i%7===3?patina:zincPale).multiplyScalar(r(.86,1.08)),{sides:6,divisions:9,level:true,length:1})
      }
      // Hooks against the snow that never falls here.
      for(let i=0;i<54;i++){const x=1+i*2.1+r(-.3,.3),q=29.6+r(-.12,.12);iron.tube([at(x,s*q,zincAt(x,q)-.02),at(x,s*(q+.16),zincAt(x,q)+.13),at(x,s*(q+.05),zincAt(x,q)+.21)],.017,dark,{turn:.05,sides:5,steps:2})}
      gutter(k,s)
      // The lead that closes the joint to the glass.
      sweep(zinc,Array.from({length:30},(_,i)=>{const x=mix(x0,x1,i/29);return hoop(at(x,s*(glass+.02),zincAt(x,glass)+.05),.07,.15)}),new T.Color(zincPale),{sides:8,divisions:60,level:true,length:1})
   }
   // ------------------------------------------------------- the strip of glass
   for(const [a,b] of [[-1.8,skylight.x0],[skylight.x1,x1]] as const)strip(k,a,b)
   // ------------------------------------------------------------------ gables
   for(const x of [x0+.05,x1-.05])for(const s of [1,-1]){
      const line=Array.from({length:9},(_,i)=>{const q=mix(.0,end+.5,i/8);return hoop(at(x,s*q,roofY(q)+.12),.24,.34)})
      sweep(brick,line,ink(stone),{sides:10,divisions:22,level:true,length:1})
      brick.lathe(x,s*(end+.4),[[.36,roofY(end)-.1],[.42,roofY(end)+.3],[.30,roofY(end)+.44],[.34,roofY(end)+.7],[.46,roofY(end)+1],[.40,roofY(end)+1.3],[.16,roofY(end)+1.5],[0,roofY(end)+1.55]],stone,18)
   }
   vane(k,at(x0+.05,0,roofY(0)+.2),1);vane(k,at(x1-.05,0,roofY(0)+.2),2)
   walk(k)
   // ----------------------------------------------------------------- dormers
   for(const [i,o] of dormers.entries())eyelid(k,o.x,o.n,o.y,i)
   // ------------------------------------------------- where the warm air comes out
   for(const f of flues.slice(0,3))mouth(k,f.x,f.n,f.id==='doveFlue'?1.35:1.6)
   for(const f of flues.slice(3,5))big(k,f.x,f.n)
   // Pots of chimneys, two and three together, each with a hat of its own.
   for(const [x,n,m] of [[2.4,-27.6,3],[91.4,-28.6,2],[101,27.4,3],[1.8,26.6,2],[111.4,-20.6,2]] as const)for(let i=0;i<m;i++)pot(k,x+(i-(m-1)/2)*.92,n+.24*Math.sin(i*2.1),.62+.14*((i*7)%3),i)
   // ------------------------------------------------------ what grows up here
   for(let i=0;i<150;i++){
      const s=r()<.5?1:-1,x=r(0,112),q=i<90?r(30.4,31.9):r(8,30);if(Math.hypot(x-palms.x,s*q-palms.n)<7||q<30&&Math.hypot(x-hub.x,s*q-hub.n)<4||Math.abs(x-51.5)<2&&q<12||s>0&&x>winch.x0-1&&x<winch.x1+1&&q>29)continue
      const u=q<30?Math.round(x/1.9)*1.9+.05:x;k.tuft(at(u,s*q,zincAt(u,q)+.02),r(.18,.40),6,r()<.3?[0xf2ead2,0xf0c24a,0xe88a9a][Math.floor(r(0,2.99))]:0)
   }
   // Washing. Somebody has to live here, after eighty years of one shift.
   const line=(a:V,b:V,drop:number,from:number,n:number)=>{
      const f=washing(k.cloth,a,b,drop,Array.from({length:n},(_,i)=>({at:from+(1-2*from)*(i+.5)/n,wide:r(.62,1.05),long:r(.7,1.15),ink:inks[(i*5+n)%6].clone().multiplyScalar(r(.8,1)),kind:i%3===1?'shirt' as const:'cloth' as const})))
      let was=f(0);for(let i=1;i<=10;i++){const q=f(i/10);wood.cord(was,q,.014,0xc9b284,0);was=q}
   }
   pole(k,40.4,-9.6,4.2);pole(k,28.6,-19.8,4.4);line(at(40.4,-9.6,roofY(9.6)+4.05),at(28.6,-19.8,roofY(19.8)+4.25),.5,.10,8)
   pole(k,66.4,-13,4.2);line(at(66.4,-13,roofY(13)+4.05),at(wagon.x0+.2,-18.6,wagon.top+.9),.35,.2,4)
   pole(k,44.6,16.6,4.2);line(at(44.6,16.6,roofY(16.6)+4.05),at(hub.x+2.4,hub.n,roofY(21)+6),.55,.14,7)
   // Flags, from the camp out to both sides.
   for(const [a,b,n,d] of [[at(camp.x0+.1,-camp.n,camp.y+3.9),at(palms.x+3.2,palms.n+2.6,palms.wall+3.3),30,1.5],[at(camp.x1-.1,camp.n,camp.y+3.9),at(62.2,12.4,66.3),9,.6]] as const){
      const f=pennants(k.cloth,a,b,d,n,inks);let was=f(0);for(let i=1;i<=14;i++){const q=f(i/14);wood.cord(was,q,.013,0xc9b284,0);was=q}
   }
   void p;void clamp;void smooth
}
// Half a pipe along the eaves, with leaves in it, and a hopper where it drains.
function gutter(k:Kit,s:number){
   const {zinc,iron}=k,c=new T.Color(0x66757a),m=60,first=zinc.count,q=end+.18,y=roofY(end)-.10
   for(let i=0;i<=m;i++)for(let j=0;j<=8;j++){const x=mix(x0-.1,x1+.1,i/m),g=Math.PI*(j/8),dip=.05*Math.sin(x*.21);zinc.point(at(x,s*(q-Math.cos(g)*.24),y-Math.sin(g)*.24+dip),c,j,x,j===8||j===0?1:.7,0,0)}
   for(let i=0;i<m;i++)for(let j=0;j<8;j++){const a=first+i*9+j;zinc.quad(a,a+1,a+10,a+9)}
   sweep(zinc,Array.from({length:m/2+1},(_,i)=>{const x=mix(x0-.1,x1+.1,i/(m/2));return hoop(at(x,s*(q+.24),y+.01+.05*Math.sin(x*.21)),.045)}),new T.Color(zincPale),{sides:7,divisions:m,length:1})
   for(let x=1;x<113;x+=3.8)iron.tube([at(x,s*(q-.34),y+.06),at(x,s*(q-.2),y-.24),at(x,s*(q+.16),y-.27),at(x,s*(q+.27),y+.02)],.022,dark,{turn:.12,sides:5,steps:2})
   for(const x of [9.4,52,104]){iron.lathe(x,s*(q+.05),[[.34,y-.2],[.30,y-.6],[.16,y-.9],[.13,y-1.4]],0x66757a,14);iron.tube([at(x,s*(q+.05),y-1.3),at(x,s*(q-.25),y-2.2),at(x,s*(q-.45),y-3),at(x,s*(q-.45),y-22)],.13,0x66757a,{turn:.4,sides:9})}
}
// Bars of iron with glass between them, over the whole length of the hall.
function strip(k:Kit,a:number,b:number){
   const {zinc,pane,dice:r}=k,m=Math.round((b-a)/1.33)
   for(const s of [1,-1]){
      for(let i=0;i<=m;i++){const x=mix(a,b,i/m);sweep(zinc,[0,.33,.66,1].map(f=>hoop(at(x,s*mix(.05,glass+.05,f),roofY(mix(.05,glass+.05,f))+.03),i%4?.028:.05,i%4?.026:.05)),new T.Color(0x55665f),{sides:6,divisions:3,length:1})}
      for(const q of [.06,1.45,2.9])sweep(zinc,[a,mix(a,b,.33),mix(a,b,.66),b].map(x=>hoop(at(x,s*q,roofY(q)+.035),q<1?.07:.03,q<1?.09:.03)),new T.Color(0x55665f),{sides:6,divisions:12,level:true,length:1})
      for(let i=0;i<m;i++)for(let j=0;j<3;j++){
         const q0=j*1.45+(j?0:.05),q1=j===2?glass:(j+1)*1.45,id=r(),tilt=r(-.012,.012),c=pane.count
         for(const [x,q,e] of [[i,q0,1],[i+1,q0,-1],[i+1,q1,-1],[i,q1,1]] as const)pane.point(at(mix(a,b,x/m),s*q,roofY(q)-.012+tilt*e),ink(0xffffff),mix(a,b,x/m),q,id,11,0)
         pane.quad(c,c+1,c+2,c+3)
      }
   }
}
// The boardwalk, the steps up to it, and the camp in the middle.
function walk(k:Kit){
   const {wood,dice:r}=k,b=boards,y=b.y,tones=[0x9a7448,0x8a6338,0xa8835a,0x7d5c3a]
   const plank=(a:V,e:V,w:number)=>k.plank(a,e,w,.10,tones[Math.floor(r(0,3.99))])
   for(const [a,e] of [[b.x0,camp.x0],[camp.x1,b.x1],[103.4,112]] as const){
      const m=Math.round((e-a)/.40);for(let i=0;i<m;i++){const x=a+(i+.5)*(e-a)/m,l=r(-.05,.07);plank(at(x,-b.half-l,y-.055),at(x+r(-.02,.02),b.half+r(-.05,.07),y-.055),(e-a)/m-.018)}
      for(const n of [-.62,.62])k.log([at(a+.05,n,y-.22),at((a+e)/2,n,y-.23),at(e-.05,n,y-.22)],.11,.10,0x6b4b33,8)
      for(let x=a+.6;x<e;x+=2.7)k.log([at(x,-1.35,roofY(1.35)+.09),at(x,0,roofY(0)+.17),at(x,1.35,roofY(1.35)+.09)],.12,.11,0x5f4430,8)
   }
   // Roofers' ladders lie on the zinc: two poles, and slats nailed across them.
   for(const x of [12,36,68,83,108.6])for(const s of [1,-1]){
      const p=(f:number,u:number,h=0)=>at(x+u,s*mix(3.95,b.half,f),mix(roofY(3.95)+.05,y,f)+h)
      for(const u of [-.74,.74])k.log([p(0,u,-.04),p(.5,u,-.10),p(1.02,u,-.10)],.075,.065,0x7a5636,8)
      for(let i=0;i<8;i++)plank(p((i+.5)/8,-.90,-.03),p((i+.5)/8,.90,-.03),.21)
   }
   // The camp: boards the other way round, with a rug on them.
   const c=camp,m=Math.round((c.x1-c.x0)/.41)
   for(let i=0;i<m;i++){const x=c.x0+(i+.5)*(c.x1-c.x0)/m;for(const [a,e] of [[-c.n,-.02],[.02,c.n]] as const)plank(at(x,a-(a<-1?r(0,.12):0),y-.055),at(x,e+(e>1?r(0,.12):0),y-.055),(c.x1-c.x0)/m-.018)}
   for(const n of [-4.3,-1.6,1.6,4.3]){k.log([at(c.x0+.1,n,y-.24),at(51.5,n,y-.25),at(c.x1-.1,n,y-.24)],.13,.12,0x6b4b33);for(const x of [46.2,51.5,56.8])if(Math.abs(n)>2)k.log([at(x,n,roofY(n)-.05),at(x+.03,n,y-.2)],.15,.12,0x5f4430)}
   const e=.1,rails:[number,number][][]=[]
   for(const s of [1,-1])rails.push([[c.x0+.08,s*(b.half+e)],[c.x0+.08,s*(c.n-.08)],[50.1,s*(c.n-.08)]],[[52.9,s*(c.n-.08)],[c.x1-.08,s*(c.n-.08)],[c.x1-.08,s*(b.half+e)]])
   for(const l of rails)k.fence(l.map(([x,n])=>at(x,n,y)))
   for(const s of [1,-1]){
      const p=(f:number,u:number,h=0)=>at(51.5+u,s*mix(10.9,c.n+.05,f),mix(roofY(10.9)+.05,y,f)+h)
      for(const u of [-1.12,1.12])k.log([p(-.01,u,-.12),p(.5,u,-.20),p(1,u,-.18)],.13,.12,0x7a5636)
      for(let i=0;i<16;i++)plank(p((i+.5)/16,-1.28,-.045),p((i+.5)/16,1.28,-.045),.36)
   }
   // A sail over the corner where Moss has put up his stall.
   const corner=[[52.1,1.2,2.9],[57.4,1.2,3.1],[57.4,4.62,2.5],[52.1,4.62,2.35]] as const,A=corner.map(([x,n,h])=>at(x,n,y+h))
   for(const [x,n,h] of corner)k.log([at(x,n,y-.1),at(x+.04,n,y+h*.5),at(x,n,y+h+.16)],.065,.05,0x8a5f38,8)
   sheet(k.cloth,(u,v)=>{const p=A[0].clone().lerp(A[1],u).lerp(A[3].clone().lerp(A[2],u),v);p.y-=.42*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)-.10*Math.abs(Math.sin(u*Math.PI*3))*(v>.92?1:0);return p},u=>Math.floor(u*8.99)%2?inks[3]:inks[0],(u,v)=>.5*Math.sin(u*Math.PI)*Math.sin(v*Math.PI),{across:18,down:8,piece:.2})
   for(let i=0;i<9;i++){const f=(i+.5)/9,a=A[3].clone().lerp(A[2],f),q=k.cloth.count,w=.29,t=i%2?inks[3]:inks[0];for(const [u,v] of [[-w,0],[w,0],[w*.8,-.24],[0,-.36],[-w*.8,-.24]] as const)k.cloth.point(a.clone().add(new V(u,v,0)),t,0,0,1,v?.7:0,.2);k.cloth.triangle(q,q+1,q+2);k.cloth.triangle(q,q+2,q+3);k.cloth.triangle(q,q+3,q+4)}
   // Two rugs, a stove with a kettle, cushions, a table made of a cable drum.
   const rug=(x:number,n:number,w:number,l:number,turn:number,a:T.Color,z:T.Color)=>sheet(k.cloth,(u,v)=>{const p=(u-.5)*w,q=(v-.5)*l;return at(x+p*Math.cos(turn)-q*Math.sin(turn),n+p*Math.sin(turn)+q*Math.cos(turn),y+.014+.008*Math.sin(u*9+v*5))},(u,v)=>{const e_=Math.min(u,1-u)*w,f=Math.min(v,1-v)*l;return Math.min(e_,f)<.12||Math.abs(Math.min(e_,f)-.3)<.05?z:a},()=>0,{across:16,down:16})
   rug(50.4,-2.3,2.7,1.9,.1,inks[2],inks[1]);rug(48.6,2.3,1.9,1.6,-.25,inks[0],inks[3])
   for(const [x,n,t] of [[49.3,-3.5,0],[51.7,-3.4,1],[48.1,3.5,2]] as const)cushion(k,at(x,n,y+.17),.42,inks[t])
   wood.lash(at(50.5,-3.6,y+.2),.30,.03,5)
   k.log([at(50.5,-3.6,y),at(50.5,-3.6,y+.42)],.26,.26,0x8a5f38);k.arc(wood,50.5,-3.6,[[0,y+.50],[.56,y+.49],[.60,y+.45],[.56,y+.40],[.26,y+.40]],0,TAU,0xa8835a,22)
   stove(k,at(46.4,0.6+3.4-.2,y))
   for(const [x,n,q] of [[57,-1.9,.22],[56.9,-2.5,.17],[45.9,-1.9,.24],[45.95,1.75,.2]] as const){const t=k.pot(at(x,n,y),q);for(let i=0;i<9;i++)k.leaf(t,i/9*TAU+r(-.3,.3),q*r(1.3,2),q*r(1.2,2.4),q*.32,i%2?0x5f8f45:0x86a84c,{rows:4,droop:.6})}
   // Lights on a string, from corner to corner.
   const tall=[at(c.x0+.08,-c.n+.08,y),at(c.x1-.08,-c.n+.08,y),at(c.x0+.08,c.n-.08,y),at(c.x1-.08,c.n-.08,y)]
   for(const p of tall)k.log([p,p.clone().setY(y+2),p.clone().setY(y+4.1)],.085,.055,0x7a5636,8)
   for(const [a,e_] of [[0,1],[0,3],[1,2],[2,0]] as const)lights(k,tall[a].clone().setY(y+3.95),tall[e_].clone().setY(y+3.95),.75)
   void dark
}
export function lights(k:Kit,a:V,b:V,drop:number,many=Math.round(a.distanceTo(b)/1.3)){
   const f=(t:number)=>{const p=a.clone().lerp(b,t);p.y-=4*drop*t*(1-t);return p};let was=f(0)
   for(let i=1;i<=12;i++){const q=f(i/12);k.wood.cord(was,q,.012,0x4a3b30,0);was=q}
   for(let i=0;i<many;i++){const p=f((i+.5)/many);k.iron.drum(p.clone().setY(p.y-.09),p,.03,dark,{sides:6,caps:''});k.bulb.lathe(p.x,-p.z,[[0,p.y-.24],[.045,p.y-.215],[.062,p.y-.16],[.035,p.y-.09],[.02,p.y-.07]],0xffcf7a,9)}
}
export function cushion(k:Kit,p:V,w:number,c:T.Color){
   const d=k.cloth,m=14,rows=7,first=d.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=m;i++){const g=i/m*TAU,f=j/rows*Math.PI,s=Math.sin(f),q=Math.pow(Math.abs(Math.cos(g)),.5)*Math.sign(Math.cos(g)),e=Math.pow(Math.abs(Math.sin(g)),.5)*Math.sign(Math.sin(g));d.point(new V(p.x+q*s*w,p.y-Math.cos(f)*.15,p.z+e*s*w),c,i,j,.7+.3*(j/rows),0,0)}
   d.join(first,m,rows)
}
function stove(k:Kit,p:V){
   const {iron,bulb}=k,x=p.x,n=-p.z,y=p.y
   for(let i=0;i<3;i++){const g=i/3*TAU+.4;iron.tube([at(x+Math.sin(g)*.24,n+Math.cos(g)*.24,y+.24),at(x+Math.sin(g)*.36,n+Math.cos(g)*.36,y)],.03,dark,{sides:6})}
   iron.lathe(x,n,[[0,y+.18],[.28,y+.2],[.36,y+.34],[.37,y+.6],[.31,y+.78],[.33,y+.82],[.33,y+.86],[0,y+.87]],0x473d38,20)
   bulb.lathe(x,n,[[.20,y+.32]],0xff8a3a,3);for(let i=0;i<5;i++){const g=Math.PI+(i-2)*.17;bulb.drum(at(x+Math.sin(g)*.33,n+Math.cos(g)*.33,y+.38),at(x+Math.sin(g)*.375,n+Math.cos(g)*.375,y+.38),.028,0xff9a44,{sides:10})}
   iron.lathe(x-.05,n+.02,[[0,y+.87],[.17,y+.88],[.2,y+.96],[.15,y+1.08],[.08,y+1.12],[.03,y+1.14],[.035,y+1.17],[0,y+1.18]],0x9a4f35,16);iron.tube([at(x-.2,n+.02,y+.96),at(x-.3,n+.02,y+1.04),at(x-.36,n+.02,y+1.1)],.022,0x9a4f35,{sides:6})
   iron.tube([at(x+.15,n-.12,y+.86),at(x+.15,n-.12,y+2.1),at(x+.30,n-.12,y+2.5)],.075,0x473d38,{turn:.2,sides:10});iron.lathe(x+.30,n-.12,[[.15,y+2.58],[.13,y+2.63],[0,y+2.72]],0x473d38,12)
}
function pole(k:Kit,x:number,n:number,h:number){const y=roofY(n);k.log([at(x,n,y-.1),at(x+.05,n,y+h*.5),at(x,n,y+h)],.09,.055,0x7a5636,8);k.wood.lash(at(x,n,y+h-.2),.06,.02,3);k.zinc.point(at(x,n,y),new T.Color(zincInk));k.arc(k.zinc,x,n,[[.26,y-.14],[.2,y+.06],[.10,y+.2]],0,TAU,zincPale,12)}
// A window like an eye that has just woken up.
function eyelid(k:Kit,x:number,n:number,y:number,seed:number){
   const {zinc,iron,pane,wood}=k,s=Math.sign(n),q0=Math.abs(n)+1.02,m=18,rows=8,first=zinc.count,c=new T.Color(seed%3?zincPale:patina),R=1.42
   // The hood comes out of the slope, and is widest at the front.
   for(let j=0;j<=rows;j++)for(let i=0;i<=m;i++){
      const f=j/rows,u=i/m*2-1,q=mix(q0+.16,Math.abs(n)-2.5,f),ground=roofY(q),lift=(y+.12-roofY(q0))*(1-smooth(0,1,f)*.98)*Math.pow(Math.cos(u*Math.PI/2),.72)
      zinc.point(at(x+u*R*(1-.12*f),s*q,ground+lift+(Math.abs(u)>.98?-.05:0)),c,i,f,1,0,0)
   }
   zinc.join(first,m,rows)
   const rim=Array.from({length:15},(_,i)=>{const u=i/14*2-1;return hoop(at(x+u*R,s*(q0+.16),roofY(q0)+(y+.12-roofY(q0))*Math.pow(Math.cos(u*Math.PI/2),.72)-.02),.075,.09)})
   sweep(wood,rim,new T.Color(0x3f7f78),{sides:8,divisions:28,length:1})
   // The wall below it, the round frame, and the pane.
   const cy=roofY(q0)+(y-roofY(q0))*.50,rr=.56,w=k.enamel,e=w.count;w.point(at(x,s*q0,cy),ink(0xe3d4b0),0,0,1)
   for(let i=0;i<=20;i++){const u=i/20*2-1;w.point(at(x+u*R*.98,s*q0,roofY(q0)-.1+(y+.12-roofY(q0))*Math.pow(Math.cos(u*Math.PI/2),.72)),ink(0xe3d4b0),u,1,1)}
   for(let i=0;i<20;i++)w.triangle(e,e+1+i,e+2+i)
   const ringed:V[]=[];for(let i=0;i<=22;i++){const g=i/22*TAU;ringed.push(at(x+Math.sin(g)*rr,s*(q0+.05),cy+Math.cos(g)*rr))}
   sweep(wood,ringed.map(p=>hoop(p,.075)),new T.Color(0x8a5f38),{sides:8,divisions:44,length:1})
   for(const g of [0,Math.PI/2])iron.beam(at(x+Math.sin(g)*rr,s*(q0+.055),cy+Math.cos(g)*rr),at(x-Math.sin(g)*rr,s*(q0+.055),cy-Math.cos(g)*rr),.035,.035,dark)
   for(let i=0;i<4;i++){const h=pane.count,id=k.dice(),g0=i*Math.PI/2;pane.point(at(x,s*(q0+.03),cy),ink(0xffffff),0,0,id,10,0);for(let j=0;j<=5;j++){const g=g0+j/5*Math.PI/2;pane.point(at(x+Math.sin(g)*rr,s*(q0+.03),cy+Math.cos(g)*rr),ink(0xffffff),0,0,id,10,0)}for(let j=0;j<5;j++)pane.triangle(h,h+1+j,h+2+j)}
   // A box of flowers on the sill.
   k.log([at(x-.6,s*(q0+.2),cy-.70),at(x+.6,s*(q0+.2),cy-.70)],.13,.13,0x8a5f38);for(let i=0;i<4;i++)k.tuft(at(x-.45+i*.3,s*(q0+.2),cy-.62),.3,6,[0xe8604a,0xf0c24a,0xf2ead2][(i+seed)%3])
}
// A round mouth in the roof, with a lattice of brass one can stand on.
function mouth(k:Kit,x:number,n:number,r:number){
   const {brick,brass:b}=k,y=roofY(n),tilt=(q:number)=>y-(Math.abs(n+q)-Math.abs(n))*pitch
   const ringAt=(rr:number,h:number,w:number,tone:number,d:typeof brick,sides=8)=>sweep(d,Array.from({length:25},(_,i)=>{const g=i/24*TAU;return hoop(at(x+Math.sin(g)*rr,n+Math.cos(g)*rr,tilt(Math.cos(g)*rr)+h),w)}),new T.Color(tone),{sides,divisions:48,length:1})
   ringAt(r+.16,.03,.15,0xa9694c,brick);ringAt(r+.02,.10,.055,brass,b)
   for(let i=-4;i<=4;i++){const u=i/4.6*r,l=Math.sqrt(r*r-u*u);for(const along of [true,false]){const p=(v:number)=>along?at(x+u,n+v,tilt(v)+.055):at(x+v,n+u,tilt(u)+.055);b.tube([p(-l),p(0),p(l)],.032,i%2?0xb08a3c:0x8f7030,{turn:.05,sides:6})}}
   const c=k.iron.count;k.iron.point(at(x,n,y-.05),ink(0x1a1412),0,0,.5);for(let i=0;i<=24;i++){const g=i/24*TAU;k.iron.point(at(x+Math.sin(g)*r,n+Math.cos(g)*r,tilt(Math.cos(g)*r)-.03),ink(0x2a1d18),0,0,.5)}for(let i=0;i<24;i++)k.iron.triangle(c,c+1+i,c+2+i)
}
// The big ones have a curb of brick, and leaves that open like a flower. The
// leaves are drawn elsewhere, for they move.
function big(k:Kit,x:number,n:number){
   const {brick,brass:b}=k,y=roofY(n),tilt=(q:number)=>y-(Math.abs(n+q)-Math.abs(n))*pitch
   for(const [rr,h,w,tone,d] of [[2.12,.05,.20,0xa9694c,brick],[1.98,.20,.07,brass,b]] as const)sweep(d,Array.from({length:29},(_,i)=>{const g=i/28*TAU;return hoop(at(x+Math.sin(g)*rr,n+Math.cos(g)*rr,tilt(Math.cos(g)*rr)+h),w)}),new T.Color(tone),{sides:9,divisions:56,length:1})
   const c=k.iron.count;k.iron.point(at(x,n,y-.05),ink(0x150f0e),0,0,.5);for(let i=0;i<=24;i++){const g=i/24*TAU;k.iron.point(at(x+Math.sin(g)*2,n+Math.cos(g)*2,tilt(Math.cos(g)*2)-.03),ink(0x2a1d18),0,0,.5)}for(let i=0;i<24;i++)k.iron.triangle(c,c+1+i,c+2+i)
}
// A pot of clay with a hat of zinc on three wires.
function pot(k:Kit,x:number,n:number,h:number,i:number){
   const y=roofY(n),t=y+.7+h
   k.brick.lathe(x,n,[[.42,y-.5],[.40,y+.35],[.46,y+.4],[.44,y+.5],[.30,y+.62],[.26,t-.25],[.33,t-.18],[.34,t-.04],[.26,t],[.2,t-.1]],i%2?0xb0664a:0x9a5a44,16)
   for(let j=0;j<3;j++){const g=j/3*TAU+i;k.iron.tube([at(x+Math.sin(g)*.24,n+Math.cos(g)*.24,t-.05),at(x+Math.sin(g)*.27,n+Math.cos(g)*.27,t+.3)],.018,dark,{sides:5})}
   k.zinc.point(at(x,n,t),new T.Color(zincInk));k.arc(k.zinc,x,n,i%2?[[.42,t+.26],[.36,t+.34],[.16,t+.52],[0,t+.62]]:[[.40,t+.24],[.44,t+.30],[.30,t+.44],[.0,t+.47]],0,TAU,i%3?patina:zincPale,14)
}
// A weathercock, or whatever they had: a fish, and a banana with wings.
function vane(k:Kit,p:V,which:1|2){
   const {iron,brass:b}=k,x=p.x,n=-p.z,y=p.y
   k.brick.lathe(x,n,[[.5,y-.2],[.55,y+.2],[.36,y+.4],[.30,y+.8],[.4,y+.95],[.36,y+1.1],[0,y+1.2]],stone,18)
   iron.drum(at(x,n,y+1.1),at(x,n,y+3.6),.05,dark,{sides:8,top:.03});for(const [yy,r] of [[1.9,.13],[3.3,.09]] as const)b.lathe(x,n,[[0,y+yy-r],[r*.8,y+yy-r*.6],[r,y+yy],[r*.8,y+yy+r*.6],[0,y+yy+r]],brass,14)
   for(let i=0;i<4;i++){const g=i*Math.PI/2;iron.tube([at(x,n,y+2.3),at(x+Math.sin(g)*.6,n+Math.cos(g)*.6,y+2.3)],.02,dark,{sides:5});b.lathe(x+Math.sin(g)*.62,n+Math.cos(g)*.62,[[0,y+2.22],[.07,y+2.3],[0,y+2.38]],brass,8)}
   const d=k.brass,o=(u:number,h:number)=>new V(x+u*.3,y+3.55+h,p.z+u)
   if(which===1){sweep(d,[hoop(o(-.8,.1),.02),hoop(o(-.55,.16),.12,.05),hoop(o(-.1,.2),.24,.07),hoop(o(.35,.16),.16,.05),hoop(o(.55,.12),.05,.03),hoop(o(.8,.14),.22,.02)],new T.Color(brass),{sides:10,divisions:16})}
   else{sweep(d,[hoop(o(-.75,.42),.03),hoop(o(-.5,.18),.11),hoop(o(0,.04),.16),hoop(o(.5,.18),.11),hoop(o(.75,.42),.04)],new T.Color(0xd9a63c),{sides:10,divisions:16});for(const s of [-1,1])sweep(d,[hoop(o(0,.12).add(new V(s*.04,0,0)),.03,.1),hoop(o(.1,.42).add(new V(s*.4,0,0)),.02,.14),hoop(o(.3,.5).add(new V(s*.8,0,0)),.01,.03)],new T.Color(0xe9dcb8),{sides:7,divisions:8})}
}
void eave
