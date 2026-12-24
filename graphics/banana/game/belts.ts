import {V,damp,wrap} from '../../src/math'
import {boxed,feedY,mainBelt,slopeOf,type Slope} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// Belts. One is carried along by whatever is underfoot, and whoever leaps off
// a belt takes its speed along into the air. That is why nobody gets up one
// that runs the other way, however he hops, and why a leap with the belt goes
// further than any other.
export const against=10,along=7.6,cargo=4.4,creep=1.7
const main=mainBelt.map(w=>slopeOf.get(w.id)!)
export const mainLong=main.reduce((l,s)=>l+s.long,0)
// Where on the great belt one is, so many metres from the hopper.
export function onMain(d:number,out:V){
   let s=d
   for(const q of main){if(s<=q.long||q===main[main.length-1]){q.point(Math.min(q.long,s),0,out);return q}s-=q.long}
   return main[0]
}
export const apart=9.1,parcel=1.05
// The row of parcels is longer than the belt: each has gone through the mouth
// at its end long before it comes out of the other one again.
const row=Math.ceil((mainLong+4)/apart),before=1.1
export const inside=1.35
// Where parcel `i` is. Before 0 and beyond the belt it slides through a mouth.
export function parcelAt(run:number,i:number,out:V){
   const d=((run+i*apart)%(row*apart)+row*apart)%(row*apart)-before,s=onMain(d,out),over=d-mainLong
   if(over>0){out.x+=s.dx*over;out.z-=s.dn*over}
   return {d,s}
}
export class Belts{
   // Up the slope is above zero. Which way the paddle lies decides for both.
   readonly speed:Record<string,number>={A:-against,B:along,main:0,chute:11,line:0,street:creep}
   // How far each of them has run, for whoever draws them.
   readonly run:Record<string,number>={A:0,B:0,main:0,chute:0,line:0,street:0}
   // The paddle: 0 as one finds it, 1 struck once.
   turned=false
   swung=9
   readonly crates:Mover[]=[]
   private wind=new V()
   private flying=false
   constructor(readonly r:Run){
      const {floor}=r
      for(let i=0;i<row;i++){const b:Mover={look:'none',x0:0,x1:0,n0:0,n1:0,y0:0,y1:0,gone:true,thin:true};this.crates.push(b);floor.movers.push(b)}
      this.reset()
   }
   get awake(){return this.r.journal.flags.has('feed')}
   reset(){this.wind.set(0,0,0);this.flying=false;if(this.awake)this.speed.main=cargo}
   flip(){this.turned=!this.turned;this.swung=0;this.r.cue('zoomRev',this.r.book.get('paddle').at)}
   // Which way the ground under him goes, if it goes anywhere.
   private drift(out:V):boolean{
      const {r}=this,h=r.hero
      out.set(0,0,0)
      if(!h.grounded)return false
      const {slope,mover,ring,beam}=r.floor.under(h.p.x,h.p.z,h.p.y)
      if(ring){
         if(ring.firm||ring.slick)return false
         out.set(ring.spin*(-h.p.z-ring.n)+(ring.vx??0),0,ring.spin*(h.p.x-ring.x)-(ring.vn??0))
      }else if(beam)out.set(-beam.spin*(-h.p.z-beam.n),0,-beam.spin*(h.p.x-beam.x))
      else if(mover)out.set(mover.vx??0,0,-(mover.vn??0))
      else if(slope?.way.belt){const v=this.speed[slope.way.belt];out.set(slope.dx*v,0,-slope.dn*v)}
      else return false
      return true
   }
   private put(){
      const p=new V()
      this.crates.forEach((b,i)=>{
         const {d,s}=parcelAt(this.run.main,i,p)
         // In the mouths nobody is pushed, or he would be stuck in there.
         b.gone=!this.awake||d<1||d>mainLong-1.1
         const h=parcel/2
         b.x0=p.x-h;b.x1=p.x+h;b.n0=-p.z-h;b.n1=-p.z+h;b.y0=p.y-.1;b.y1=p.y+parcel
         b.vx=s.dx*this.speed.main;b.vn=s.dn*this.speed.main;b.vy=s.rise*this.speed.main
      })
   }
   // Before his feet move, and after.
   step(dt:number){
      this.swung+=dt
      const {speed,run,turned}=this
      // Downhill they run faster than anybody can hop, with a parasol or not.
      speed.A=damp(speed.A,turned?along:-against,4.6,dt);speed.B=damp(speed.B,turned?-against:along,4.6,dt)
      speed.main=damp(speed.main,this.awake?cargo:0,.9,dt)
      speed.line=damp(speed.line,this.r.journal.flags.has('press')?2.2:0,1.6,dt)
      speed.street=damp(speed.street,this.r.journal.flags.has('spineOn')?0:creep,1.6,dt)
      for(const k in run)run[k]+=speed[k]*dt
      const {hero:h,floor}=this.r,on=h.grounded?floor.under(h.p.x,h.p.z,h.p.y).mover:undefined
      this.put()
      // A crate takes whoever stands on it along, up the slopes as well.
      if(on&&this.crates.includes(on))h.p.y=on.y1
   }
   after(dt:number){
      const {r,wind}=this,h=r.hero,to=this.next
      if(h.grounded){
         this.flying=false
         if(this.drift(to))wind.copy(to);else wind.multiplyScalar(Math.exp(-dt*9))
      }else{
         this.flying=true
         // Under the parasol the air soon has him to itself, but not while he
         // still struggles against where he comes from.
         wind.multiplyScalar(Math.exp(-dt*(r.glide.up&&wind.x*h.v.x+wind.z*h.v.z>0?2.4:.35)))
      }
      if(wind.lengthSq()<1e-4){wind.set(0,0,0);return}
      // In the gutter nobody runs. One sits down and looks where it goes.
      const {ring,beam}=h.grounded?r.floor.under(h.p.x,h.p.z,h.p.y):{ring:undefined,beam:undefined}
      if(ring)h.yaw-=ring.spin*dt
      if(beam)h.yaw+=beam.spin*dt
      if(h.grounded&&wind.length()>8.6)h.yaw+=wrap(Math.atan2(wind.x,wind.z)-h.yaw)*(1-Math.exp(-dt*9))
      const x=h.p.x,z=h.p.z
      r.floor.move(h.p,wind.x*dt,wind.z*dt)
      // Against a wall there is nothing left of it.
      if(Math.hypot(h.p.x-x,h.p.z-z)<wind.length()*dt*.3)wind.multiplyScalar(this.flying?0:1)
   }
   private next=new V()
   get carrying(){return this.wind.length()}
   get way(){return this.wind}
}
export type {Slope}
void boxed;void feedY
