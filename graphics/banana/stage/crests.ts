import {V,TAU} from '../../src/math'
import type {Draft} from '../../src/art/mesh'
import {ring as hoop,sweep} from '../../src/art/sweep'
import {petal} from '../../src/cast/form'
import {ink} from './smith'

// Where a parcel wants to go: a small thing in relief from the place itself.
// It is on the shield over a door and on the lid of a box, so that nobody has
// to read. `at` puts a point of the picture, about one unit wide, in its place.
export type Frame=(x:number,y:number,z:number)=>V
export function emblem(d:Draft,which:number,at:Frame,s:number){
   const o=at(0,0,0),X=at(1,0,0).sub(o),Y=at(0,1,0).sub(o),Z=at(0,0,1).sub(o),p=(x:number,y:number,z=0)=>at(x*s,y*s,z*s),dir=(x:number,y:number,z=0)=>new V().addScaledVector(X,x*s).addScaledVector(Y,y*s).addScaledVector(Z,z*s)
   // An egg that lies flat in the picture.
   const egg=(x:number,y:number,w:number,h:number,tone:number,z=0,deep=.22,turn=0,shape?:(v:number)=>number)=>{
      const k=d.count,c=ink(tone),n=20,m=9,q=Math.cos(turn),e=Math.sin(turn)
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*TAU,b=j/m*Math.PI/2,r=Math.cos(b),v=Math.sin(a)*r,u=Math.cos(a)*r*(shape?shape(v):1);d.point(p(x+(u*w*q-v*h*e),y+(u*w*e+v*h*q),z+deep*Math.sin(b)),c,u,v,1,0,0)}
      d.join(k,n,m)
   }
   const line=(pts:[number,number,number?][],r:number,tone:number)=>sweep(d,pts.map(([x,y,z])=>hoop(p(x,y,z??.08),r*s)),ink(tone),{sides:7,divisions:pts.length*5,length:1})
   const leaf=(x:number,y:number,a:number,l:number,w:number,tone:number,z=.10)=>petal(d,p(x,y,z),p(x+Math.cos(a)*l,y+Math.sin(a)*l,z),dir(-Math.sin(a)*w,Math.cos(a)*w),tone,dir(0,0,.07))
   if(which===0){
      egg(0,-.12,.66,.84,0xd23f35,0,.34,0,v=>v<0?1-.42*v*v:1+.06*v);for(let i=0;i<11;i++){const a=i*2.4,r=.14+.044*i;egg(Math.cos(a)*r*1.05,-.06+Math.sin(a)*r*1.1,.035,.055,0xf6dc8a,.33-.35*r*r,.05)}
      for(let i=0;i<5;i++)leaf(0,.60,Math.PI*(.02+i*.24),.44,.13,i%2?0x5f8f45:0x7fa54c,.24);line([[0,.62,.22],[.04,.80,.22],[.14,.94,.20]],.045,0x5f8f45)
   }else if(which===1){
      egg(0,-.30,.92,.98,0x6b4a72,0,.26,0,v=>v>0?1-.72*v:1);egg(0,-.72,.98,.24,0x4d3a5c,.02,.24);line([[-.26,.42,.24],[-.12,.34,.28],[0,.42,.28],[.12,.34,.28],[.26,.42,.24]],.085,0xf2a03c)
      line([[0,.38,.28],[-.06,.08,.30],[.05,-.16,.32],[-.02,-.42,.30]],.07,0xf07a2f);line([[.16,.36,.27],[.24,.04,.28],[.30,-.14,.26]],.055,0xf2a03c);for(const [x,y,r] of [[0,.72,.13],[.17,.88,.10],[-.10,.95,.08]] as const)egg(x,y,r,r,0xf4e2c4,.05,.10)
   }else if(which===2){
      egg(0,-.34,.86,.36,0x9a4f35,.02,.24,0,v=>v>0?1:1+.55*v);line([[0,-.1,.12],[0,.4,.12],[0,.92,.12]],.045,0x6f4a2c)
      for(const [w,h,t] of [[.74,.96,0xf6ecd0],[-.52,.74,0xe9b04a]] as const){const k=d.count,c=ink(t);for(let j=0;j<=6;j++)for(let i=0;i<=5;i++){const v=j/6,u=i/5;d.point(p(.05*Math.sign(w)+w*u*(1-v),-.02+h*v,.10+.16*Math.sin(u*Math.PI)*(1-v)),c,u,v,1,0,0)}d.join(k,5,6,w<0)}
      line([[-.95,-.66,.10],[-.62,-.54,.12],[-.32,-.68,.12],[0,-.54,.12],[.32,-.68,.12],[.62,-.54,.12],[.95,-.66,.10]],.075,0x2f7f78);line([[-.62,-.86,.08],[-.30,-.76,.10],[0,-.88,.10],[.30,-.76,.10],[.62,-.86,.08]],.06,0x4a9a92)
   }else if(which===3){
      for(const [x,y] of [[-.36,-.32],[.38,-.20]] as const){egg(x,y,.40,.40,0xc22d42,.0,.36);egg(x-.12,y+.14,.09,.06,0xf3a29a,.33,.03,.6)}
      line([[-.34,.02,.26],[-.16,.44,.22],[.12,.80,.18]],.042,0x6f7a35);line([[.34,.14,.26],[.28,.48,.22],[.12,.80,.18]],.042,0x6f7a35);leaf(.12,.80,-.18,.74,.17,0x6f9a48,.16);leaf(.12,.80,Math.PI+.22,.42,.11,0x5f8f45,.16)
   }else{
      const c=0x4a2f5c;for(const [x,y] of [[0,-.62],[-.22,-.42],[.22,-.42],[0,-.34],[-.38,-.16],[-.13,-.12],[.14,-.12],[.38,-.16],[-.26,.10],[0,.14],[.26,.10]] as const){egg(x,y,.20,.20,(x*7+y*5)%2>0?c:0x5d3a70,.02+.12*(1-x*x*3),.24);egg(x-.06,y+.07,.045,.035,0xb79ac9,.24+.12*(1-x*x*3),.03)}
      for(let i=0;i<5;i++)leaf(0,.30,Math.PI*(.0+i*.25),.46,.12,i%2?0x5f8f45:0x7fa54c,.22);line([[0,.32,.2],[-.05,.62,.2],[-.02,.92,.16]],.045,0x5f8f45)
   }
}
