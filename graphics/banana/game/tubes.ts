import {CatmullRomCurve3} from 'three'
import {V,clamp,damp,wrap} from '../../src/math'
import {mouths,tubes,type Label,type Tube} from '../stage/tower'
import type {Run} from './run'

// Letters used to travel by air. So does whoever wears the right label: the
// tube reads it, takes a deep breath, and he is gone.
export const pace=15,seat=.76
export class Course{
   readonly curve:CatmullRomCurve3
   readonly long:number
   constructor(readonly o:Tube){
      this.curve=new CatmullRomCurve3(o.line.map(([x,n,y])=>new V(x,y,-n)),false,'centripetal')
      this.curve.arcLengthDivisions=160;this.long=this.curve.getLength()
   }
   point(s:number,out=new V()){return this.curve.getPointAt(clamp(s/this.long),out)}
   along(s:number,out=new V()){return this.curve.getTangentAt(clamp(s/this.long),out)}
}
export const courses=tubes.map(o=>new Course(o))
export interface Trip{c:Course;at:number;v:number;age:number}
const p=new V(),q=new V()
export class Tubes{
   ride?:Trip
   // How long ago each mouth took somebody in, or blew him out again.
   readonly gulp=new Map<string,number>();readonly puff=new Map<string,number>()
   private rest=0
   constructor(readonly r:Run,private readonly label:()=>Label){}
   reset(){this.ride=undefined;this.rest=.6}
   live(o:Tube){return !o.needs||this.r.journal.flags.has(o.needs)}
   step(dt:number):boolean{
      const {r}=this,h=r.hero
      this.rest=Math.max(0,this.rest-dt)
      for(const m of [this.gulp,this.puff])for(const [k,v] of m)m.set(k,v+dt)
      const t=this.ride
      if(!t){this.look();return !!this.ride}
      t.age+=dt
      const {long}=t.c,left=long-t.at
      t.v=damp(t.v,left<5?6.4:pace,t.age<.35?2.6:4,dt)
      t.at=Math.min(long,t.at+t.v*dt)
      h.last.copy(h.p);q.copy(h.p)
      t.c.point(t.at,p);p.y-=seat
      if(t.age<.3)h.p.lerp(p,1-Math.exp(-dt*(9+t.age*60)));else h.p.copy(p)
      t.c.along(t.at,p)
      if(Math.hypot(p.x,p.z)>.2)h.yaw+=wrap(Math.atan2(p.x,p.z)-h.yaw)*(1-Math.exp(-dt*9))
      h.v.subVectors(h.p,q).multiplyScalar(1/dt);h.grounded=false;h.immune=Math.max(h.immune,.4);h.stride=0;h.pace*=.9;h.liftAge+=dt
      if(Math.floor(t.at/3.2)!==Math.floor((t.at-t.v*dt)/3.2))r.cue('tick',h.p)
      if(t.at<long)return true
      const [x,n]=t.c.o.out
      this.ride=undefined;this.rest=1
      h.v.set(x*4.6,2.7,-n*4.6);h.hops=1;h.launch='jump';h.air=0;h.last.copy(h.p)
      r.cue('boing',h.p)
      return true
   }
   // Is he standing in one of the mouths, and what does he wear?
   private look(){
      const {r}=this,h=r.hero
      if(this.rest||r.trail.busy||r.down||r.spill)return
      for(const m of mouths){
         const [x,n,y]=m.mouth,dx=h.p.x-x,dn=-h.p.z-n
         if(Math.hypot(dx,dn)>.92||Math.abs(h.p.y-y)>1)continue
         const own=this.label(),key=m.mouth.join(),hit=courses.find(c=>c.o.mouth.join()===key&&(c.o.mark===undefined||c.o.mark===own))
         if(hit&&this.live(hit.o)){
            this.ride={c:hit,at:0,v:1.5,age:0};this.gulp.set(key,0);h.guard=false;h.stun=0
            r.glide.reset();r.cue('zoomRev',h.p)
            return
         }
         // Blown out again, with the hair the wrong way round.
         this.rest=1.1;this.puff.set(key,0)
         h.push.set(-m.in[0]*7,0,m.in[1]*7);h.v.y=2.6;h.grounded=false;h.stun=.25;r.cue('spit',h.p)
         r.speak(hit?'There is no air in this one. Somebody has shut a valve.':own?'It blows us out again. It does not go anywhere with this label.':'It blows us out again. A parcel needs a label!',4.2)
         return
      }
   }
}
