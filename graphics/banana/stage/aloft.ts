import * as T from 'three'
import {V,TAU,clamp,mix,smooth} from '../../src/math'
import {pennants,sheet} from '../../src/art/cloth'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {Kit,patina,straw,zincInk,zincPale} from './kit'
import {flatOn,mark} from './labels'
import {at,brass,copper,cream,dark,gear,ink,steel,stone} from './smith'
import {backAt} from './emblem'
import {balcony,car,dovecote,east,eave,flues,hub,palms,roofY,stacks,starDeck,stays,tank,wagon,west,whistleDeck} from './roofs'
import {lights} from './zinc'

// What stands on the roof of the hall, and higher. A house of glass, a house
// for pigeons, a wagon that nobody can explain, a tank, a mast, and the
// galleries round the chimneys.
const teal=0x3f7f78,honey=0xa8743c,walnut=0x6f4a2c,red=0xb5452f,sun=0xe3b04b,plaster=0xe6d6b2
const on=(o:{x:number;n:number},g:number,r:number,y:number)=>at(o.x+Math.sin(g)*r,o.n+Math.cos(g)*r,y)
export function aloft(k:Kit){glasshouse(k);pigeons(k);watch(k);barrel(k);mast(k);galleries(k)}

// ------------------------------------------------------------- the glass house
// How wide it is, by height: straight at first, then round, then to a point.
const bulb:[number,number][]=[[palms.r,palms.y+.62],[palms.r+.02,57],[palms.r+.10,palms.wall],[palms.r+.16,59.2],[palms.r-.10,60.2],[palms.r-.95,61.4],[palms.r-2.25,62.4],[palms.r-3.75,63.1],[palms.r-4.75,63.7],[.32,64.7]]
const bulbAt=(f:number)=>{const c=f*(bulb.length-1),i=Math.min(bulb.length-2,Math.floor(c)),t=c-i;return [mix(bulb[i][0],bulb[i+1][0],t),mix(bulb[i][1],bulb[i+1][1],t)] as const}
function glasshouse(k:Kit){
   const {glass,zinc,brick,wood,brass:b,dice:r}=k,P=palms,ribs=16,step=TAU/ribs,door=.23
   // A wall to sit on, with a gap where the door is.
   k.arc(brick,P.x,P.n,[[P.r+.30,48],[P.r+.24,P.y+.3],[P.r+.24,P.y+.42]],door,TAU-door,0x8f4d38,56);k.arc(brick,P.x,P.n,[[P.r+.30,48],[P.r+.24,P.y-.04]],-door,door,0x8f4d38,6);k.arc(brick,P.x,P.n,[[P.r-.24,P.y+.42],[P.r-.24,P.y]],door,TAU-door,0x8f4d38,56)
   k.round(brick,P.x,P.n,P.y+.52,P.r,.30,0xc4b08c,door,TAU-door,.13)
   // Tiles on the floor, in rings.
   for(let j=0;j<7;j++){const a=.05+j*(P.r-.26)/7,e=a+(P.r-.26)/7-.03,m=Math.max(6,Math.round(a*7));for(let i=0;i<m;i++){const g0=(i+.03+(j%2)*.5)/m*TAU,g1=(i+.97+(j%2)*.5)/m*TAU,c=brick.count,t=ink([0xb9825c,0xa56c4a,0xc99a6e,0x8f5a40][Math.floor(r(0,3.99))]);for(let q=0;q<=2;q++)for(const rr of [a,e])brick.point(on(P,mix(g0,g1,q/2),rr,P.y+.012),t,0,0,1);for(let q=0;q<2;q++)brick.quad(c+2*q,c+2*q+1,c+2*q+3,c+2*q+2)}}
   // Ribs of iron that somebody bent over a fire, painted the green of the sea.
   for(let i=0;i<ribs;i++){
      const g=(i+.5)*step,line=Array.from({length:19},(_,j)=>{const [rr,y]=bulbAt(j/18);return hoop(on(P,g,rr,y),.062-.02*j/18,.075-.03*j/18)})
      sweep(zinc,line,new T.Color(0x4d8579),{sides:8,divisions:26,length:1})
   }
   for(const [f,w,g0] of [[.115,.045,door],[.225,.085,0],[.40,.04,0],[.60,.036,0],[.78,.032,0]] as const){const [rr,y]=bulbAt(f);k.round(zinc,P.x,P.n,y,rr+.01,w,0x4d8579,g0,TAU-g0)}
   // Curls of iron where the wall turns into the dome.
   for(let i=0;i<ribs;i++){const g=(i+.5)*step,[rr,y]=bulbAt(.225),p=(a:number,o:number,h:number)=>on(P,g+a,rr+o,y+h);for(const s of [-1,1])b.tube([p(0,.08,-.62),p(s*.06,.10,-.30),p(s*.13,.10,-.16),p(s*.155,.10,-.26),p(s*.125,.10,-.32)],.022,0x5f9284,{turn:.12,sides:6})}
   // Panes. They follow the bend, three of them from rib to rib.
   const rows=16
   for(let i=0;i<ribs;i++)for(let j=0;j<rows;j++){
      const f0=j/rows,f1=(j+1)/rows,g0=(i-.5)*step,[r0,y0]=bulbAt(f0),[r1,y1]=bulbAt(f1);if(i===0&&y0<P.y+2.7)continue
      const c=glass.count;for(let q=0;q<=3;q++){const g=g0+step*q/3;glass.point(on(P,g,r0-.02,y0),ink(0xffffff),q/3*2,j/2,1,.7,0);glass.point(on(P,g,r1-.02,y1),ink(0xffffff),q/3*2,(j+1)/2,1,.7,0)}
      for(let q=0;q<3;q++)glass.quad(c+2*q,c+2*q+1,c+2*q+3,c+2*q+2)
   }
   // The crown: a pineapple of brass, for luck.
   zinc.point(at(P.x,P.n,64),new T.Color(zincInk));k.arc(zinc,P.x,P.n,[[.95,63.55],[.72,63.95],[.46,64.5],[.30,65.0],[.36,65.1],[.24,65.2]],0,TAU,0x4d8579,20)
   b.lathe(P.x,P.n,[[.16,65.1],[.30,65.3],[.36,65.6],[.30,65.95],[.12,66.15]],brass,14);for(let i=0;i<7;i++)k.leaf(at(P.x,P.n,66.1),i/7*TAU,.34,.42,.07,0x8fa04a,{rows:4,droop:.4})
   // The door: a round arch, and two leaves that have been open for ever.
   const y=P.y,arch=[on(P,-door,P.r,y-.05),on(P,-door,P.r,y+1.7),on(P,-door*.62,P.r+.02,y+2.35),on(P,0,P.r+.04,y+2.62),on(P,door*.62,P.r+.02,y+2.35),on(P,door,P.r,y+1.7),on(P,door,P.r,y-.05)]
   sweep(wood,arch.map(p=>hoop(p,.12)),new T.Color(honey),{sides:9,divisions:36,length:1});k.log([on(P,-door,P.r+.05,y-.02),on(P,door,P.r+.05,y-.02)],.10,.10,walnut)
   for(const s of [-1,1]){
      const h=on(P,s*door,P.r+.06,y),e=on(P,s*(door+.24),P.r+.80,y),q=(f:number,v:number)=>h.clone().lerp(e,f).setY(y+v)
      sweep(wood,[q(.02,.06),q(.02,1.75),q(.35,2.2),q(.75,2.3),q(.98,2.1),q(.98,.06)].map(p=>hoop(p,.055)),new T.Color(teal),{sides:7,divisions:24,length:1});k.log([q(.02,.75),q(.98,.75)],.05,.05,teal,7)
      const c=glass.count;for(const [f,v] of [[.05,.8],[.95,.8],[.95,2.05],[.6,2.25],[.05,1.75]] as const)glass.point(q(f,v),ink(0xffffff),f,v,1,.7,0);for(let i=1;i<4;i++)glass.triangle(c,c+i,c+i+1)
      k.enamel.solid(q(.5,.40),e.clone().sub(h).normalize(),new V(0,1,0),new V().crossVectors(e.clone().sub(h).normalize(),new V(0,1,0)),h.distanceTo(e)*.44,.32,.03,0x58958b)
   }
   // The old vine in the middle. Three stems have grown round one another, and
   // where it forks it carries the lamp that somebody hung there.
   for(let i=0;i<4;i++){const l:V[]=[];for(let j=0;j<=10;j++){const f=j/10,g=i*TAU/4+f*5.2;l.push(at(P.x+Math.sin(g)*mix(.40,.16,f)*(j?1:1.5),P.n+Math.cos(g)*mix(.40,.16,f)*(j?1:1.5),mix(P.y-.05,60.9,f)))}k.vines.stem(l,{r0:.20,r1:.09,sides:8,steps:4,ink:i%2?0x6f7a44:0x7b6a45,leaves:10,leafSize:1.5,seed:41+i})}
   // Green things all along the wall, in a bed behind a kerb.
   k.round(brick,P.x,P.n,P.y+.10,P.r-.92,.10,0xb0664a,door+.17,TAU-door-.17,.14)
   k.arc(k.broad,P.x,P.n,[[P.r-.94,P.y+.12],[P.r-.6,P.y+.2],[P.r-.25,P.y+.16]],door+.15,TAU-door-.15,0x4b3a26,40)
   for(let i=0;i<13;i++){
      const g=mix(door+.32,TAU-door-.32,(i+.5)/13),p=on(P,g,P.r-.62,P.y+.14),kind=i%3,w=r(.8,1.15)
      if(kind===0){const top=p.clone().add(new V(-Math.sin(g)*.16,1.35*w,Math.cos(g)*.16));k.log([p,p.clone().lerp(top,.5),top],.13,.09,0x8b8a48);for(let j=0;j<8;j++)k.leaf(top,j/8*TAU+r(-.2,.2),1.25*w,.62*w,.26*w,0x5f8a35,{torn:1,rows:9,droop:.8})}
      else if(kind===1)for(let j=0;j<12;j++)k.leaf(p,j/12*TAU+r(-.2,.2),r(.7,1.1)*w,r(.5,1)*w,.11*w,j%3?0x6f9a48:0x8fae55,{rows:6,droop:1.1})
      else{for(let j=0;j<6;j++){const a=j/6*TAU+r(-.3,.3),h=r(.7,1.6)*w,s=p.clone().add(new V(Math.sin(a)*.34,h,-Math.cos(a)*.34));k.vines.stem([p,p.clone().lerp(s,.6).add(new V(0,.1,0)),s],{r0:.03,r1:.018,sides:5,ink:0x7f9445,seed:700+i*9+j});k.leaf(s,a,.72*w,.20,.30*w,0x3f7a4a,{rows:7,droop:1})}for(let j=0;j<4;j++)k.tuft(p.clone().add(new V(r(-.3,.3),0,r(-.3,.3))),.42,5,[0xe8604a,0xe88a9a,0xf0c24a][j%3])}
   }
   // Baskets hang from the ribs.
   for(const g of [.9,2.4,3.7,5.3]){const p=on(P,g,3.05,59.9);wood.cord(on(P,g,3.05,62),p,.014,0xb59058,0);k.arc(k.wicker,p.x,-p.z,[[.04,p.y-.42],[.24,p.y-.36],[.34,p.y-.12],[.34,p.y]],0,TAU,0xb98a50,16);for(let j=0;j<9;j++)k.leaf(p.clone().setY(p.y-.04),j/9*TAU+g,r(.45,.75),r(.0,.25),.08,0x7fa54c,{rows:6,droop:2.1})}
   // Ivy has found the way out through a broken pane.
   for(let i=0;i<6;i++){const g=3.5+i*.16,l=[on(P,g,P.r+.12,P.wall+.7),on(P,g+.05,P.r+.24,P.wall-.7),on(P,g-.04,P.r+.20,P.wall-2.1-.3*(i%3)),on(P,g+.06,P.r+.30,P.y+.6)];k.vines.stem(l,{r0:.05,r1:.02,sides:6,leaves:34,leafSize:1.5,seed:300+i})}
   lights(k,on(P,.5,4.2,60),on(P,3.4,4.2,60),.7,7);lights(k,on(P,2.0,4.2,60),on(P,5.1,4.2,60),.7,7)
}

