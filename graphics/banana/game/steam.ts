import {clamp,damp} from '../../src/math'
import {vents} from '../stage/plan'
import type {Run} from './run'

// One boiler and two vents. What it gives is shared between those that are
// open: one alone blows him up to the roof, and with both neither gets far.
// A valve turns by hand, or from afar with a pebble.
export const strong=14.6,wide=1.55
export class Steam{
   // How high each of them blows at the moment.
   readonly high=[0,0]
   open=[true,false]
   readonly turned=[9,9]
   // Is he being blown up just now, and by how much.
   riding=0
   constructor(readonly r:Run){
      const saved=[...r.journal.flags].find(f=>f.startsWith('vents:'))?.slice(6)
      if(saved)this.open=[saved.includes('A'),saved.includes('B')]
      this.reset()
   }
   get on(){return this.r.journal.flags.has('steam')}
   goal(i:number){const n=Number(this.open[0])+Number(this.open[1]);return this.on&&this.open[i]?strong/n:0}
   reset(){for(const i of [0,1])this.high[i]=this.goal(i);this.riding=0}
   turn(i:number){
      const {r}=this
      this.open[i]=!this.open[i];this.turned[i]=0
      for(const f of [...r.journal.flags])if(f.startsWith('vents:'))r.journal.flags.delete(f)
      r.journal.flags.add('vents:'+(this.open[0]?'A':'')+(this.open[1]?'B':''));r.dirty=true
      r.cue('zoomRev',r.book.get(vents[i].id).at)
   }
   step(dt:number){for(const i of [0,1]){this.turned[i]+=dt;this.high[i]=damp(this.high[i],this.goal(i),1.9,dt)}}
   // After the air has had its say, and before he moves.
   lift(dt:number){
      const {r}=this,{hero:h}=r,{p,v}=h
      let up=0
      for(const [i,o] of vents.entries()){
         const top=o.y+this.high[i]
         if(this.high[i]<1||p.y<o.y-.3||p.y>top+1||Math.hypot(p.x-o.x,-p.z-o.n)>wide)continue
         up=1
         if(!r.glide.up){if(!h.grounded&&r.t>1)r.trail.once('puff','Such a wind! Hold [jump] in the air, and the parasol will catch it.',4.2);continue}
         v.y=damp(v.y,clamp((top-p.y)*1.9,-1.85,7.2),7.5,dt)
      }
      this.riding=damp(this.riding,up*Number(r.glide.up),6,dt)
   }
}
