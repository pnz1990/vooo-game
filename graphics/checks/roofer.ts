import {Journal} from '../banana/game/journal'
import {tick} from '../banana/game/run'
import {at} from '../banana/stage/plan'
import {Hand} from './foreman'

// Somebody who has come as far as the clock, with everything he found on the
// way, and who knows how to handle a parasol.
const armed=['westSwitch','eastSwitch','feed','light1','press','steam','wheelS','wheelM','wheelL','lift','rootsOpen','sword','doorCut','gateCut','wheelF','light2','light3','tunnel','liftUp','shaft','clock','airA','airB','airC','spineOn','gift1','gift2','gift3','gift4','gift5','gift6','light4']
export function roofer(where:[number,number,number],...flags:string[]){
   const j=new Journal();j.completed=4;j.checkpoint='light4'
   for(const f of [...armed,...flags])j.flags.add(f)
   const h=new Hand(j)
   h.run.hero.set(at(...where),0);h.run.trail.reset();h.run.hero.immune=0;h.wait(.3)
   return h
}
// Hold the parasol and steer there, until `done`.
export function sail(h:Hand,x:number,n:number,done:()=>boolean,patience=30,dash=false){
   const {hero}=h.run
   for(let t=0;t<patience;t+=tick){
      if(done())return true
      const go=Math.hypot(hero.p.x-x,-hero.p.z-n)>.35?h.towards(x,n):{east:0,north:0}
      h.step({...go,hold:true,dash,jump:!hero.grounded&&!h.run.glide.up&&hero.v.y<-.2&&hero.hops>1})
   }
   return false
}
export const jump=(h:Hand,x:number,n:number)=>{h.step({...h.towards(x,n),jump:true,hold:true});for(let t=0;t<1&&h.run.hero.v.y>.4;t+=tick)h.step({...h.towards(x,n),hold:true});h.step({...h.towards(x,n),jump:true,hold:true});for(let t=0;t<1&&h.run.hero.v.y>.2;t+=tick)h.step({...h.towards(x,n),hold:true})}