// --------------------------------------------------------------- the pigeons
function pigeons(k:Kit){
   const {wood,enamel:e,shingle,iron,brass:b,dice:r}=k,D=dovecote,R=D.r+.15
   // Four legs, crooked like those of a heron.
   for(let i=0;i<4;i++){
      const g=Math.PI/4+i*Math.PI/2,f=(q:number)=>on(D,g,2.7*q,0)
      const p=f(1.12),foot=roofY(-p.z)-.1;k.log([p.setY(foot),f(1.0).setY(mix(foot,D.y,.4)),f(.96).setY(mix(foot,D.y,.75)),f(1.02).setY(D.y-.34)],.27,.19,0x7a5636,10)
      wood.lash(f(1.0).setY(D.y-.9),.21,.035,4)
      const q=on(D,g+Math.PI/4,1.75,D.y-.5);k.log([f(.98).setY(D.y-2.6),f(.9).lerp(q,.5).setY(D.y-1.3),q],.10,.085,0x8a6440,8)
      const o=on(D,g+Math.PI/2,2.7,0);k.log([f(.97).setY(D.y-2.7),f(.9).lerp(o,.5).multiplyScalar(1).setY(D.y-2.5),o.setY(D.y-2.7)],.075,.075,0x8a6440,8)
   }
   for(let i=0;i<4;i++){const g=i*Math.PI/2;k.log([on(D,g-.9,3.4,D.y-.3),on(D,g,2.05,D.y-.3),on(D,g+.9,3.4,D.y-.3)],.12,.12,walnut)}
   k.floor(D.x,D.n,R+.18,D.y,0x9a7448,D.hole,'x');k.round(wood,D.x,D.n,D.y-.05,D.hole+.03,.10,honey);k.round(wood,D.x,D.n,D.y-.06,R+.2,.10,walnut)
   // The wall: plaster outside, plaster inside, and three rows of holes with a
   // perch before each. Some of them are painted on. The pigeons know which.
   const wall=(rr:number,tone:number)=>k.arc(e,D.x,D.n,Array.from({length:7},(_,j)=>[rr+.05*Math.sin(j*1.9),mix(D.y,D.wall+.12,j/6)] as [number,number]),0,TAU,tone,48,{ao:f=>.72+.28*Math.min(1,f*4)*Math.min(1,(1-f)*5)})
   wall(R,plaster);wall(R-.32,0xd8c49a)
   k.arc(e,D.x,D.n,[[R+.02,D.y],[R+.04,D.y+.85]],0,TAU,0x8fb0a2,48)
   for(let i=0;i<8;i++){const g=(i+.5)/8*TAU;k.log([on(D,g,R+.03,D.y),on(D,g+.02,R+.07,D.y+2.1),on(D,g,R+.02,D.wall+.2)],.11,.10,walnut)}
   for(const y of [D.y+.88,D.wall+.02])k.round(wood,D.x,D.n,y,R+.03,.09,walnut)
   const hole=(g:number,y:number,rr:number,out:number,size=.17)=>{
      const c=e.count,side=new V(Math.cos(g),0,Math.sin(g)),p=on(D,g,rr+out*.02,y);e.point(p,ink(0x1c1512),0,0,.5);for(let i=0;i<=12;i++){const f=i/12*Math.PI*1.25-Math.PI*.125,u=i===0?-1:i===12?1:-Math.cos(f),v=i===0||i===12?-.9:Math.sin(f);e.point(p.clone().addScaledVector(side,u*size).setY(y+v*size*1.15),ink(0x2a1f1a),0,0,.6)}
      for(let i=0;i<12;i++)e.triangle(c,c+1+i,c+2+i)
      const l=Array.from({length:9},(_,i)=>{const f=i/8*Math.PI;return hoop(p.clone().addScaledVector(side,-Math.cos(f)*(size+.03)).setY(y+Math.sin(f)*size*1.15+.0),.032)});sweep(wood,[hoop(l[0].point.clone().setY(y-size),.032),...l,hoop(l[8].point.clone().setY(y-size),.032)],new T.Color(honey),{sides:6,divisions:14,length:1})
      if(out>0){k.log([p.clone().addScaledVector(side,-.24).setY(y-size-.03),p.clone().addScaledVector(side,.24).setY(y-size-.03)],.035,.035,honey,6);k.log([on(D,g,rr-.05,y-size-.12),on(D,g,rr+.34,y-size-.12)],.024,.02,walnut,6)}
   }
   for(let j=0;j<3;j++)for(let i=0;i<16;i++){const g=(i+(j%2)*.5+.25)/16*TAU;if(Math.abs(Math.sin((g-Math.PI/8)*4))<.16)continue;hole(g,D.y+1.35+j*.88,R+.03,1)}
   for(let j=0;j<3;j++)for(let i=0;i<18;i++){const g=(i+(j%2)*.5)/18*TAU;hole(g,D.y+.75+j*1.0,R-.34,-1,.2);if((i*7+j)%3===0)for(let q=0;q<5;q++)k.wood.cord(on(D,g+r(-.05,.05),R-.38,D.y+.58+j),on(D,g+r(-.09,.09),R-.62,D.y+.5+j+r(-.05,.1)),.012,straw,.02)}
   // A roof like the hat of a mushroom, tile over tile.
   const hat:[number,number][]=[[D.r+1.05,D.wall-.12],[D.r+.72,D.wall+.18],[D.r+.1,D.wall+.62],[2.6,D.wall+1.25],[1.7,D.wall+2.05],[1.0,D.wall+2.9],[.45,D.wall+3.75],[.16,D.peak+.35]]
   const c=shingle.count,tone=new T.Color(0x8a5a3e),m=44;let far=0
   for(let j=0;j<hat.length*3-2;j++){const q=j/3,i0=Math.min(hat.length-2,Math.floor(q)),t=q-i0,rr=mix(hat[i0][0],hat[i0+1][0],t),y=mix(hat[i0][1],hat[i0+1][1],t);if(j)far+=.36;for(let i=0;i<=m;i++){const g=i/m*TAU;shingle.point(on(D,g,rr+.06*Math.sin(g*3+1)*(rr>2?1:0),y+.05*Math.sin(g*5)),tone,g*Math.max(1.4,rr)*(rr<1.4?1:1),-far,1,0,0)}}
   shingle.join(c,m,hat.length*3-3)
   k.arc(e,D.x,D.n,[[D.r+1.03,D.wall-.14],[R-.3,D.wall+.1],[1.8,D.wall+1.6],[.2,D.wall+2.7]],0,TAU,0x7a5a3a,28,{ao:()=>.7});k.round(wood,D.x,D.n,D.wall-.12,D.r+1.03,.055,0x9a7046)
   for(let i=0;i<8;i++){const g=i/8*TAU;k.log([on(D,g,R-.4,D.wall-.1),on(D,g,1.7,D.wall+1.35),on(D,g,.1,D.wall+2.5)],.08,.06,walnut,7)}
   // On top a pigeon of tin that turns with the wind, when it feels like it.
   b.lathe(D.x,D.n,[[.2,D.peak+.2],[.26,D.peak+.4],[.1,D.peak+.6],[.05,D.peak+.7],[.05,D.peak+1.5]],brass,12);const o=(u:number,v:number)=>at(D.x+u,D.n+.05,D.peak+1.75+v)
   sweep(b,[hoop(o(-.75,.16),.03,.11),hoop(o(-.4,.06),.12,.10),hoop(o(0,0),.24,.16),hoop(o(.3,.16),.17,.12),hoop(o(.42,.42),.13,.10),hoop(o(.56,.44),.04,.04),hoop(o(.72,.38),.012)],new T.Color(0xd8d6c8),{sides:10,divisions:20})
   // A rope ladder that nobody needs who has a parasol.
   const l=(u:number,y:number)=>on(D,-.9,R+.42,y).add(new V(u*Math.cos(-.9),0,u*Math.sin(-.9))),low=roofY(D.n+2)+.3;for(const u of [-.2,.2])wood.cord(l(u,D.y+1),l(u,low),.022,0xb59058,0);for(let y=low;y<D.y+.9;y+=.36)k.log([l(-.24,y),l(.24,y)],.028,.028,honey,6)
   lights(k,on(D,1.2,2.6,D.wall-.1),on(D,4.4,2.6,D.wall-.1),.5,5);void iron
}

