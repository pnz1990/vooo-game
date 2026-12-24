import {V,clamp,smooth} from '../../src/math'
import {at,chute,hung,landingY,perch} from '../stage/plan'
import {home,radius,slotOf,teeth} from '../stage/wheels'
import type {Run} from './run'

// The big wheel. It stands under the roof, taller than Vooo, and rolls where
// one pushes it. Two crates swing across the walk on long chains. At the end
// there is a gutter, and that does the rest.
export const size=radius(teeth.L)+.05
const track:V[]=[at(78.4,-10.2,perch.y),...hung]
const steps:number[]=[0];for(let i=1;i<track.length;i++)steps.push(steps[i-1]+track[i].distanceTo(track[i-1]))
export const long=steps[steps.length-1]
// Down the gutter, over the landing, and up against the rack.
const slot=slotOf.get(home.L)!
const run:V[]=[...chute.map(p=>p.clone()),at(43.2,-24,landingY),at(41.2,-26.8,landingY),at(38.4,-28.6,landingY),at(slot.x,-29,landingY)]
const falls:number[]=[0];for(let i=1;i<run.length;i++)falls.push(falls[i-1]+run[i].distanceTo(run[i-1]))
export const tumble=2.9
function along(line:V[],marks:number[],s:number,p:V,way:V){
   let i=1
   while(i<line.length-1&&marks[i]<s)i++
   const f=clamp((s-marks[i-1])/(marks[i]-marks[i-1]))
   p.lerpVectors(line[i-1],line[i],f);way.subVectors(line[i],line[i-1]).normalize()
}
export interface Swing{x:number;n:number;phase:number}
export const swings:Swing[]=[{x:59.4,n:-11.9,phase:0},{x:53,n:-11.4,phase:1.9}]
export const swingTop=42.4,swingLong=7.3,swingWide=.62
export const bend=(o:Swing,t:number)=>.60*Math.sin(t*Math.PI*2/(8*60/108)+o.phase)
export const hangs=(o:Swing,t:number,out:V)=>{const a=bend(o,t);return out.set(o.x,swingTop-Math.cos(a)*swingLong-swingWide,-(o.n+Math.sin(a)*swingLong))}
const q=new V()
export class Hoop{
   s=0;v=0
   roll=0
   readonly p=new V();readonly way=new V()
   // On its way down: for how long already.
   falling=-1
   pushed=0
   private was=0
   constructor(readonly r:Run){this.reset()}
   get done(){return this.r.journal.flags.has('wheelL')}
   reset(){this.falling=-1;this.v=0;const f=[...this.r.journal.flags].find(f=>f.startsWith('hoop:'));this.s=f?clamp(Number(f.slice(5))||0,0,long-1):0;this.put()}
   // It takes a corner slowly: it looks from a little behind to a little ahead.
   private put(){
      along(track,steps,Math.max(0,this.s-.95),q,this.way);along(track,steps,Math.min(long,this.s+.95),this.p,this.way)
      const x=this.p.x-q.x,z=this.p.z-q.z,l=Math.hypot(x,z)
      along(track,steps,this.s,this.p,this.way);this.way.set(x/l,0,z/l)
   }
   private keep(){
      const {flags}=this.r.journal,k='hoop:'+Math.floor(this.s)
      if(flags.has(k))return
      for(const f of [...flags])if(f.startsWith('hoop:'))flags.delete(f)
      flags.add(k)
   }
   // Where it is when it goes down by itself.
   fall(age:number){
      const f=clamp(age/tumble),all=falls[falls.length-1],s=all*(f<.62?.70*(f/.62)**1.7:.70+.30*(1-(1-(f-.62)/.38)**2))
      along(run,falls,s,this.p,this.way);this.roll+=0
      this.p.y+=.55*Math.max(0,Math.sin(smooth(.62,.86,f)*Math.PI))
      return s
   }
   step(dt:number){
      const {r}=this,h=r.hero
      this.pushed=Math.max(0,this.pushed-dt*4)
      if(this.falling>=0){
         const s0=this.was,s=this.fall(this.falling+=dt);this.was=s;this.roll+=(s-s0)/size
         if(this.falling<tumble)return
         this.falling=-1
         return
      }
      if(this.done)return
      const t=r.t
      // The crates.
      for(const o of swings){
         hangs(o,t,q)
         if(Math.abs(this.p.x-q.x)<swingWide+size*.8&&Math.abs(this.p.z-q.z)<swingWide+.25&&this.v>-1){
            const back=o.x>this.p.x?-1:1
            this.v=(this.way.x*back>0?1:-1)*3.6;r.cue('thud',this.p);r.trail.once('swing','Wait for the crates to swing past, and then push!',3.6)
         }
      }
      const dx=h.p.x-this.p.x,dn=-h.p.z+this.p.z,wx=this.way.x,wn=-this.way.z,a=dx*wx+dn*wn,b=dx*wn-dn*wx,reach=size+.24
      if(Math.abs(h.p.y-this.p.y)<size*1.7&&Math.abs(a)<reach&&Math.abs(b)<(Math.abs(a)>reach*.42?.62:.42)){
         if(Math.abs(a)>reach*.42){
            // From behind or from the front: it gives way, as fast as he runs.
            const more=(a<0?1:-1)*(reach-Math.abs(a)),most=5.2*dt,go=clamp(more,-most,most)
            const s=clamp(this.s+go,0,long)
            this.v=(s-this.s)/dt*.9;this.roll+=(s-this.s)/size;this.s=s;this.pushed=1
            // Hands on it, if it is he who pushes and not the wheel that comes at him.
            const x=wx*Math.sign(-a),z=-wn*Math.sign(-a)
            if(h.grounded&&!h.guard&&h.v.x*x+h.v.z*z>.8)h.shove={x,z,gap:.36,high:.84,heft:.35}
            const left=more-go+(this.s===0?Math.min(0,more):0)
            if(Math.abs(left)>1e-4){h.p.x-=wx*left;h.p.z+=wn*left}
            // It leads him to its middle.
            const k=b*Math.min(1,dt*7);h.p.x-=wn*k;h.p.z-=wx*k
         }else{const k=(.42-Math.abs(b))*Math.sign(b);h.p.x+=wn*k;h.p.z+=wx*k}
      }else if(Math.abs(this.v)>.02){
         const s=clamp(this.s+this.v*dt,0,long);this.roll+=(s-this.s)/size;this.s=s
         this.v*=Math.exp(-dt*2.4)
      }else this.v=0
      this.put();this.keep()
      // Whoever stands in its way does not stand there for long.
      if(Math.abs(this.v)>1.2)for(const e of r.enemies)if(e.hit<0&&!e.away&&Math.abs(e.p.y-this.p.y)<1.4&&Math.hypot(e.p.x-this.p.x,e.p.z-this.p.z)<size+.3){e.toss(this.p);r.cue('block',e.p)}
      if(this.s>=long-.02){
         this.falling=0;this.was=0;this.v=0
         r.trail.mill.rolled()
      }
   }
   // The crates do not care who it is.
   threat(){
      const {r}=this,h=r.hero
      if(h.p.y<perch.y-1||h.immune||r.trail.busy)return
      for(const o of swings){
         hangs(o,r.t,q)
         if(Math.abs(h.p.x-q.x)<swingWide+.22&&Math.abs(h.p.z-q.z)<swingWide+.22&&h.p.y+1.4>q.y&&h.p.y<q.y+swingWide*2)r.hurt(q.clone().setX(q.x-Math.sign(this.way.x||1)*.4),false,4.2)
      }
   }
}
