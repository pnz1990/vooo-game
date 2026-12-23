import {damp} from '../../src/math'
import {car,east,lifted,signals,west} from '../stage/roofs'
import type {Mover,Turntable} from './floor'
import type {Mark} from './trail'
import type {Run} from './run'
import type {Shift} from './shift'

// Baskets that hang from two ropes over the harbour. They were hung up for the
// night shift, so they run by night. By day they stand where they are. Arms of
// signals lie across the line; a pebble on the disc lifts one for a while, and
// who is quick jumps over it.
export interface Car extends Turntable{line:0|1;i:number;yaw:number;sway:number}
export const lines=[west,east] as const
export const gapOf=(line:0|1)=>lines[line].long/(line?car.east:car.west)
// Both let the same number of baskets pass in a minute, so whoever changes
// from one to the other finds one there, every time.
const phase=[0,1].map(i=>{const g=gapOf(i as 0|1),s=lines[i].near(car.beside[i][0],car.beside[i][1])/g;return s-Math.floor(s)})
export class Cable{
   readonly cars:Car[]=[]
   readonly arms:(Mover&{id:string;up:number;since:number;at:{x:number;n:number;y:number};dir:[number,number];out:1|-1})[]=[]
   run=0
   speed=0
   private readonly q={x:0,n:0,y:0}
   constructor(readonly r:Run,readonly shift:Shift){
      for(const line of [0,1] as const)for(let i=0;i<(line?car.east:car.west);i++)this.cars.push({id:'car',line,i,x:0,n:0,y:0,r0:0,r1:car.r,thick:.55,spin:0,vx:0,vn:0,vy:0,yaw:0,sway:0})
      r.floor.rings.push(...this.cars)
      for(const o of signals){
         const l=lines[o.line],p=l.at(o.s,{x:0,n:0,y:0}),a=l.at(o.s+.5,{x:0,n:0,y:0}),dx=a.x-p.x,dn=a.n-p.n,d=Math.hypot(dx,dn),w=1.75,t=.1
         const hx=Math.abs(dn/d)*w+Math.abs(dx/d)*t,hn=Math.abs(dx/d)*w+Math.abs(dn/d)*t
         this.arms.push({look:'none',id:o.id,x0:p.x-hx,x1:p.x+hx,n0:p.n-hn,n1:p.n+hn,y0:p.y+.45,y1:p.y+1.15,thin:true,up:0,since:99,at:p,dir:[dx/d,dn/d],out:o.line?1:-1})
      }
      r.floor.movers.push(...this.arms);this.reset()
   }
   // Eighty years of standing still have not been good for the first few metres.
   get on(){return this.shift.dark}
   reset(){this.speed=this.on?car.pace:0;for(const o of this.arms){o.up=0;o.since=99;o.gone=false}this.put(0)}
   lift(i:number){const o=this.arms[i];o.since=0;this.r.cue('gate',this.r.hero.p);this.r.trail.once('signal','The arm goes up! It will not stay there for long.',3.4)}
   phaseOf(line:0|1){return phase[line]}
   marks(list:Mark[]){
      const {p}=this.r.hero
      this.arms.forEach((o,i)=>{
         if(o.since<lifted-1.5||Math.hypot(o.at.x-p.x,o.at.n+p.z)>26||p.y<o.at.y-5)return
         list.push({id:o.id,at:this.r.hero.p.clone().set(o.at.x+o.dir[1]*2.1*o.out,o.at.y+2.5,-(o.at.n-o.dir[0]*2.1*o.out)),hit:()=>this.lift(i),high:true,far:25})
      })
   }
   private put(dt:number){
      const h=this.r.hero,{q}=this
      for(const c of this.cars){
         const l=lines[c.line],s=(this.run+phase[c.line]+c.i)*gapOf(c.line),{x,n,y}=c
         const on=dt>0&&h.grounded&&Math.hypot(h.p.x-x,-h.p.z-n)<=c.r1&&Math.abs(h.p.y-y)<.16
         l.at(s+.4,q);const ax=q.x,an=q.n
         l.at(s,q);c.x=q.x;c.n=q.n;c.y=q.y;c.yaw=Math.atan2(ax-q.x,-(an-q.n))
         c.vx=dt?(q.x-x)/dt:0;c.vn=dt?(q.n-n)/dt:0;c.vy=dt?(q.y-y)/dt:0
         if(on)h.p.y=c.y
      }
   }
   // The basket he stands in.
   here(){const {p,grounded}=this.r.hero;return grounded?this.cars.find(c=>Math.abs(p.y-c.y)<.3&&Math.hypot(p.x-c.x,-p.z-c.n)<=c.r1):undefined}
   step(dt:number){
      for(const [i,o] of this.arms.entries()){
         o.since+=dt
         const want=o.since<lifted?1:0,was=o.up
         o.up=Math.max(0,Math.min(1,o.up+(want>o.up?dt/.5:-dt/.9)));o.gone=o.up>.35
         if(was===1&&o.up<1&&Math.hypot(o.at.x-this.r.hero.p.x,o.at.n+this.r.hero.p.z)<22)this.r.cue('tick',this.r.hero.p)
         void i
      }
      this.speed=damp(this.speed,this.on?car.pace:0,.9,dt)
      if(this.speed<.004){if(this.speed){this.speed=0;this.put(0)}return}
      this.run+=this.speed*dt/13;this.put(dt)
   }
}