// ------------------------------------------------------------- the night watch
// A wagon on four wheels, on the roof of a factory. It has a bed, a stove and a
// round window to the stars.
function watch(k:Kit){
   const {wood,enamel:e,pane,iron,brass:b}=k,w=wagon,mx=(w.x0+w.x1)/2,mn=(w.n0+w.n1)/2,half=(w.x1-w.x0)/2,Y=w.y
   const vault=(u:number,over=0)=>{const a=clamp(Math.abs(u)),s=Math.sqrt(1-a*a*.92);return w.wall-.12+over+(w.top-w.wall+.35)*s}
   // The body: walls that lean out a little, painted boards with yellow seams.
   for(const s of [-1,1]){
      const x=(y:number)=>mx+s*(half-.02+.10*(y-Y)/2.2),m=12
      for(let i=0;i<m;i++){const n=mix(w.n0+.05,w.n1-.05,(i+.5)/m);wood.beam(at(x(Y-.05),n,Y-.05),at(x(w.wall+.05),n,w.wall+.05),.07,(w.n1-w.n0)/m*.53,i%4===1?0x4f958a:teal,s*0,1)}
      k.log([at(x(Y+.05)+s*.06,w.n0-.05,Y+.05),at(x(Y+.05)+s*.06,w.n1+.05,Y+.05)],.085,.085,sun);k.log([at(x(w.wall)+s*.08,w.n0-.3,w.wall+.04),at(x(w.wall)+s*.08,w.n1+.3,w.wall+.04)],.10,.10,sun)
      // Round windows with shutters like the wings of a butterfly.
      for(const n of [mn+1.45,mn-1.45]){
         const X=x(Y+1.35)+s*.09,o=(g:number,rr:number,q=0)=>at(X+s*q,n+Math.sin(g)*rr,Y+1.35+Math.cos(g)*rr)
         sweep(wood,Array.from({length:19},(_,i)=>hoop(o(i/18*TAU,.44),.06)),new T.Color(sun),{sides:7,divisions:36,length:1})
         const c=pane.count,id=k.dice();pane.point(o(0,0,-.01),ink(0xffffff),0,0,id,10,0);for(let i=0;i<=16;i++)pane.point(o(i/16*TAU,.42,-.01),ink(0xffffff),0,0,id,10,0);for(let i=0;i<16;i++)pane.triangle(c,c+1+i,c+2+i)
         for(const g of [0,Math.PI/2])iron.beam(o(g,.42),o(g+Math.PI,.42),.03,.03,sun)
         for(const q of [-1,1]){const l=e.count,t=ink(red);for(let i=0;i<=10;i++){const f=i/10*Math.PI;e.point(at(X+s*(.03+.12*Math.sin(f)),n+q*(.52+.40*Math.sin(f)),Y+1.35+.46*Math.cos(f)),t,0,0,.9)}for(let i=1;i<10;i++)e.triangle(l,l+i,l+i+1)}
         k.log([at(X+s*.12,n-.55,Y+.78),at(X+s*.12,n+.55,Y+.78)],.12,.12,0x8a5f38);for(let i=0;i<4;i++)k.tuft(at(X+s*.12,n-.4+i*.27,Y+.86),.34,6,[0xf0c24a,0xe8604a,0xf2ead2][i%3])
      }
   }
   // Front and back: a round gable, and in the front a door with an arch.
   for(const [n,s] of [[w.n0+.06,-1],[w.n1-.06,1]] as const){
      const m=20,c=e.count
      for(let i=0;i<=m;i++){const u=i/m*2-1,x=mx+u*(half+.02),lip=s<0&&Math.abs(x-mx)<.92?Y+1.55+.55*Math.sqrt(Math.max(0,1-((x-mx)/.92)**2)):Y-.05;e.point(at(x,n,lip),ink(teal),u,0,.8);e.point(at(x,n,Math.max(lip+.02,vault(u))),ink(0x58a094),u,1,1)}
      for(let i=0;i<m;i++)e.quad(c+2*i,c+2*i+1,c+2*i+3,c+2*i+2)
      sweep(wood,Array.from({length:17},(_,i)=>{const u=i/16*2-1;return hoop(at(mx+u*(half+.18),n+s*.16,vault(u,.04)),.10,.09)}),new T.Color(sun),{sides:8,divisions:34,length:1})
      mark(k.enamel,s<0?2:1,flatOn(at(mx,n+s*.05,vault(0)-.52),new V(-s,0,0),new V(0,1,0),new V(0,0,-s)),s<0?.24:.42,0xf0c24a,0xb5452f)
   }
   sweep(wood,[at(73.1,w.n0,Y),at(73.1,w.n0,Y+1.5),at(73.35,w.n0,Y+1.95),at(74,w.n0,Y+2.14),at(74.65,w.n0,Y+1.95),at(74.9,w.n0,Y+1.5),at(74.9,w.n0,Y)].map(p=>hoop(p,.085)),new T.Color(sun),{sides:8,divisions:30,length:1})
   // The roof is bent out of thin zinc over hoops, and hangs over at the ends.
   {
      const {zinc}=k,c=zinc.count,m=18,q=7,t=new T.Color(patina)
      for(let j=0;j<=q;j++)for(let i=0;i<=m;i++){const u=i/m*2-1,n=mix(w.n0-.55,w.n1+.45,j/q);zinc.point(at(mx+u*(half+.30),n,vault(u,.08)-(Math.abs(u)>.97?.10:0)),t,i,j,1,0,0)}
      zinc.join(c,m,q);for(let j=0;j<=5;j++)sweep(zinc,Array.from({length:13},(_,i)=>{const u=i/12*2-1;return hoop(at(mx+u*(half+.31),mix(w.n0-.55,w.n1+.45,j/5),vault(u,.10)),.045)}),new T.Color(zincPale),{sides:6,divisions:24,length:1})
      const d=e.count;for(let j=0;j<=1;j++)for(let i=0;i<=m;i++){const u=i/m*2-1;e.point(at(mx+u*(half-.02),j?w.n1:w.n0,vault(u,.0)-.05),ink(0xd8c49a),i,j,.75)}e.join(d,m,1)
   }
   // Wheels as high as Vooo, with a block before each.
   for(const x of [w.x0-.24,w.x1+.24])for(const n of [w.n0+1.3,w.n1-1.3]){
      const y=roofY(n),R=.72,c=at(x,n,y+R+.02),p=(g:number,rr:number,o=0)=>c.clone().add(new V(o,Math.cos(g)*rr,Math.sin(g)*rr))
      sweep(wood,Array.from({length:21},(_,i)=>hoop(p(i/20*TAU,R),.075,.085)),new T.Color(red),{sides:8,divisions:40,length:1});for(let i=0;i<10;i++)k.log([p(i/10*TAU,.1),p(i/10*TAU,R*.5),p(i/10*TAU,R-.04)],.034,.04,sun,6)
      b.drum(p(0,0,-.14),p(0,0,.14),.15,brass,{sides:14});k.log([at(x-.2,n+.62,roofY(n+.62)+.07),at(x+.2,n+.62,roofY(n+.62)+.07)],.11,.11,walnut,7)
   }
   k.log([at(w.x0-.2,w.n0+1.3,Y-.42),at(w.x1+.2,w.n0+1.3,Y-.42)],.11,.11,walnut);k.log([at(w.x0-.2,w.n1-1.3,Y-.5),at(w.x1+.2,w.n1-1.3,Y-.5)],.11,.11,walnut);for(const x of [w.x0+.7,w.x1-.7])k.log([at(x,w.n0+.1,Y-.24),at(x,mn,Y-.26),at(x,w.n1-.1,Y-.24)],.13,.13,walnut)
   // Floor, steps, a stove pipe with a bend in it, and a chair for looking up.
   for(let i=0;i<12;i++){const x=mix(w.x0+.05,w.x1-.05,(i+.5)/12);k.plank(at(x,w.n0+.02,Y-.05),at(x,w.n1-.05,Y-.05),(w.x1-w.x0)/12-.015,.1,0xa07a4c)}
   for(let i=0;i<7;i++){const f=(i+.5)/7,n=mix(-26.2,w.n0,f),y=mix(roofY(26.2),Y,f)+.03;k.plank(at(73.1,n,y-.05),at(74.9,n,y-.05),.44,.09,0x8a6338)}for(const x of [73.2,74.8])k.log([at(x,-26.35,roofY(26.35)),at(x,w.n0,Y-.16)],.09,.09,walnut)
   iron.tube([at(75.7,-17.6,w.wall),at(75.7,-17.6,w.top+.9),at(75.95,-17.6,w.top+1.3),at(75.95,-17.6,w.top+1.6)],.11,0x473d38,{turn:.3,sides:10});iron.lathe(75.95,-17.6,[[.26,w.top+1.66],[.2,w.top+1.74],[0,w.top+1.95]],0x473d38,14)
   sheet(k.cloth,(u,v)=>at(mix(71.95,73.2,u),mix(-17,-18.9,v),Y+.52+.05*Math.sin(u*3.1)+.03*Math.sin(v*7)),(u,v)=>new T.Color((Math.floor(u*4)+Math.floor(v*5))%2?0xc9553c:0xf0dcae),()=>0,{across:12,down:15});k.log([at(71.9,-17.9,Y+.24),at(73.2,-17.9,Y+.24)],.24,.24,honey,8);k.log([at(71.9,-18.6,Y+.24),at(73.2,-18.6,Y+.24)],.24,.24,honey,8)
   k.pot(at(73.05,-17.05,Y+.0),.16);void copper;void steel;void cream
   b.lathe(mx,mn,[[0,w.wall+.1],[.10,w.wall+.05],[.16,w.wall-.12],[.04,w.wall-.14]],brass,12);k.bulb.lathe(mx,mn,[[0,w.wall-.40],[.09,w.wall-.34],[.11,w.wall-.22],[.06,w.wall-.13]],0xffcf7a,12);wood.cord(at(mx,mn,w.top),at(mx,mn,w.wall+.08),.015,dark,0)
}

