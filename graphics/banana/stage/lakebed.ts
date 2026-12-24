import * as T from 'three'
import {TAU,V,mix} from '../../src/math'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {cluster,drips} from '../../src/environment/amber'
import {quoins} from '../../src/environment/decks'
import type {Side} from './fittings'
import {flatOn,mark} from './labels'
import {Smith,at,gear,ink} from './smith'
import {bodies,cave,cellarY,rafts,raftHalf,tide} from './plan'

// What the lake hides, and shows only while its gate is up: a road of old
// stones, a garden of sugar that has grown in the dark for a hundred years, and
// everything that ever fell off a gantry. All of it stays under the syrup when
// the lake is full, and none of it stands on the road.
const road=bodies.filter(b=>b.id==='causeway')
const banks=bodies.filter(b=>b.look==='brick'&&b.y0===cave.bed&&b.x1>cave.x0&&b.x0<cave.x1&&b.n1>cave.n0&&b.n0<cave.n1)
const low=tide.causeway,skin=tide.low
const stones=[0xa7977b,0x8f8069,0xb5a588,0x7f715c] as const,burnt=[0x7d6a52,0x67543f,0x8c785c,0x5a4836] as const
const within=(b:{x0:number;x1:number;n0:number;n1:number},x:number,n:number,by=0)=>x>b.x0-by&&x<b.x1+by&&n>b.n0-by&&n<b.n1+by
const away=(b:{x0:number;x1:number;n0:number;n1:number},x:number,n:number)=>Math.hypot(Math.max(0,b.x0-x,x-b.x1),Math.max(0,b.n0-n,n-b.n1))
// A thing made by itself, put down somewhere else, as crooked as it fell.
function into(d:Smith,part:Smith,m:T.Matrix4){
   const from=d.count,p=new V(),c=new T.Color()
   for(let i=0;i<part.count;i++){p.fromArray(part.p,i*3).applyMatrix4(m);c.fromArray(part.c,i*3);d.point(p,c,part.uv[i*2],part.uv[i*2+1],part.mask[i*3],part.mask[i*3+1],part.mask[i*3+2])}
   for(let i=0;i<part.faces.length;i+=3)d.triangle(from+part.faces[i],from+part.faces[i+1],from+part.faces[i+2])
}
const lying=(p:V,yaw:number,pitch:number,roll:number,size=1)=>new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')),new V(size,size,size))
// All four sides of a box on the plan: two ends, and which way is out.
const sidesOf=(b:{x0:number;x1:number;n0:number;n1:number})=>[[b.x0,b.n0,b.x1,b.n0,0,-1],[b.x1,b.n0,b.x1,b.n1,1,0],[b.x1,b.n1,b.x0,b.n1,0,1],[b.x0,b.n1,b.x0,b.n0,-1,0]] as const

