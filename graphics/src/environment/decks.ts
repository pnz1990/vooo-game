import {Smith,at,brass,dark,ink,iron,type BoxStyle} from './smith'
import {TAU,V,up,xAxis,type rng} from '../math'

// Floors, edges and corners for anything that people have built. A floor is
// never one big plate: it is laid out of boards, and none of them is quite as
// long, as high or as brown as the next. An edge is a row of stones that
// somebody has dressed by hand, and a corner is held by quoins.
type Dice=ReturnType<typeof rng>
export interface Rect{x0:number;x1:number;n0:number;n1:number}
// Boards across the shorter side, and longer ones in several pieces, with
// their joints staggered. `y` is where one's feet are.
export function boards(d:Smith,{x0,x1,n0,n1}:Rect,y:number,tones:readonly number[],{wide=.36,thick=.09,most=3.4,across,dice=d.dice}:{wide?:number;thick?:number;most?:number;across?:'x'|'n';dice?:Dice}={}){
   const w=x1-x0,l=n1-n0,alongX=across?across==='x':w<=l,long=alongX?w:l,wideAll=alongX?l:w
   const rows=Math.max(1,Math.round(wideAll/wide)),pieces=Math.max(1,Math.ceil(long/most-.05)),X=new V(1,0,0),Z=new V(0,0,1)
   for(let i=0;i<rows;i++){
      const c=(alongX?n0:x0)+wideAll*(i+.5)/rows,half=wideAll/rows/2-dice(.006,.013)
      const cuts=[0]
      for(let k=1;k<pieces;k++)cuts.push(long*(k+(i%2?.24:-.24)+dice(-.12,.12))/pieces)
      cuts.push(long)
      for(let k=1;k<cuts.length;k++){
         const a=cuts[k-1]+.006,b=cuts[k]-.006,m=(alongX?x0:n0)+(a+b)/2,h=dice(0,.014),tone=ink(tones[Math.floor(dice(0,tones.length-.001))]).clone().multiplyScalar(dice(.86,1.12))
         const p=alongX?at(m,c,y-h-thick/2):at(c,m,y-h-thick/2)
         d.solid(p,alongX?X:Z,up,alongX?Z.clone().negate():X,(b-a)/2,thick/2,half,tone,{skip:'b',soft:.022})
      }
   }
}
// Stones along an edge, from one corner to the next. `out` says to which side
// they look over the edge.
export function coping(d:Smith,from:V,to:V,out:V,tones:readonly number[],{high=.46,deep=.52,over=.10,most=1.7,soft=.10}:{high?:number;deep?:number;over?:number;most?:number;soft?:number}={}){
   const r=d.dice,x=new V().subVectors(to,from),long=x.length(),n=Math.max(1,Math.round(long/r(most*.78,most)))
   x.multiplyScalar(1/long)
   const cuts=[0]
   for(let i=1;i<n;i++)cuts.push(long*(i+r(-.16,.16))/n)
   cuts.push(long)
   for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1]+.008,b=cuts[i]-.008,o=over+r(-.025,.03),h=high*r(.94,1.08)
      const c=from.clone().addScaledVector(x,(a+b)/2).addScaledVector(out,o-deep/2);c.y+=r(.006,.026)-h/2
      d.solid(c,x,up,new V().crossVectors(x,up),(b-a)/2,h/2,deep/2,ink(tones[Math.floor(r(0,tones.length-.001))]).clone().multiplyScalar(r(.90,1.08)),{soft,foot:.78})
   }
}
// The four sides of a floor. `bare` names those that need no edge.
export function rim(d:Smith,{x0,x1,n0,n1}:Rect,y:number,bare:string,put:(d:Smith,from:V,to:V,out:V)=>void){
   if(!bare.includes('n'))put(d,at(x0,n1,y),at(x1,n1,y),new V(0,0,-1))
   if(!bare.includes('s'))put(d,at(x0,n0,y),at(x1,n0,y),new V(0,0,1))
   if(!bare.includes('e'))put(d,at(x1,n0,y),at(x1,n1,y),new V(1,0,0))
   if(!bare.includes('w'))put(d,at(x0,n0,y),at(x0,n1,y),new V(-1,0,0))
}
// Long and short by turns, up a corner. sx and sn are the way out of it.
export function quoins(d:Smith,x:number,n:number,y0:number,y1:number,sx:number,sn:number,tones:readonly number[],{size=.62,out=.09,every=.58}:{size?:number;out?:number;every?:number}={}){
   const r=d.dice,m=Math.max(1,Math.round((y1-y0)/every)),h=(y1-y0)/m
   for(let i=0;i<m;i++){
      const a=(i%2?size:size*1.62)*r(.92,1.08),b=(i%2?size*1.62:size)*r(.92,1.08),o=out*r(.7,1.25)
      const X0=sx>0?x-a:x-o,X1=sx>0?x+o:x+a,N0=sn>0?n-b:n-o,N1=sn>0?n+o:n+b
      d.box(X0,X1,N0,N1,y0+h*i+.012,y0+h*(i+1)-.012,ink(tones[Math.floor(r(0,tones.length-.001))]).clone().multiplyScalar(r(.88,1.1)),{soft:.085,skip:(sx>0?'w':'e')+(sn>0?'s':'n')})
   }
}
// A railing of round iron: posts that a smith has turned, with a foot and a
// ball of brass, a hand rail one likes to touch, and hoops that run between.
export function railing(d:Smith,line:readonly V[],colour:number,high=1.04,{every=1.7,ball=brass,hoops=true}:{every?:number;ball?:number;hoops?:boolean}={}){
   const top=line.map(o=>o.clone().setY(o.y+high)),low=line.map(o=>o.clone().setY(o.y+.16)),mid=line.map(o=>o.clone().setY(o.y+high*.70))
   d.tube(top,.046,colour,{turn:.16,sides:8,steps:3});d.tube(mid,.020,colour,{turn:.1,sides:5,steps:2});d.tube(low,.020,colour,{turn:.1,sides:5,steps:2})
   for(let i=1;i<line.length;i++){
      const s=new V().subVectors(line[i],line[i-1]),n=Math.max(1,Math.round(Math.hypot(s.x,s.z)/every))
      for(let k=i>1?1:0;k<=n;k++){
         const c=line[i-1].clone().addScaledVector(s,k/n)
         d.lathe(c.x,-c.z,[[.10,c.y],[.10,c.y+.030],[.045,c.y+.075],[.034,c.y+high*.42],[.050,c.y+high*.50],[.034,c.y+high*.58],[.036,c.y+high-.02]],colour,8)
         if(k===0||k===n||k%2===0)d.lathe(c.x,-c.z,[[.036,c.y+high],[.060,c.y+high+.045],[.074,c.y+high+.095],[.052,c.y+high+.150],[0,c.y+high+.168]],ball,8)
      }
      if(!hoops)continue
      // Between every two posts a hoop, as on a balcony in the old town.
      const dir=s.clone().multiplyScalar(1/s.length()),flat=Math.hypot(s.x,s.z)/s.length()
      if(flat<.72)continue
      const gap=s.length()/n,r=high*.26,m=Math.max(1,Math.round(gap/.86))
      for(let k=0;k<n;k++)for(let j=0;j<m;j++){
         const c=line[i-1].clone().addScaledVector(dir,gap*k+gap*(j+.5)/m);c.y+=.16+r
         hoop(d,c,dir,r,.013,colour)
      }
   }
}
const p=new V(),q=new V()
export function hoop(d:Smith,c:V,dir:V,r:number,thick:number,colour:number,steps=14,sides=4){
   const first=d.count,tone=ink(colour),side=q.crossVectors(dir,Math.abs(dir.y)>.98?xAxis:up).normalize().clone()
   for(let i=0;i<=steps;i++){
      const g=i/steps*TAU,u=Math.cos(g),v=Math.sin(g)
      for(let k=0;k<=sides;k++){const w=k/sides*TAU,o=r+Math.cos(w)*thick;p.copy(c).addScaledVector(dir,u*o).addScaledVector(up,v*o).addScaledVector(side,Math.sin(w)*thick);d.point(p,tone,k/sides,g*r,1,0,0)}
   }
   d.join(first,sides,steps,false)
}
// A band of painted iron round the edge of a floor of boards, with a bead on
// top and a strap over the boards at every beam.
export function band(d:Smith,from:V,to:V,out:V,paint:number,{high=.26,most=2.6}:{high?:number;most?:number}={}){
   const x=new V().subVectors(to,from),long=x.length(),n=Math.max(1,Math.round(long/most))
   x.multiplyScalar(1/long)
   const side=new V().crossVectors(x,up)
   for(let i=0;i<n;i++){const c=from.clone().addScaledVector(x,long*(i+.5)/n).addScaledVector(out,.02);c.y-=high/2-.012;d.solid(c,x,up,side,long/n/2-.010,high/2,.045,paint,{soft:.018})}
   const a=from.clone().addScaledVector(out,.045),b=to.clone().addScaledVector(out,.045);a.y+=.004;b.y+=.004
   d.drum(a,b,.034,brass,{sides:7,caps:''})
}
export {iron,dark};export type {BoxStyle}