// --------------------------------------------------------------------- the tank
function barrel(k:Kit){
   const {wood,iron,brass:b,brick}=k,t=tank,y0=t.foot,y1=t.y-.10,staves=30
   for(let i=0;i<6;i++){
      const g=(i+.5)*Math.PI/3,p=on(t,g,3.25,0),foot=roofY(-p.z)-.1;k.log([p.setY(foot),on(t,g,3.12,mix(foot,y0,.5)),on(t,g,3,y0-.3)],.25,.2,0x7a5636,10)
      const q=on(t,g+Math.PI/3,3.1,0),f2=roofY(-q.z);k.log([on(t,g,3.18,foot+1.1),on(t,g,3.1,0).lerp(q,.5).setY(mix(foot,y0,.55)),q.clone().setY(y0-.9)],.085,.08,0x8a6440,7);k.log([q.clone().setY(f2+1.1),on(t,g,3.1,0).lerp(q,.5).setY(mix(f2,y0,.52)),on(t,g,3.1,y0-.9)],.085,.08,0x8a6440,7)
      brick.lathe(p.x,-p.z,[[.5,foot-.1],[.48,foot+.28],[.34,foot+.4],[0,foot+.42]],stone,14)
   }
   for(let i=-3;i<=3;i++){const l=Math.sqrt(3.75**2-(i*1.05)**2);k.log([at(t.x+i*1.05,t.n-l,y0-.16),at(t.x+i*1.05,t.n+l,y0-.16)],.15,.15,walnut)}
   // Thirty staves, a little fatter in the middle, and hoops to hold them.
   for(let i=0;i<staves;i++){const g=(i+.5)/staves*TAU,l=[0,.2,.5,.8,1].map(f=>on(t,g,t.r-.17+.17*Math.sin(f*Math.PI),mix(y0,y1,f)));sweep(wood,l.map(p=>hoop(p,.085,t.r*Math.sin(Math.PI/staves)*1.03)),new T.Color(i%5===2?0x8f6a44:0x9e774c).multiplyScalar(k.dice(.84,1.1)),{sides:8,divisions:9,length:1,initial:new V(Math.sin(g),0,-Math.cos(g))})}
   for(const f of [.05,.24,.5,.76,.94])k.round(iron,t.x,t.n,mix(y0,y1,f),t.r-.06+.17*Math.sin(f*Math.PI),.045,0x5d4a40,0,TAU,.085)
   // Three stars, painted on it a long time ago.
   for(const g of [0,2.2,4.3]){const R=t.r+.14,c=on(t,g,R-.02,mix(y0,y1,.52)),x=new V(-Math.cos(g),0,-Math.sin(g));mark(k.enamel,1,flatOn(c,x,new V(0,1,0),new V(Math.sin(g),0,-Math.cos(g))),1.15,0xf0c24a,0x8a5a1c)}
   // The lid, a hatch, and a pipe that drips.
   k.floor(t.x,t.n,t.r-.02,t.y,0xa07a4c);k.round(wood,t.x,t.n,t.y-.03,t.r-.02,.11,walnut)
   for(const [x,n,q] of [[t.x-1.5,t.n-1.6,.55]] as const){k.round(b,x,n,t.y+.03,q,.05,brass);k.arc(wood,x,n,[[0,t.y+.09],[q-.06,t.y+.04]],0,TAU,0x8a5f38,18);b.tube([at(x-.16,n,t.y+.07),at(x-.12,n,t.y+.18),at(x+.12,n,t.y+.18),at(x+.16,n,t.y+.07)],.022,brass,{turn:.06,sides:6})}
   iron.tube([at(t.x+1.1,t.n-3.55,y0+1),at(t.x+1.1,t.n-4.1,y0+1),at(t.x+1.1,t.n-4.1,roofY(t.n-4.1)+.7),at(t.x+1.1,t.n-5.6,roofY(t.n-5.6)+.5),at(t.x+4.9,-3.2+t.n-15,roofY(5.6)+.32)],.15,0x9a4f35,{turn:.5,sides:11})
   iron.tube([at(t.x+1.1,t.n-5.6,roofY(t.n-5.6)+.5),at(102.72,t.n-9,roofY(t.n-9)+.45),at(102.72,2.4,57.1),at(102.72,0,57.35),at(102.72,-2.4,57.1),at(102.72,-12,roofY(12)+.45),at(101.4,-17,roofY(17)+.42),at(96.9,-20.3,roofY(20.3)+.42)],.13,0x9a4f35,{turn:.9,sides:10})
   for(const [x,n] of [[t.x+1.1,t.n-3.8],[t.x+4.7,2],[102.7,0]] as const)void [x,n]
   for(let i=0;i<4;i++){const g=1.9+i*.5;k.vines.stem([on(t,g,t.r+.12,y1),on(t,g+.05,t.r+.24,y1-1.3),on(t,g-.03,t.r+.18,y1-2.6-i*.4)],{r0:.04,r1:.015,sides:5,leaves:24,leafSize:1.5,seed:500+i})}
}

