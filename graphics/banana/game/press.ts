import {clamp,smooth} from '../../src/math'
import {bodyHeight} from '../../src/gameplay/contact'
import {press} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// The stamping line. Five stamps come down on a belt that runs against him,
// each on its own beat of the march. While the line stands still all of them
// are down, and nobody gets past.
export const beat=60/108
export const low=press.y+.05,travel=4.35,tall=1.5
// On which beat of the bar each of them strikes.
export const strikes=[0,2,1,3,2]
export class Press{
   readonly heads:Mover[]
   // Time since the line was started.
   age=0
   running=false
   // How long ago each of them struck, for the dust and the shaking.
   readonly struck=press.stamps.map(()=>9)
   constructor(readonly r:Run){
      this.heads=press.stamps.map(x=>({look:'none',x0:x-press.half,x1:x+press.half,n0:press.mid-press.wide,n1:press.mid+press.wide,y0:low,y1:low+tall,thin:true}))
      r.floor.movers.push(...this.heads)
      this.reset()
   }
   reset(){this.running=this.r.journal.flags.has('press');this.age=this.running?90:0;this.place()}
   start(){this.running=true;this.age=0}
   // Between 0, down, and 1, up. It lifts slowly, trembles, and falls.
   high(i:number,age=this.age){
      const f=age/beat-strikes[i]
      if(!this.running||f<0)return 0
      const k=f%4
      if(k<.45)return 0
      if(k<1.7)return smooth(.45,1.7,k)
      if(k<3.5)return 1-.02*smooth(2.9,3.5,k)*(1+Math.sin(k*52))
      return 1-((k-3.5)/.5)**2
   }
   private place(){this.heads.forEach((b,i)=>{b.y0=low+travel*this.high(i);b.y1=b.y0+tall})}
   step(dt:number){
      const {r}=this,h=r.hero,was=this.age
      for(let i=0;i<5;i++)this.struck[i]+=dt
      if(!this.running)return
      this.age+=dt;this.place()
      const n=-h.p.z,near=h.p.x>press.x0-24&&h.p.x<press.x1+24&&Math.abs(n-press.mid)<26&&h.p.y<34
      for(let i=0;i<5;i++){
         const a=(was/beat-strikes[i])/4,b=(this.age/beat-strikes[i])/4
         if(b>=1&&Math.floor(b)>Math.floor(a)){this.struck[i]=0;if(near)r.cue('thud',h.p.clone().set(press.stamps[i],press.y,-press.mid))}
         // Whoever stands below when it comes down is flat for a moment.
         const o=this.heads[i]
         if(this.high(i)>.985||h.p.y>press.y+2||h.p.y<press.y-.6||Math.abs(n-press.mid)>press.wide+.3)continue
         const d=h.p.x-press.stamps[i]
         if(Math.abs(d)>press.half+.2||o.y0>h.p.y+bodyHeight||b-Math.floor(b)<.45)continue
         h.p.x=press.stamps[i]+(d<0?-1:1)*(press.half+.42);h.last.copy(h.p)
         if(!r.trail.busy&&!h.immune){r.trail.flat=0;r.hurt(h.p.clone().setX(press.stamps[i]),false,2.4)}
      }
   }
}
void clamp