export function lakebed({slab,iron:s,board,amber}:Side){
   const r=slab.dice,up=new V(0,1,0),tone=(all:readonly number[])=>ink(all[Math.floor(r(0,all.length-.001))]).clone().multiplyScalar(r(.84,1.12))
   // ---------------------------------------------------------------- the road
   for(const b of road)for(const [x0,n0,x1,n1,ox,on] of sidesOf(b)){
      const long=Math.hypot(x1-x0,n1-n0),dx=(x1-x0)/long,dn=(n1-n0)/long,free=(u:number,o:number)=>{const x=x0+dx*u+ox*o,n=n0+dn*u+on*o;return !road.some(q=>q!==b&&within(q,x,n,.04))&&!banks.some(q=>within(q,x,n,.05))}
      // Kerbs that somebody once set in a line, and the years have moved.
      for(let u=-.10;u<long-.1;){
         const l=Math.min(long+.12-u,r(.52,1.05)),c=u+l/2
         if(free(c,.16)&&free(u+.12,.16)&&free(u+l-.12,.16)){
            const o=r(.04,.16),yaw=r(-.07,.07),x=new V(dx,0,-dn).applyAxisAngle(up,yaw),z=new V(ox,0,-on).applyAxisAngle(up,yaw),h=r(.42,.60),lift=r(.02,.085),lean=r(-.05,.07)
            const y=up.clone().addScaledVector(z,lean).normalize();slab.solid(at(x0+dx*c+ox*o,n0+dn*c+on*o,low+lift-h),x,y,new V().crossVectors(x,y).multiplyScalar(-1).dot(z)>0?new V().crossVectors(x,y).multiplyScalar(-1):new V().crossVectors(x,y),l/2-.022,h,r(.20,.30),tone(stones),{soft:.10,foot:.62})
         }
         u+=l
      }
      // Below them rubble, half in the syrup.
      for(let u=r(0,.5);u<long;u+=r(.6,1.35)){
         const o=r(.36,.92);if(!free(u,o)||!free(u,o+.3))continue
         const k=r(.20,.44),g=r(0,TAU),x=new V(Math.cos(g),r(-.22,.22),Math.sin(g)).normalize(),z=new V().crossVectors(x,up).normalize(),y=new V().crossVectors(z,x)
         slab.solid(at(x0+dx*u+ox*o,n0+dn*u+on*o,skin+r(-.16,.10)-o*.12),x,y,z,k*1.25,k*.72,k,tone(burnt),{soft:k*.36,foot:.55})
      }
   }
   // --------------------------------------------------- the feet of the banks
   for(const b of banks){
      if(b.x1-b.x0<1.2||b.n1-b.n0<1.2)continue
      for(const [sx,sn] of [[1,1],[1,-1],[-1,1],[-1,-1]] as const){
         const x=sx>0?b.x1:b.x0,n=sn>0?b.n1:b.n0;if(x<cave.x0+.4||x>cave.x1-.4||n<cave.n0+.4||n>cave.n1-.4)continue
         quoins(slab,x,n,skin-.5,Math.min(b.y1,cellarY)-.02,sx,sn,burnt,{size:.62,every:.60,out:.11})
      }
      for(const [x0,n0,x1,n1,ox,on] of sidesOf(b)){
         const long=Math.hypot(x1-x0,n1-n0),dx=(x1-x0)/long,dn=(n1-n0)/long,mx=(x0+x1)/2+ox*.3,mn=(n0+n1)/2+on*.3
         if(mx<cave.x0||mx>cave.x1||mn<cave.n0||mn>cave.n1)continue
         const x=new V(dx,0,-dn),z=new V(ox,0,-on),open=(u:number,o:number)=>!banks.some(q=>q!==b&&within(q,x0+dx*u+ox*o,n0+dn*u+on*o,.02))
         // Two courses of big stones, the lower one further out.
         for(const [y,o,h] of [[skin+.02,.30,.50],[skin+.86,.13,.36]] as const)for(let u=0;u<long;){
            const l=Math.min(long-u,r(.7,1.35));if(l>.2&&open(u+l/2,.3))slab.solid(at(x0+dx*(u+l/2)+ox*(o*.5-.05),n0+dn*(u+l/2)+on*(o*.5-.05),y),x,up,z,l/2-.02,h+r(-.03,.03),o*.5+.08+r(-.02,.04),tone(burnt),{soft:.10,foot:.6})
            u+=l
         }
         // From the coping it hangs in beards, and where it ran down longest
         // it has grown into crystals.
         if(!amber)continue
         for(let u=r(.4,1.4);u<long-.3;u+=r(.8,2.1))if(open(u,.2))drips(amber,at(x0+dx*u+ox*.10,n0+dn*u+on*.10,b.y1-.02),.24,r(.45,1.5),Math.round(r(3,6)))
         for(let u=r(1,3);u<long-.8;u+=r(3.2,6)){const X=x0+dx*u+ox*.1,N=n0+dn*u+on*.1;if(open(u,.3)&&!road.some(q=>away(q,X,N)<.9))cluster(amber,at(X,N,mix(skin+.7,skin+2.6,r(0,1))),new V(ox+r(-.3,.3),r(.3,.8),-on+r(-.3,.3)).normalize(),r(.6,1.1),8)}
      }
   }
   // ----------------------------------------------------- the garden of sugar
   const things:[number,number,number][]=[[63.4,11.3,4.2],[55.4,10.9,2.6],[80.2,-3.7,2.2],[30.5,12.6,2.6],[38.5,14.8,1.6],[97,20.6,1.8],[86.5,14.6,2.0],[66.5,-1.2,1.2]]
   if(amber){
      const placed:[number,number,number][]=[]
      for(let i=0;i<900&&placed.length<46;i++){
         const x=r(cave.x0+1,cave.x1-1),n=r(cave.n0+1,cave.n1-1.6),size=r(.75,1.75)*(i%5?1:.6),way=Math.min(...road.map(q=>away(q,x,n)))
         if(way<.62+size*.62||way>8.5||banks.some(q=>within(q,x,n,.35))||rafts.some(q=>Math.abs(q.x-x)<raftHalf+.9&&Math.abs(q.n-n)<raftHalf+.9)||x<27&&n>1&&n<17)continue
         if(things.some(([a,c,d])=>Math.hypot(a-x,c-n)<d*.8+size*.3)||placed.some(([a,c,d])=>Math.hypot(a-x,c-n)<1.4+.7*(d+size)))continue
         placed.push([x,n,size])
         cluster(amber,at(x,n,skin-.22),new V(r(-.22,.22),1,r(-.22,.22)).normalize(),size,Math.round(r(7,12)))
         // Small ones come up around a big one.
         for(let k=0;k<3;k++){const g=r(0,TAU),o=size*r(.75,1.15);cluster(amber,at(x+Math.cos(g)*o,n+Math.sin(g)*o,skin-.10),new V(Math.cos(g)*.35,1,-Math.sin(g)*.35).normalize(),size*r(.20,.38),5)}
         if(size>1.2)for(let k=0;k<4;k++){const g=r(0,TAU),q=r(.22,.40),o=size*r(.5,.9),v=new V(Math.cos(g),r(-.2,.2),Math.sin(g)).normalize(),z=new V().crossVectors(v,up).normalize();slab.solid(at(x+Math.cos(g)*o,n+Math.sin(g)*o,skin-.06),v,new V().crossVectors(z,v),z,q*1.2,q*.7,q,tone(burnt),{soft:q*.36,foot:.6})}
      }
   }
   // -------------------------------------------------------- lost and not found
   // The wheel that the hall has been missing since before anybody can say.
   into(s,gear(30,.62,0x8a5a34,{spokes:6},.92,77),lying(at(things[0][0],things[0][1],skin+1.15),.62,-.42,.2))
   if(amber)for(const [g,k] of [[1.2,.8],[2.5,.6],[.3,.55]] as const)cluster(amber,at(things[0][0]+Math.cos(g)*3.1,things[0][1]+Math.sin(g)*1.5-1.4,skin-.1),new V(Math.cos(g)*.4,1,-.3).normalize(),k,7)
   // A boat. Who would take a boat onto a lake of syrup? Somebody did.
   {
      const d=new Smith(911),half=(t:number)=>.80*Math.sin(Math.PI*Math.min(1,Math.max(0,t*.94+.03)))**.62,keel=(t:number)=>.02+.62*Math.abs(t*2-1)**3.2,rim=(t:number)=>.86+.34*Math.abs(t*2-1)**2.2,L=4.3
      const on=(t:number,f:number,k:number,o=0)=>{const g=f*Math.PI/2,w=half(t)+o;return new V(k*w*Math.sin(g)**.8,mix(keel(t)-o,rim(t),1-Math.cos(g)),(t-.5)*L)}
      for(const k of [-1,1])for(let j=0;j<6;j++){
         const f=(j+.75)/6.3,cut=k>0&&(j===2||j===3),run=(a:number,b:number)=>sweep(d,Array.from({length:12},(_,i)=>hoop(on(mix(a,b,i/11),f,k,.018*(j%2)),.030,.105)),new T.Color(j===5?0xb5452f:j===4?0xe3d3ab:0x7b5636).multiplyScalar(d.dice(.86,1.1)),{sides:8,divisions:20,initial:new V(k,.6,0).normalize(),length:1})
         // Two of its planks are stove in.
         if(cut){run(0,.34);run(.66,1)}else run(0,1)
      }
      for(let i=1;i<9;i++){const t=i/9;sweep(d,Array.from({length:13},(_,j)=>{const u=j/12*2-1;return hoop(on(t,Math.max(.02,Math.abs(u)),Math.sign(u)||1,-.05),.034,.045)}),new T.Color(0x5f4128),{sides:6,divisions:18,length:1})}
      sweep(d,Array.from({length:13},(_,i)=>{const t=i/12;return hoop(new V(0,keel(t)-.03,(t-.5)*L*1.03),.075,.05)}),new T.Color(0x553a24),{sides:8,divisions:20,length:1})
      for(const t of [.02,.98])sweep(d,[hoop(new V(0,keel(t)-.05,(t-.5)*L*1.03),.06),hoop(new V(0,(keel(t)+rim(t))/2,(t-.5)*L*1.05),.065),hoop(new V(0,rim(t)+.16,(t-.5)*L*1.07),.05)],new T.Color(0x553a24),{sides:8,divisions:8,length:1})
      for(const t of [.34,.62])d.solid(new V(0,rim(t)-.26,(t-.5)*L),new V(1,0,0),up,new V(0,0,1),half(t)*.93,.028,.16,0x8f6a44,{soft:.02})
      into(board,d,lying(at(things[1][0],things[1][1],skin-.18),1.05,.10,.62))
      if(amber)cluster(amber,at(things[1][0]+.35,things[1][1]+.2,skin+.05),new V(.25,1,.1).normalize(),1.15,9)
      // One oar floats for ever.
      sweep(board,[hoop(at(52.9,8.9,skin+.05),.035),hoop(at(54.1,8.4,skin+.07),.035),hoop(at(54.7,8.16,skin+.05),.04,.05),hoop(at(55.0,8.04,skin+.04),.025,.15),hoop(at(55.5,7.84,skin+.02),.02,.12)],new T.Color(0x9a7448),{sides:8,divisions:14,length:1})
   }
   // The first banana that was ever packed here stood in the yard, in bronze.
   // It has been looked for.
   {
      const d=new Smith(912);mark(d,1,flatOn(new V(0,1.72,0),new V(1,0,0),up,new V(0,0,1)),1.7,0xe8a83a,0x7a4a20)
      d.lathe(0,0,[[0,-.6],[1.0,-.6],[1.02,-.2],[.92,-.12],[.94,.10],[.70,.20],[.66,.62],[.76,.70],[.74,.84],[0,.86]],0x8f7a58,26)
      into(s,d,lying(at(things[2][0],things[2][1],skin+.05),-.75,.16,-.20))
      if(amber)for(let k=0;k<5;k++){const g=k/5*TAU+.4;cluster(amber,at(things[2][0]+Math.cos(g)*1.25,things[2][1]+Math.sin(g)*1.15,skin-.12),new V(Math.cos(g)*.4,1,-Math.sin(g)*.4).normalize(),[.7,.45,.9,.5,.6][k],7)}
   }
   // An anchor as tall as two of him, by the sluice, with what is left of its chain.
   {
      const d=new Smith(913),m=0x5d4a40
      d.drum(new V(0,.2,0),new V(0,3.1,0),.13,m,{sides:10,top:.10});d.tube(Array.from({length:13},(_,i)=>{const g=(i/12-.5)*2.5;return new V(Math.sin(g)*1.35,1.5-Math.cos(g)*1.35,0)}),.135,m,{sides:10,turn:.1})
      for(const k of [-1,1]){const g=k*1.25,c=new V(Math.sin(g)*1.35,1.5-Math.cos(g)*1.35,0);d.solid(c.clone().add(new V(-k*.10,.05,0)),new V(Math.cos(g),Math.sin(g),0),new V(-Math.sin(g),Math.cos(g),0),new V(0,0,1),.30,.05,.24,m,{soft:.04})}
      d.drum(new V(0,2.72,-.85),new V(0,2.72,.85),.075,m,{sides:8});for(const k of [-1,1])d.drum(new V(0,2.72,k*.82),new V(0,2.72,k*.98),.13,m,{sides:10})
      d.tube(Array.from({length:15},(_,i)=>{const g=i/14*TAU;return new V(Math.sin(g)*.22,3.30-Math.cos(g)*.22,0)}),.05,m,{sides:8,turn:.05})
      into(s,d,lying(at(things[3][0],things[3][1],skin-.5),.9,-.35,.62))
      for(let i=0;i<16;i++){const f=i/15,c=at(things[3][0]+1.8+f*4.4,things[3][1]+1.35+1.1*Math.sin(f*5),skin+.06-.05*Math.sin(f*11)),g=Math.atan2(1.1*5*Math.cos(f*5),4.4),t=new V(Math.cos(g),0,-Math.sin(g)),o=i%2?up.clone():new V(-t.z,0,t.x);s.tube(Array.from({length:11},(_,j)=>{const a=j/10*TAU;return c.clone().addScaledVector(t,Math.cos(a)*.21).addScaledVector(o,Math.sin(a)*.12)}),.040,m,{sides:6,turn:.04})}
   }
   // Casks that never came up again.
   const cask=(x:number,n:number,y:number,yaw:number,pitch:number,k=1)=>{
      const d=new Smith(920+Math.round(x*7)),line=[[0,-.55],[.40,-.55],[.47,-.36],[.525,-.12],[.535,.02],[.52,.18],[.46,.38],[.40,.55],[.37,.56],[.36,.50],[0,.50]] as const,h=new Smith(3)
      d.lathe(0,0,line,0x8a5c33,18);for(const q of [-.44,-.20,.20,.44])h.lathe(0,0,[[.45+.085*(1-(q/.55)**2),q-.035],[.475+.085*(1-(q/.55)**2),q-.03],[.475+.085*(1-(q/.55)**2),q+.03],[.45+.085*(1-(q/.55)**2),q+.035]],0x4d3a30,18)
      const m=lying(at(x,n,y),yaw,pitch,0,k);into(board,d,m);into(s,h,m)
   }
   for(const [x,n,y,yaw,p,k] of [[66.5,-1.4,.10,.4,1.25,1.05],[65.6,-.4,-.05,1.9,.7,.95],[38.5,14.8,.08,2.3,1.4,1.1],[39.6,15.7,-.12,.9,.5,1],[97,20.6,.05,.3,1.2,1.1],[98.3,20.0,-.1,1.2,.35,1],[86.5,14.6,.02,2.8,1.35,1.05],[54.6,26.4,0,.7,1.2,1],[76.6,12.6,-.05,1.5,.8,1]] as const)cask(x,n,skin+y,yaw,p,k)
}