// ------------------------------------------------------------- the banana's mast
function mast(k:Kit){
   const {iron,brass:b,brick}=k,{x,n}=hub,foot=roofY(n),top=backAt(0)-5.35
   brick.lathe(x,n,[[1.5,foot-1],[1.45,foot+.35],[1.25,foot+.5],[1.05,foot+.62],[.9,foot+.7]],stone,24)
   k.log([at(x,n,foot),at(x,n,mix(foot,top,.5)),at(x,n,top)],.52,.40,0x7a5636,14)
   for(const f of [.16,.5,.84])b.lathe(x,n,[[.44,mix(foot,top,f)-.16],[.56,mix(foot,top,f)-.12],[.58,mix(foot,top,f)+.12],[.44,mix(foot,top,f)+.16]],f===.5?dark:brass,18)
   // Four struts, bent like the legs of a chair.
   for(const [u,v] of [[-1,-1],[1,-1],[-1,1],[1,1]] as const){const p=at(x+u*1.95,n+v*1.95,0),y=roofY(-p.z);k.log([p.setY(y-.05),at(x+u*1.35,n+v*1.35,mix(y,top,.42)),at(x+u*.42,n+v*.42,mix(y,top,.86))],.17,.12,0x8a6440,9);brick.lathe(p.x,-p.z,[[.36,y-.2],[.34,y+.18],[.2,y+.28]],stone,12)}
   // The bearing it turns on: a cup of brass, full of old grease.
   b.lathe(x,n,[[.42,top-.5],[.8,top-.36],[1.0,top-.1],[1.0,top+.1],[.8,top+.16],[0,top+.16]],brass,26)
   // Its axle goes right through the banana, and carries a floor to stand on.
   b.drum(at(x,n,top),at(x,n,hub.y-.1),.30,steel,{sides:16});b.lathe(x,n,[[.34,hub.y-.56],[.62,hub.y-.42],[1.1,hub.y-.26],[1.72,hub.y-.18]],brass,26);k.floor(x,n,hub.r-.03,hub.y,0xa07a4c);k.round(k.wood,x,n,hub.y-.07,hub.r-.02,.10,walnut);k.round(b,x,n,hub.y-.05,hub.r+.09,.035,brass)
   for(let i=0;i<8;i++){const p=on(hub,(i+.5)/8*TAU,hub.r+.08,0);b.lathe(p.x,-p.z,[[0,hub.y-.16],[.07,hub.y-.1],[.08,hub.y-.02],[0,hub.y+.05]],brass,9)}
   void iron;void gear
}

