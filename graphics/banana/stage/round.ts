import {clamp,wrap} from '../../src/math'

// Up on the roofs hardly anything is square: baskets, domes, chimneys, a glass
// house and a banana. These are the round solids. Bearings go clockwise from
// north for whoever looks down on them.

// A flat ring, or a disc if there is no hole in it. It may turn, clockwise,
// and it may be on its way somewhere.
export interface Turntable{
   id?:string
   x:number;n:number;r0:number;r1:number;y:number;thick:number;spin:number
   vx?:number;vn?:number;vy?:number;gone?:boolean
   // How high it is so far from its middle, if it is a dome.
   top?:(d:number)=>number
   // It is hollow and made of glass: the lens looks through it.
   thin?:boolean
   // Nobody stands on it for long.
   slick?:boolean
   // It stays where it is, and somebody who has fallen may be put back on it.
   firm?:boolean
}
export const topOf=(o:Turntable,d:number)=>o.top?o.top(d):o.y
// A round wall, with openings. An opening is so wide to both sides of its
// bearing, and goes up to `y`.
export interface Shell{
   id?:string
   x:number;n:number;r:number;t:number;y0:number;y1:number
   gaps?:readonly {g:number;w:number;y?:number;y0?:number}[]
   thin?:boolean
   when?:string;unless?:string
}
export const bearing=(x:number,n:number)=>Math.atan2(x,n)
export const passes=(o:Shell,g:number,y0:number,y1:number)=>!!o.gaps?.some(q=>Math.abs(wrap(g-q.g))<q.w&&y1<(q.y??Infinity)&&y0>=(q.y0??-Infinity))
// Where a straight line meets a round wall, from outside or from inside.
export function meets(o:Shell,ox:number,on:number,oy:number,dx:number,dn:number,dy:number,far:number,pad:number){
   const x=ox-o.x,n=on-o.n,a=dx*dx+dn*dn
   if(a<1e-9)return far
   const b=x*dx+n*dn,half=o.t/2+pad
   let best=far
   for(const r of Math.hypot(x,n)<o.r?[o.r-half]:[o.r+half,o.r-half]){
      const c=x*x+n*n-r*r,q=b*b-a*c
      if(q<0)continue
      const w=Math.sqrt(q)
      for(const t of [(-b-w)/a,(-b+w)/a]){
         if(t<=1e-4||t>=best)continue
         const y=oy+dy*t
         if(y<o.y0-pad||y>o.y1+pad||passes(o,bearing(x+dx*t,n+dn*t),y,y))continue
         best=t
      }
   }
   return best
}
// A beam that lies across a pivot and turns with the wind. `u` goes along it,
// `w` across, and at angle 0 it points east. It turns against the clock.
export interface Beam{
   x:number;n:number;angle:number;spin:number
   // How far one can walk on it, how high its back is, and how wide.
   long:number;top(u:number):number;wide(u:number):number;deep(u:number):number
}
export const onBeam=(o:Beam,x:number,n:number)=>{const dx=x-o.x,dn=n-o.n,c=Math.cos(o.angle),s=Math.sin(o.angle);return {u:dx*c+dn*s,w:dn*c-dx*s}}
export const beamAt=(o:Beam,u:number,w:number)=>{const c=Math.cos(o.angle),s=Math.sin(o.angle);return {x:o.x+u*c-w*s,n:o.n+u*s+w*c}}

// A closed line through these points, walked at an even pace.
export class Round{
   readonly long:number
   private readonly at_:number[]=[]
   private readonly step:number
   constructor(readonly knots:readonly (readonly [x:number,n:number,y:number])[]){
      const k=knots.length,raw:[number,number,number,number][]=[];let s=0,last:number[]|undefined
      const part=(a:number,b:number,c:number,d:number,t:number)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)
      for(let i=0;i<k;i++)for(let j=0;j<48;j++){
         const p=[0,1,2].map(e=>part(knots[(i+k-1)%k][e],knots[i][e],knots[(i+1)%k][e],knots[(i+2)%k][e],j/48))
         if(last)s+=Math.hypot(p[0]-last[0],p[1]-last[1])
         raw.push([p[0],p[1],p[2],s]);last=p
      }
      s+=Math.hypot(raw[0][0]-last![0],raw[0][1]-last![1]);raw.push([raw[0][0],raw[0][1],raw[0][2],s])
      this.long=s
      const n=Math.ceil(s*4);this.step=s/n
      for(let i=0,j=0;i<n;i++){
         const want=i*this.step
         while(raw[j+1][3]<want)j++
         const a=raw[j],b=raw[j+1],f=clamp((want-a[3])/Math.max(1e-6,b[3]-a[3]))
         this.at_.push(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f)
      }
   }
   // East, north and height, so far along it.
   at(s:number,out:{x:number;n:number;y:number}){
      const n=this.at_.length/3,q=((s/this.step)%n+n)%n,i=Math.floor(q),f=q-i,j=(i+1)%n,a=this.at_
      out.x=a[3*i]+(a[3*j]-a[3*i])*f;out.n=a[3*i+1]+(a[3*j+1]-a[3*i+1])*f;out.y=a[3*i+2]+(a[3*j+2]-a[3*i+2])*f
      return out
   }
   // The place on it that is nearest to here.
   near(x:number,n:number){let best=0,d=Infinity;for(let i=0;i<this.at_.length/3;i++){const e=Math.hypot(this.at_[3*i]-x,this.at_[3*i+1]-n);if(e<d){d=e;best=i}}return best*this.step}
}
