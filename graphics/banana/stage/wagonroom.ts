import * as T from 'three'
import {V,TAU,mix} from '../../src/math'
import {sheet} from '../../src/art/cloth'
import {ring as hoop,sweep} from '../../src/art/sweep'
import type {Kit} from './kit'
import {flatOn,mark} from './labels'
import {at,brass,cream,dark,ink} from './smith'
import {wagon} from './roofs'

// Where the night watchman lives: a bed under the round window with a quilt
// that somebody sewed for him, a stove hardly bigger than a kettle, a shelf
// with four books, and on the wall the stars that he keeps an eye on.
const honey=0xa8743c,walnut=0x6f4a2c,red=0xb5452f,sun=0xe3b04b,oak=0x94683c
export function wagonRoom(k:Kit){
   const {wood,enamel:e,iron,brass:b,cloth}=k,w=wagon,Y=w.y,west=w.x0+.12,east=w.x1-.12,back=w.n1-.12
   const tint=(c:number,v=1)=>new T.Color(c).multiplyScalar(v)
   // Boards up to the window sills, with a rail on top of them.
   const wainscot=(a:V,z:V,out:V)=>{
      const long=a.distanceTo(z),m=Math.round(long/.27),half=long/m/2-.006,side=Math.abs(out.x)>.5
      for(let i=0;i<m;i++){const p=a.clone().lerp(z,(i+.5)/m).addScaledVector(out,.024);wood.beam(p,p.clone().setY(Y+.84),side?.026:half,side?half:.026,oak,0,1)}
      for(const [y,h] of [[.05,.07],[.83,.05]] as const)k.log([a.clone().addScaledVector(out,.05).add(new V(0,y,0)),z.clone().addScaledVector(out,.05).add(new V(0,y,0))],h,h,y<.1?walnut:honey,8)
   }
   wainscot(at(west,w.n0+.2,Y),at(west,back,Y),new V(1,0,0));wainscot(at(east,back,Y),at(east,w.n0+.2,Y),new V(-1,0,0));wainscot(at(west,back,Y),at(east,back,Y),new V(0,0,1))
   for(const x of [west+.04,east-.04])k.log([at(x,back-.04,Y),at(x,back-.04,w.wall-.02)],.075,.07,walnut,8)
   // A painted board between the wall and the roof, so that no wind comes in.
   for(const x of [w.x0+.02,w.x1-.02])e.box(x-.03,x+.03,w.n0+.1,w.n1-.1,w.wall-.02,w.wall+.36,0xd9c08a,{soft:.02})
   // Hoops of ash carry the roof.
   for(const n of [-21.4,-20,-18.6,-17.2]){const m=11;sweep(wood,Array.from({length:m},(_,i)=>{const u=i/(m-1)*2-1;return hoop(at((w.x0+w.x1)/2+u*(w.x1-w.x0)*.475,n,w.wall-.20+(w.top-w.wall+.35)*Math.sqrt(1-u*u*.92)),.045,.05)}),tint(honey),{sides:7,divisions:26,length:1})}
   // ------------------------------------------------------------------ the bed
   {
      const x0=west+.06,x1=x0+1.18,foot=-18.95,head=back-.08,mid=(x0+x1)/2
      for(const [n,h] of [[foot,.72],[head,1.05]] as const){
         for(const x of [x0+.03,x1-.03]){k.log([at(x,n,Y),at(x,n,Y+h)],.055,.05,walnut,9);b.lathe(x,n,[[.035,Y+h-.01],[.068,Y+h+.05],[.05,Y+h+.11],[0,Y+h+.13]],brass,12)}
         const l=Array.from({length:9},(_,i)=>{const u=i/8*2-1;return hoop(at(mid+u*(x1-x0-.06)/2,n,Y+h-.16+.17*(1-u*u)),.045,.05)});sweep(wood,l,tint(honey),{sides:8,divisions:18,length:1})
         for(let i=0;i<5;i++){const u=(i-2)/3;k.log([at(mid+u*.5,n,Y+.30),at(mid+u*.5,n,Y+h-.14+.15*(1-u*u))],.024,.024,honey,7)}
      }
      for(const x of [x0+.03,x1-.03])k.log([at(x,foot,Y+.28),at(x,head,Y+.28)],.06,.06,walnut,8)
      // Mattress and pillow are swept as fat rolls, so nothing on them is flat.
      sweep(cloth,[hoop(at(mid,foot+.07,Y+.40),.07,.42),hoop(at(mid,foot+.14,Y+.41),.125,.53),hoop(at(mid,(foot+head)/2,Y+.41),.13,.55),hoop(at(mid,head-.14,Y+.41),.125,.53),hoop(at(mid,head-.06,Y+.40),.07,.42)],tint(0xe8dcc0),{sides:20,divisions:18,level:true})
      sweep(cloth,[hoop(at(mid-.42,head-.36,Y+.60),.03,.11),hoop(at(mid-.34,head-.36,Y+.61),.085,.18),hoop(at(mid,head-.35,Y+.605),.105,.205),hoop(at(mid+.34,head-.36,Y+.61),.085,.18),hoop(at(mid+.42,head-.36,Y+.60),.03,.11)],tint(0xf2e9d2),{sides:16,divisions:20,level:true})
      // The quilt hangs over the side in folds, and is turned back at the top.
      const inks=[0xb9452f,0xe6c98e,0x37736c,0xd9a03a,0x5d86a0,0xc9734a] as const,half=.60
      const lie=(u:number,v:number)=>{
         const s=(u*2-1)*.98,flat=Math.min(1,Math.abs(s)/.62),over=Math.max(0,(Math.abs(s)-.62)/.36),n=mix(head-.62,foot+.09,v)
         const x=mid+Math.sign(s)*(half*flat*.99+.045*over*(1+Math.sin(v*31+s*3)*.6)),y=Y+.545+.022*Math.sin(u*9+v*4)*Math.sin(v*13)-.05*flat**6-.30*over*(1+.10*Math.sin(v*31))
         return at(x,n,y)
      }
      // Seven patches across and nine along, each with its own corner points, or
      // the colours would run into one another.
      const A=7,B=9,m=6
      for(let j=0;j<B;j++)for(let i=0;i<A;i++){
         const c=tint(inks[(i*2+j*3+(i*j)%2)%6]),z=tint(inks[(i*5+j*2+1)%6]).lerp(tint(cream),.35)
         sheet(cloth,(u,v)=>lie((i+u)/A,(j+v)/B),(u,v)=>{const a=Math.abs(u-.5),d=Math.abs(v-.5);return a>.42||d>.42?c.clone().multiplyScalar(.72):(i+j)%2&&a+d<.27?z:c},()=>0,{across:m,down:m,piece:i+j*A,shade:(u,v)=>.80+.20*Math.min(1,8*Math.min(u,1-u,v,1-v))})
      }
      sweep(cloth,Array.from({length:11},(_,i)=>{const s=(i/10*2-1);return hoop(at(mid+s*(half+.03),head-.62,Y+.575-.05*Math.abs(s)**6-(Math.abs(s)>.99?.12:0)),.034,.07)}),tint(cream),{sides:8,divisions:26,level:true})
   }
   // ---------------------------------------------------------------- the stove
   {
      const x=75.7,n=-17.6,coal=0x4c4440
      for(let i=0;i<3;i++){const g=i/3*TAU+.5;iron.tube([at(x+Math.sin(g)*.15,n+Math.cos(g)*.15,Y+.20),at(x+Math.sin(g)*.24,n+Math.cos(g)*.24,Y+.10),at(x+Math.sin(g)*.27,n+Math.cos(g)*.27,Y)],.030,dark,{turn:.08,sides:7})}
      iron.lathe(x,n,[[0,Y+.13],[.16,Y+.14],[.22,Y+.19],[.255,Y+.34],[.265,Y+.52],[.24,Y+.70],[.19,Y+.80],[.235,Y+.82],[.235,Y+.86],[.12,Y+.90],[.10,Y+.94]],coal,26)
      iron.tube([at(x,n,Y+.88),at(x,n,w.wall+.05)],.082,coal,{sides:12});for(const y of [1.25,1.8])iron.lathe(x,n,[[.082,Y+y-.03],[.105,Y+y-.02],[.105,Y+y+.02],[.082,Y+y+.03]],coal,14)
      for(const y of [.36,.68])b.lathe(x,n,[[.255,Y+y-.018],[.278,Y+y-.012],[.278,Y+y+.012],[.255,Y+y+.018]],brass,26)
      // Its little door looks into the room, and behind the bars there is fire.
      const o=new V(-.70,0,.71).normalize(),side=new V(o.z,0,-o.x),c=at(x,n,Y+.52).addScaledVector(o,.262)
      iron.drum(c.clone().addScaledVector(o,-.06),c.clone().addScaledVector(o,.02),.135,dark,{sides:20});k.bulb.drum(c.clone().addScaledVector(o,.0),c.clone().addScaledVector(o,.026),.105,0xff8a30,{sides:18})
      for(let i=-1;i<=1;i++)iron.tube([c.clone().addScaledVector(side,i*.055).addScaledVector(o,.036).add(new V(0,-.115,0)),c.clone().addScaledVector(side,i*.055).addScaledVector(o,.036).add(new V(0,.115,0))],.011,dark,{sides:6})
      // A kettle that is never quite cold, and wood for the night.
      const kx=x-.02,kn=n-.02;b.lathe(kx-.12,kn,[[0,Y+.865],[.10,Y+.87],[.125,Y+.92],[.105,Y+1.0],[.05,Y+1.045],[.055,Y+1.06],[.02,Y+1.075],[.025,Y+1.095],[0,Y+1.105]],0xb8683a,16)
      b.tube([at(kx-.22,kn,Y+.93),at(kx-.30,kn,Y+.97),at(kx-.32,kn,Y+1.03)],.018,0xb8683a,{turn:.03,sides:7});iron.tube([at(kx-.22,kn,Y+1.0),at(kx-.20,kn,Y+1.14),at(kx-.04,kn,Y+1.14),at(kx-.02,kn,Y+1.0)],.012,dark,{turn:.05,sides:6})
      for(let i=0;i<6;i++){const q=[[0,0],[1,0],[2,0],[.5,1],[1.5,1],[1,2]][i];const p=at(76.02,-18.32-q[0]*.17,Y+.08+q[1]*.145);k.log([p.clone().add(new V(-.24,0,0)),p.clone().add(new V(.12,0,0))],.082,.078,0x8a6440,9);sweep(wood,[hoop(p.clone().add(new V(-.236,0,0)),.066),hoop(p.clone().add(new V(-.246,0,0)),.062)],tint(0xd9b479),{sides:10})}
   }
   // ------------------------------------------------- the shelf and the window
   {
      const n0=-20.95,n1=-18.75,x=east-.16
      for(const y of [1.02]){k.plank(at(x,n0+.55,Y+y),at(x,n1-.45,Y+y),.30,.045,honey);for(const n of [n0+.75,n1-.65])k.log([at(east-.03,n,Y+y-.24),at(x-.02,n,Y+y-.03)],.028,.024,walnut,7)}
      let n=n0+.68;for(let i=0;i<4;i++){const t=[.055,.075,.05,.065][i],h=[.27,.31,.25,.29][i],lean=i===3?.10:0;e.solid(at(x,n+t/2+lean*.4,Y+1.045+h/2),new V(0,-lean,-1).normalize(),new V(0,1,-lean).normalize(),new V(1,0,0),t/2,h/2,.105,tint([red,0x3f6f8f,sun,0x5f7f4a][i]),{soft:.014});n+=t+.012}
      b.lathe(x,n1-.72,[[0,Y+1.045],[.075,Y+1.05],[.085,Y+1.12],[.07,Y+1.2],[.075,Y+1.215]],0x5f8fa0,14);for(let i=0;i<4;i++)k.tuft(at(x,n1-.72,Y+1.19),.20,5,[0x7f9a48,0xf0c24a,0x6f8a40,0xe8604a][i])
   }
   // ------------------------------------------- the stars, on a sheet of blue
   {
      const c=at(74.35,back-.045,Y+1.52),a=.62,h=.40
      sheet(cloth,(u,v)=>c.clone().add(new V((u*2-1)*a,h*(1-2*v)+.012*Math.sin(u*8),.012+.018*Math.sin(u*7+v*3)**2)),(_,v)=>tint(0x2f4a72).lerp(tint(0x4a6f94),v*.7),()=>0,{across:16,down:10})
      for(const s of [-1,1])k.log([c.clone().add(new V(-a-.06,s*(h+.01),.03)),c.clone().add(new V(a+.06,s*(h+.01),.03))],.026,.026,honey,8)
      const stars:[number,number,number][]=[[-.46,.10,.045],[-.30,.22,.035],[-.12,.16,.04],[.03,.02,.05],[.05,-.17,.035],[.26,-.22,.045],[.34,-.03,.035],[.46,.24,.05]]
      stars.forEach(([x,y,s],i)=>{mark(e,2,flatOn(c.clone().add(new V(x,y,.035)),new V(1,0,0),new V(0,1,0),new V(0,0,1)),s*1.25,0xf4e2a0,0xf4e2a0);if(i&&i<7)wood.cord(c.clone().add(new V(stars[i-1][0],stars[i-1][1],.034)),c.clone().add(new V(x,y,.034)),.0045,0xd8d2b0,0)})
   }
   // A rug of plaited rags, round and round, and a stool to sit on at the stove.
   {
      const c=at(74,-20.15,Y+.040),inks=[red,0xf0dcae,0x3f7f78,sun,0xc9553c,0xe8dcc0,0x5f8f86]
      for(let j=0;j<7;j++){const rr=.10+j*.115,m=22+j*3;sweep(cloth,Array.from({length:m+1},(_,i)=>{const g=i/m*TAU;return hoop(c.clone().add(new V(Math.sin(g)*rr*1.12,.012+.004*Math.sin(g*(9+j*4)),Math.cos(g)*rr)),.022,.060)}),tint(inks[j],1),{sides:7,divisions:m*2,level:true,close:false})}
      const s=at(75.45,-19.15,Y);for(let i=0;i<3;i++){const g=i/3*TAU+.3;k.log([s.clone().add(new V(Math.sin(g)*.21,0,Math.cos(g)*.21)),s.clone().add(new V(Math.sin(g)*.10,.40,Math.cos(g)*.10))],.032,.028,walnut,7)}
      k.arc(wood,s.x,-s.z,[[0,Y+.38],[.17,Y+.385],[.205,Y+.41],[.205,Y+.44],[.17,Y+.462],[0,Y+.455]],0,TAU,honey,18)
      // His coat on a peg by the door, and the lantern he goes round with.
      const p=at(west+.05,-21.75,Y+1.55);k.log([p,p.clone().add(new V(.14,.04,0))],.022,.02,honey,7)
      sweep(cloth,[hoop(p.clone().add(new V(.10,.0,0)),.035,.05),hoop(p.clone().add(new V(.10,-.10,0)),.075,.19),hoop(p.clone().add(new V(.10,-.45,0)),.085,.21),hoop(p.clone().add(new V(.11,-.92,.01)),.10,.27),hoop(p.clone().add(new V(.11,-.96,.01)),.07,.23)],tint(0x3a5170),{sides:20,divisions:18,initial:new V(1,0,0),ribs:(g,t)=>1+.10*t*Math.sin(g*7)})
      void ink
   }
}