// ----------------------------------------------------------- round the chimneys
const wide=(top:number,y:number)=>y<52?mix(3.9,3.3,(y-24)/28):mix(3.3,2.9,Math.min(1,(y-52)/(top-58)))
function galleries(k:Kit){
   const {iron,brick,wood,brass:b}=k
   for(const [o,top,gap] of [[starDeck,stacks[0].top,[.9,.9]],[whistleDeck,stacks[1].top,[.42,.62]]] as const){
      const {x,n,y,r0,r1}=o,m=Math.round(TAU*r1/.44)
      // Boards like the spokes of a wheel, on brackets of bent iron.
      for(let i=0;i<m;i++){const g=(i+.5)/m*TAU,c=wood.count;void c;wood.beam(on(o,g,r0-.12,y-.05),on(o,g,r1+k.dice(-.04,.06),y-.05),.05,Math.PI*(r0+r1)/2/m*.96,[0x9a7448,0x8a6338,0xa8835a][i%3],0,1.24)}
      for(const [rr,q] of [[r1-.12,.09],[r0+.3,.08]] as const)k.round(iron,x,n,y-.2,rr,q,0x4b403b)
      for(let i=0;i<10;i++){const g=i/10*TAU,w=wide(top,y-1.9);iron.tube([on(o,g,r1-.14,y-.18),on(o,g,r1-.5,y-.8),on(o,g,w+.3,y-1.6),on(o,g,w,y-2.2)],.055,0x4b403b,{turn:.6,sides:7});b.lathe(on(o,g,r1-.14,0).x,-on(o,g,r1-.14,0).z,[[0,y-.46],[.09,y-.36],[.07,y-.26]],brass,8)}
      for(const q of [y-2.3,y+2.7])k.round(iron,x,n,q,wide(top,q)+.05,.06,0x4b403b,0,TAU,.12)
      // The railing, all round but for one place.
      const [mid,hw]=gap,from=mid+hw,to=mid-hw+TAU,c=Math.round((to-from)*r1/1.15),R=r1-.1
      for(let i=0;i<=c;i++){const g=mix(from,to,i/c);iron.lathe(on(o,g,R,0).x,-on(o,g,R,0).z,[[.05,y],[.035,y+.14],[.026,y+.5],[.035,y+.9],[.03,y+1]],0x4f8a7c,8)}
      for(const [h,q] of [[1.0,.05],[.52,.028]] as const)k.round(iron,x,n,y+h,R,q,0x4f8a7c,from,to);for(const g of [from,to])b.lathe(on(o,g,R,0).x,-on(o,g,R,0).z,[[0,y+.98],[.09,y+1.04],[.10,y+1.12],[0,y+1.22]],brass,10)
   }
   // A crown of brick with a pattern in it, on every chimney.
   for(const o of stacks){const y=o.top-5.4;for(let i=0;i<18;i++){const g=i/18*TAU;brick.lathe(on(o,g,2.98,0).x,-on(o,g,2.98,0).z,[[0,y-.5],[.2,y-.3],[.26,y],[.2,y+.3],[0,y+.42]],0xc0906a,9)}k.round(brick,o.x,o.n,y+.75,3.02,.15,0xb98a68);k.round(brick,o.x,o.n,y-.8,3.0,.13,0xb98a68)}
   // The gallery with the star has been a nest for a while.
   {const o=starDeck,c=on(o,-1.78,3.85,o.y);for(let i=0;i<46;i++){const g=k.dice(0,TAU),q=k.dice(.42,.68),h=k.dice(.02,.30),a=c.clone().add(new V(Math.sin(g)*q,h,Math.cos(g)*q)),e=c.clone().add(new V(Math.sin(g+.9)*q,h+k.dice(-.08,.1),Math.cos(g+.9)*q));wood.cord(a,e,.024,i%3?0x9a7a4c:straw,-.03)}}
   for(const [o,g,q] of [[starDeck,3.4,.26],[starDeck,4.2,.2],[whistleDeck,3.6,.24],[whistleDeck,5.6,.26],[whistleDeck,2.2,.2]] as const){const t=k.pot(on(o,g,o.r1-.55,o.y),q);for(let i=0;i<10;i++)k.leaf(t,i/10*TAU+k.dice(-.3,.3),q*k.dice(1.4,2.2),q*k.dice(1.3,2.6),q*.3,i%2?0x5f8f45:0x86a84c,{rows:5,droop:.7})}
   // The third flue has a chimney to itself.
   const f=flues[5];brick.lathe(f.x,f.n,[[1.5,14],[1.3,30],[1.18,60],[1.55,60.7],[1.75,61.1],[1.75,61.7],[1.5,61.9],[1.42,62]],0x8a4a36,26);for(const y of [34,44,54])k.round(iron,f.x,f.n,y,1.26,.06,0x4b403b,0,TAU,.12);k.round(b,f.x,f.n,62.02,1.52,.07,brass)
   for(let i=0;i<5;i++){const y=53+i*1.9;for(const u of [-.24,.24])iron.tube([at(f.x+u,f.n+1.22,y),at(f.x+u,f.n+1.5,y)],.025,dark,{sides:5})}
   for(const u of [-.24,.24])iron.tube([at(f.x+u,f.n+1.5,46),at(f.x+u,f.n+1.52,61.4),at(f.x+u,f.n+1.2,62.1)],.03,dark,{turn:.4,sides:6});for(let y=46.4;y<61.6;y+=.42)iron.tube([at(f.x-.24,f.n+1.5,y),at(f.x+.24,f.n+1.5,y)],.02,dark,{sides:5})
}

