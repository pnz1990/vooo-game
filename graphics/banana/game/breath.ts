import {clamp,damp} from '../../src/math'
import {breath,flues} from '../stage/roofs'
import type {Run} from './run'
import type {Shift} from './shift'

// Warm air out of the flues. It rises as long as there is a fire below, and by
// night the fires are banked. It carries whoever holds a parasol over his head.
// Two of them breathe in turns.
export class Breath{
   readonly high=flues.map(()=>0)
   t=0
   // How much of him the air has at the moment, and which one it is.
   riding=0
   which=-1
   constructor(readonly r:Run,readonly shift:Shift){}
   blows(i:number){
      const o=flues[i]
      if(!this.shift.day||o.needs&&!this.r.journal.flags.has(o.needs))return false
      if(o.beat===undefined)return true
      const long=breath.on+breath.off,at=(this.t+o.beat*long/2)%long
      return at<breath.on
   }
   reset(){flues.forEach((_,i)=>{this.high[i]=this.blows(i)?1:0});this.riding=0;this.which=-1}
   step(dt:number){this.t+=dt;flues.forEach((_,i)=>{this.high[i]=damp(this.high[i],Number(this.blows(i)),2.6,dt)})}
   lift(dt:number,steering:boolean){
      const {r}=this,{p,v,grounded}=r.hero
      let up=0
      flues.forEach((o,i)=>{
         if(this.high[i]<.3||p.y<o.y-.4||p.y>o.top+1)return
         const x=o.x-p.x,n=o.n+p.z,d=Math.hypot(x,n)
         if(d>o.r)return
         up=1;this.which=i
         if(!r.glide.up){if(!grounded)r.trail.once('puff','Such a wind! Hold [jump] in the air, and the parasol will catch it.',4.2);return}
         v.y=damp(v.y,clamp((o.top-p.y)*1.9,-1.85,10.4*this.high[i]),6.5,dt)
         // It holds him in the middle, as long as he does not want to go.
         if(!steering){v.x+=x*2.6*dt;v.z-=n*2.6*dt;v.x*=1-.9*dt;v.z*=1-.9*dt}
      })
      this.riding=damp(this.riding,up*Number(r.glide.up),6,dt)
      if(this.riding<.01)this.which=-1
   }
}
