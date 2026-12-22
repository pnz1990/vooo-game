import * as T from 'three'
import {V,TAU,mix} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep} from '../../src/art/sweep'
import {airy,limbs} from './crown'
import {barrow,boarded,branches,gangway,inKnot,knot,roomR,stair,stands,swallowed} from './canopy'
import {aloft} from './heartwood'

// The solid side of the Canopy: boughs, boards, the knot with the door in it
// and the green barrow down on the orchard floor. What one sees is built on
// the same lines, only finer.
const white=new T.Color(1,1,1)
// Two ways lead into the knot: a door that looks to the trunk, and the foot of
// the stair at the side. How far a point on its wall is from an opening's edge:
// below zero there is no wall.
export interface Mouth{half:number;tall:number;at(out:number,across:number,y:number):V;spot(along:number,side:number):[out:number,across:number]}
export const mouths:Mouth[]=[
   {half:knot.door.half,tall:knot.door.tall,at:(out,across,y)=>inKnot(-out,across,y),spot:(along,side)=>[-along,side]},
   {half:stair.half,tall:stair.high,at:(out,across,y)=>inKnot(across,out,y),spot:(along,side)=>[side,along]}
]
export function hole(side:number,y:number,o:{half:number;tall:number}){
   const up=y-knot.floor,shoulder=o.tall-o.half
   return up<shoulder?Math.max(Math.abs(side)-o.half,-up-.3):Math.hypot(side,up-shoulder)-o.half
}
// The burl: how far out its bark and its lining are, by bearing and height.
export const burlR=(y:number)=>{const f=(y-knot.y)/knot.h;return knot.r*Math.sqrt(Math.max(0,1-f*f))}
export {roomR}
export const crown=knot.floor+4.4
// One skin of it, foot to crown, open where there is a way through.
export function shell(b:Draft,at:(y:number)=>number,y0:number,y1:number,cols:number,rows:number,point:(a:number,y:number,r:number,out:V)=>void=(a,y,r,out)=>{out.copy(inKnot(Math.cos(a)*r,Math.sin(a)*r,y))},slack=0){
   const first=b.count,p=new V()
   for(let j=0;j<=rows;j++){const y=mix(y0,y1,Math.sin(j/rows*Math.PI/2));for(let i=0;i<=cols;i++){point(i/cols*TAU,y,at(y),p);b.point(p,white,i/cols*TAU*knot.r,y,1,.5,.4)}}
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const y=mix(y0,y1,Math.sin((j+.5)/rows*Math.PI/2)),a=(i+.5)/cols*TAU,r=at(y),along=Math.cos(a)*r,side=Math.sin(a)*r
      if(mouths.some(o=>{const [out,across]=o.spot(along,side);return out>0&&hole(across,y,o)<slack}))continue
      const k=first+j*(cols+1)+i
      b.quad(k,k+1,k+cols+2,k+cols+1)
   }
}
// An arch from the floor on one side to the floor on the other.
export const arch=(o:{half:number;tall:number},f:number,pad=0):[side:number,y:number]=>{
   const s=o.tall-o.half,w=o.half+pad,foot=knot.floor-.35
   if(f<=.25)return [-w,mix(foot,knot.floor+s,f/.25)]
   if(f>=.75)return [w,mix(knot.floor+s,foot,(f-.75)/.25)]
   const a=(f-.25)*TAU;return [-Math.cos(a)*w,knot.floor+s+Math.sin(a)*w]
}
export function sleeve(b:Draft,o:Mouth,from:number,to:number,steps=20,pad=0){
   const first=b.count
   for(const along of [from,(from+to)/2,to])for(let i=0;i<=steps;i++){const [s,y]=arch(o,i/steps,pad);b.point(o.at(along,s,y),white,i/steps*5,along,1,.5,.5)}
   b.join(first,steps,2)
}
// ---------------------------------------------------------------- the barrow
const face=Math.atan2(barrow.face[1]-barrow.n,barrow.face[0]-barrow.x)
export const barrowSpot=(out:number,side:number,up:number)=>new V(barrow.x+Math.cos(face)*out-Math.sin(face)*side,barrow.y+up,-(barrow.n+Math.sin(face)*out+Math.cos(face)*side))
export const porch={half:.92,tall:1.95}
export const mound={in:1.5,high:2.15,out:2.75,top:2.95}
// How far before it the round stone stands, and how far it rolls.
export const stoneOut=mound.out+.60,rollsBy=2.62
export function barrowSkin(b:Draft,inner:boolean,cols=40,rows=9,wave:(a:number,f:number)=>number=()=>0){
   const first=b.count
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const f=j/rows,a=i/cols*TAU,r=(inner?mound.in:mound.out)*Math.cos(f*Math.PI/2)**(inner?.35:.62)+wave(a,f),y=(inner?mound.high:mound.top)*Math.sin(f*Math.PI/2)+(inner?0:-.5*(1-f))
      b.point(barrowSpot(Math.cos(a)*r,Math.sin(a)*r,y),white,a*r,y,1,.5,.5)
   }
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const f=(j+.5)/rows,a=(i+.5)/cols*TAU,r=(inner?mound.in:mound.out)*Math.cos(f*Math.PI/2)**(inner?.35:.62),y=(inner?mound.high:mound.top)*Math.sin(f*Math.PI/2)
      if(Math.cos(a)>0&&Math.abs(Math.sin(a)*r)<porch.half&&y<porch.tall)continue
      const k=first+j*(cols+1)+i
      b.quad(k,k+1,k+cols+2,k+cols+1)
   }
}
// ------------------------------------------------------------- for shoulders
export function boughBodies(){
   const root=new T.Group(),plain=new T.MeshBasicMaterial({side:T.DoubleSide}),add=(b:Draft,name:string)=>{if(b.faces.length)root.add(b.mesh(plain,name))}
   const keep=(b:Draft,ok:(x:number,n:number,y:number)=>boolean)=>{
      const faces:number[]=[]
      for(let i=0;i<b.faces.length;i+=3){
         const t=b.faces.slice(i,i+3),x=(b.p[3*t[0]]+b.p[3*t[1]]+b.p[3*t[2]])/3,y=(b.p[3*t[0]+1]+b.p[3*t[1]+1]+b.p[3*t[2]+1])/3,n=-(b.p[3*t[0]+2]+b.p[3*t[1]+2]+b.p[3*t[2]+2])/3
         if(ok(x,n,y))faces.push(...t)
      }
      b.faces=faces
   }
   // Not in the hollow of the trunk, and not on the dancers' deck.
   const outside=(x:number,n:number,y:number)=>!(Math.hypot(x,n)<9.8&&y<95.6)&&!(Math.abs(x-aloft.x)<aloft.w+.5&&Math.abs(n-aloft.n)<aloft.d+.4&&y>94)
   const inRoom=(x:number,n:number,y:number)=>swallowed(x,n)&&y>knot.floor-.5&&y<crown
   for(const [i,l] of limbs.entries()){
      const b=new Draft()
      sweep(b,l.map(([x,y,n,q])=>ring(new V(x,y,-n),q*.97)),white,{sides:16,divisions:46})
      keep(b,(x,n,y)=>outside(x,n,y)&&!inRoom(x,n,y))
      add(b,'Bough '+i)
   }
   const f=new Draft()
   for(const {l} of branches)if(l[1][3]>.2)sweep(f,l.map(([x,y,n,q])=>ring(new V(x,y,-n),q*.94)),white,{sides:8,divisions:14})
   keep(f,(x,n,y)=>outside(x,n,y)&&!inRoom(x,n,y)&&airy(x,n,y)<1.2)
   add(f,'Forks')
   // Boards and platforms: a lid under the top, and a rim.
   const d=new Draft(),disc=(x:number,n:number,y:number,r:number,deep=.5)=>{
      const k=d.count,c=28
      for(const [q,h] of [[0,-.3],[r-.06,-.14],[r-.06,-deep],[0,-deep]] as const)for(let i=0;i<=c;i++){const a=i/c*TAU;d.point(new V(x+Math.cos(a)*q,y+h,-(n+Math.sin(a)*q)),white)}
      d.join(k,c,3)
   }
   for(const o of stands)if(o.id!=='hollyhock')disc(o.x,o.n,o.y,o.r)
   for(const o of boarded){
      const k=d.count,m=Math.ceil((o.to-o.from)/.7)
      for(let j=0;j<=m;j++){const s=mix(o.from,o.to,j/m),c=o.bough.at_(s),y=o.bough.top(c,0)-.18;for(const side of [-o.half,0,o.half])d.point(new V(c.x+c.way[1]*side,y,-(c.n-c.way[0]*side)),white)}
      d.join(k,2,m)
   }
   {
      const k=d.count,{x,n,y,to,half,sag}=gangway,l=Math.hypot(to.x-x,to.n-n),ux=(to.x-x)/l,un=(to.n-n)/l
      for(let j=0;j<=10;j++){const q=j/10,yy=mix(y,to.y,q)-sag*Math.sin(q*Math.PI)-.2;for(const s of [-half,half])d.point(new V(mix(x,to.x,q)+un*s,yy,-(mix(n,to.n,q)-ux*s)),white)}
      d.join(k,1,10)
   }
   add(d,'Boards')
   // The knot, inside and out, and the ways through its wall.
   const k=new Draft()
   shell(k,burlR,knot.y-knot.h*.98,knot.y+knot.h*.995,64,22)
   shell(k,roomR,knot.floor-.4,crown,56,16)
   sleeve(k,mouths[0],knot.room-.5,knot.r+.1);sleeve(k,mouths[1],knot.room-.5,knot.r+.3)
   keep(k,()=>true)
   add(k,'Knot')
   const g=new Draft()
   barrowSkin(g,true);barrowSkin(g,false)
   for(const s of [-1,1]){const q=g.count;for(const [out,up] of [[mound.in-.4,-.3],[mound.out+.1,-.3],[mound.out+.1,porch.tall],[mound.in-.4,porch.tall]] as const)g.point(barrowSpot(out,s*porch.half,up),white);g.quad(q,q+1,q+2,q+3)}
   {const q=g.count;for(const [out,s] of [[mound.in-.4,-1],[mound.out+.1,-1],[mound.out+.1,1],[mound.in-.4,1]] as const)g.point(barrowSpot(out,s*porch.half,porch.tall),white);g.quad(q,q+1,q+2,q+3)}
   add(g,'Barrow')
   root.updateMatrixWorld(true)
   return root
}