// ------------------------------------------------------------------ the balcony
// Half a shell of stone under the clock. Whoever winds it has the best view of
// the whole island.
export function shellOf(k:Kit){
   const {brick,brass:b,iron}=k,B=balcony,y=B.y,a=-Math.PI/2,e=Math.PI/2,s=0xc9b792
   k.arc(brick,B.x,B.n,[[0,y],[2,y+.004],[4.2,y],[B.r-.32,y+.004]],a-.12,e+.12,0xbfae8c,36,{ao:()=>1});k.arc(brick,B.x,B.n,[[B.r-.32,y+.004],[B.r+.06,y+.02],[B.r+.14,y-.08],[B.r+.12,y-.26],[B.r-.12,y-.36],[B.r-.04,y-.50],[B.r-.24,y-.66],[B.r-.62,y-.86],[4.9,y-1.5],[3.7,y-2.3],[2.4,y-3.2],[1.3,y-4.1],[.6,y-4.9],[.35,y-5.6],[0,y-5.9]],a-.12,e+.12,s,44,{ao:f=>1-.34*smooth(.4,.9,f)})
   // The shell has ribs, like one from the sea.
   for(let i=0;i<=12;i++){const g=mix(a+.05,e-.05,i/12);sweep(brick,[[B.r-.55,-.80],[4.95,-1.46],[3.75,-2.26],[2.45,-3.16],[1.35,-4.06],[.62,-4.86]].map(([r,h],j)=>hoop(on(B,g,r,y+h),.13-.012*j,.11-.012*j)),ink(0xd8c8a4),{sides:8,divisions:16,length:1})}
   brick.lathe(B.x,B.n+.15,[[0,y-6.7],[.3,y-6.5],[.42,y-6.1],[.34,y-5.7]],s,18)
   // Balusters that were turned on a lathe, with a rail of green copper.
   const R=B.r-.12,gaps:[number,number][]=[[0,.26],[1.42,.17]],open=(g:number)=>gaps.some(([m,w])=>Math.abs(g-m)<w)
   const span:[number,number][]=[[a+.02,-.26],[.26,1.25],[1.42+.17,e+.0]]
   for(const [p,q] of span){if(q<=p)continue;k.round(brick,B.x,B.n,y+.07,R,.15,s,p,q,.09);k.round(iron,B.x,B.n,y+1.0,R,.12,0x4f8a7c,p,q,.075)}
   for(let i=0;i<70;i++){const g=mix(a+.04,e-.02,i/69);if(open(g))continue;const p=on(B,g,R,0);brick.lathe(p.x,-p.z,[[.055,y+.12],[.05,y+.20],[.11,y+.40],[.095,y+.54],[.045,y+.74],[.06,y+.84],[.075,y+.94]],0xd8c8a4,9)}
   for(const g of [a+.02,-.26,.26,1.25]){const p=on(B,g,R,0);brick.lathe(p.x,-p.z,[[.22,y],[.22,y+.16],[.16,y+.2],[.15,y+.9],[.21,y+.96],[.21,y+1.1],[.12,y+1.16],[.16,y+1.3],[.2,y+1.46],[.14,y+1.64],[0,y+1.72]],s,16)}
   // The way from the door, on two brackets.
   const w=B.walk;brick.solid(at((w.x0+w.x1)/2+.6,(w.n1-45.4)/2,y-.2),new V(1,0,0),new V(0,1,0),new V(0,0,1),(w.x1-w.x0)/2-.5,.205,(w.n1+45.4)/2,0xbfae8c)
   k.log([at(w.x0+1.2,w.n1+.02,y-.1),at(w.x1+.06,w.n1+.02,y-.1)],.01,.01,walnut,5);sweep(brick,[at(w.x1+.02,-45.2,y-.10),at(w.x1+.02,w.n1-.2,y-.10),at(w.x1-.2,w.n1+.02,y-.10),at(w.x0+1.2,w.n1+.02,y-.10)].map(p=>hoop(p,.13)),ink(s),{sides:9,divisions:24,length:1})
   for(const x of [57.4,60.4])sweep(brick,[at(x,-42.9,y-.42),at(x,-43.4,y-1.0),at(x,-44.4,y-1.8),at(x,-45.2,y-2.9)].map((p,i)=>hoop(p,.22-.03*i,.2-.03*i)),ink(s),{sides:9,divisions:14,length:1})
   k.fence([at(56.5,w.n1-.1,y),at(w.x1-.1,w.n1-.1,y),at(w.x1-.1,-44.9,y)],{tone:0x5f9284,every:1.5})
   // Pots of flowers, of course.
   for(const [g,q] of [[-1.35,.34],[-.95,.26],[-.42,.30],[.50,.28],[.98,.32]] as const){const t=k.pot(on(B,g,R-.52,y),q);for(let i=0;i<8;i++)k.leaf(t,i/8*TAU+g,q*1.7,q*1.9,q*.3,i%2?0x5f8f45:0x7fa54c,{rows:5,droop:.8});k.tuft(t,q*2.2,5,[0xe8604a,0xf0c24a,0xe88a9a][Math.abs(Math.round(g*10))%3])}
   pennants(k.cloth,at(43.7,-45,y+1.4),at(50-.26*R,-44.6+R*.965,y+1.5),.35,9,[0xd9543c,0xf0c24a,0x3f8f86,0xf3e6c4].map(c=>new T.Color(c)));void b
}
// In the chamber: wheels somebody took out of the clock and stacked up.
export function workshop(k:Kit,piles:readonly {x:number;n:number;r:number;y:number}[],put:(o:T.Object3D)=>void,metal:T.Material){
   const {brass:b}=k
   for(const [j,p] of piles.entries()){
      let y=80;const inks=[brass,0x9a4f35,0x7d8f86,0x9a7a3a],sizes=[1.5,1.32,1.55,1.28,1.46,1.3],many=Math.round((p.y-80)/.42)
      for(let i=0;i<many;i++){const last=i===many-1,h=(p.y-80)/many,R=last?p.r+.12:sizes[(i+j*2)%6],teeth=Math.round(R*2/.24),g=gear(teeth,h*.86,inks[(i+j)%4],{spokes:5+i%3,rim:.16},R*2/teeth/.3376),m=g.mesh(metal,'Old wheel');m.rotation.set(-Math.PI/2,0,i*.7);m.position.copy(at(p.x+(last?0:.09*Math.sin(i*2.3)),p.n+(last?0:.09*Math.cos(i*3.1)),y+h/2));put(m);y+=h}
      b.lathe(p.x,p.n,[[.3,p.y-.02],[.3,p.y+.004],[0,p.y+.004]],0x8a6f3a,16)
   }
}

