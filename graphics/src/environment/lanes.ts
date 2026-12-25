import type {Course} from './course'

// All the ways of an island, asked for the nearest one at any point. A valley
// has thousands of points and every way hundreds of pieces, so each piece is
// only looked at from where it matters.
export interface Lane{course:Course;half:number;soft?:number;
   /** What it is made of, for whoever paints the ground. */
   kind?:number}
export interface Nearest{lane?:Lane;distance:number;y:number;station:number}
const cell=4,key=(i:number,j:number)=>i*4096+j
export class Lanes{
   private readonly map=new Map<number,number[]>()
   private readonly pieces:{lane:Lane;ax:number;an:number;ay:number;dx:number;dn:number;dy:number;s:number;l:number}[]=[]
   constructor(readonly lanes:readonly Lane[],readonly reach=9){
      for(const lane of lanes){
         const c=lane.course,n=Math.max(1,Math.ceil(c.length/1.2))
         let a=c.at(0).clone(),s=0
         for(let k=1;k<=n;k++){
            const t=c.length*k/n,b=c.at(t).clone(),i=this.pieces.length,dx=b.x-a.x,dn=a.z-b.z
            this.pieces.push({lane,ax:a.x,an:-a.z,ay:a.y,dx,dn,dy:b.y-a.y,s,l:Math.max(1e-6,dx*dx+dn*dn)})
            const x0=Math.min(a.x,b.x)-reach,x1=Math.max(a.x,b.x)+reach,n0=Math.min(-a.z,-b.z)-reach,n1=Math.max(-a.z,-b.z)+reach
            for(let u=Math.floor(x0/cell);u<=Math.floor(x1/cell);u++)for(let v=Math.floor(n0/cell);v<=Math.floor(n1/cell);v++){
               const q=key(u,v),list=this.map.get(q);if(list)list.push(i);else this.map.set(q,[i])
            }
            a=b;s=t
         }
      }
   }
   /** How far outside the edge of the nearest way; below zero on it. */
   at(x:number,n:number,out:Nearest={distance:0,y:0,station:0}){
      out.lane=undefined;out.distance=Infinity
      for(const i of this.map.get(key(Math.floor(x/cell),Math.floor(n/cell)))??[]){
         const p=this.pieces[i],u=x-p.ax,v=n-p.an,f=Math.max(0,Math.min(1,(u*p.dx+v*p.dn)/p.l)),d=Math.hypot(u-p.dx*f,v-p.dn*f)-p.lane.half
         if(d<out.distance){out.distance=d;out.lane=p.lane;out.y=p.ay+p.dy*f;out.station=p.s+Math.sqrt(p.l)*f}
      }
      return out
   }
}