// ------------------------------------------------------------- ropes and pylons
// The rope runs over the inner rim of the baskets, so that one can jump on and
// off on the other side.
export const rope={side:1.72,up:4.15}
export const ropeAt=(line:0|1,s:number,out:{x:number;n:number;y:number})=>{
   const l=line?east:west,q={x:0,n:0,y:0};l.at(s,out);l.at(s+.4,q);const dx=q.x-out.x,dn=q.n-out.n,d=Math.hypot(dx,dn)||1,w=line?1:-1
   out.x+=-dn/d*rope.side*w;out.n+=dx/d*rope.side*w;out.y+=rope.up;return out
}
export const pylons=[[0,18.3],[0,44],[0,72],[0,94],[1,3],[1,50.4],[1,91.5],[1,113],[1,141]] as const
export function lines(k:Kit){
   const {iron,brass:b,brick}=k,q={x:0,n:0,y:0},c={x:0,n:0,y:0}
   for(const i of [0,1] as const){
      const l=i?east:west,m=Math.round(l.long/1.2),line:T.Vector3[]=[];for(let j=0;j<=m;j++){ropeAt(i,j/m*l.long,q);line.push(at(q.x,q.n,q.y))}
      sweep(iron,line.map(p=>hoop(p,.052)),new T.Color(0x3b332f),{sides:7,divisions:m*2,length:1})
   }
   for(const [i,s] of pylons){
      const l=i?east:west,w=i?1:-1;l.at(s,c);ropeAt(i,s,q);const dx=(c.x-q.x)/rope.side,dn=(c.n-q.n)/rope.side,x=c.x+dx*2.75,n=c.n+dn*2.75,top=c.y+rope.up+1.3
      const onRoof=n<eave,foot=onRoof?roofY(n)-.2:-5,H=top-foot
      // A tree trunk, tarred at the foot, with bands of iron round it.
      k.log([at(x+dx*.5,n+dn*.5,foot),at(x+dx*.35,n+dn*.35,foot+H*.35),at(x+dx*.06,n+dn*.06,foot+H*.75),at(x,n,top+.3)],onRoof?.34:.62,.2,0x7a5636,12)
      if(!onRoof){k.log([at(x+dx*.5,n+dn*.5,-4),at(x+dx*.49,n+dn*.49,1.2)],.72,.68,0x3d302a,12);for(const g of [0,2.1,4.2])k.log([at(x+Math.sin(g)*1.7,n+Math.cos(g)*1.7,-4),at(x+Math.sin(g)*.8+dx*.3,n+Math.cos(g)*.8+dn*.3,6),at(x+dx*.3,n+dn*.3,13)],.26,.2,0x5f4430,9)}
      else brick.lathe(x+dx*.5,n+dn*.5,[[.7,foot],[.66,foot+.5],[.44,foot+.66]],stone,14)
      for(const f of [.55,.8])b.lathe(x+dx*.06,n+dn*.06,[[.26,foot+H*f-.1],[.33,foot+H*f],[.26,foot+H*f+.1]],dark,12)
      // The arm reaches over the basket, bent like a swan's neck.
      const p=(d:number,h:number)=>at(x-dx*d,n-dn*d,top+h);k.log([p(-.7,-.5),p(0,.12),p(1.4,.42),p(3,.20),p(4.75,-.55)],.15,.10,0x8a5f38,9);k.log([p(.05,-2),p(1.2,-1.0),p(2.3,.2)],.085,.075,0x8a5f38,8);k.log([p(4.47,-.35),p(4.47,-1.1)],.05,.05,dark,6)
      const t=new V(-dn,0,-dx),o=at(q.x,q.n,q.y+.27);for(const e of [-.42,.42]){const h=o.clone().addScaledVector(t,e),z=new V(dx,0,-dn);b.drum(h.clone().addScaledVector(z,-.07),h.clone().addScaledVector(z,.07),.24,brass,{sides:16});b.drum(h.clone().addScaledVector(z,-.11),h.clone().addScaledVector(z,.11),.07,dark,{sides:8})}
      iron.beam(o.clone().addScaledVector(t,-.5).setY(o.y+.05),o.clone().addScaledVector(t,.5).setY(o.y+.05),.05,.12,dark)
      // A lamp for the night, on the end of the arm.
      const L=p(-.62,-.62);iron.lathe(L.x,-L.z,[[.03,L.y+.1],[.2,L.y],[.23,L.y-.05]],0x3d5a50,12);k.bulb.lathe(L.x,-L.z,[[0,L.y-.36],[.10,L.y-.3],[.14,L.y-.18],[.09,L.y-.05]],0xffcf7a,10);void w;void car
   }
   void stays
}
