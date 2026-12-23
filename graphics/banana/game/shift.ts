import {clamp,smooth} from '../../src/math'
import {hourAt} from './sky'
import type {Place} from './places'
import type {Run} from './run'

// When the big clock stopped, the shift stopped with it, and nobody has gone
// home since. Now it goes again, and on every roof there is a time clock. One
// blow, and the next shift begins: the sun runs over the sky as fast as the
// hands run round, and it is night, or it is day.
export const dayHour=11.1,nightHour=22.3,race=2.7
export class Shift{
   // How long ago the last one began.
   since=99
   private from=0
   private to=0
   // Which clock was struck last, and when.
   readonly struck=new Map<string,number>()
   constructor(readonly r:Run){}
   get on(){return this.r.journal.flags.has('pendulum')}
   get night(){return this.r.journal.flags.has('nightShift')}
   get racing(){return this.since<race}
   // What the machines go by: it is only day or night once the sun is there.
   get day(){return this.on&&!this.night&&this.since>race*.62}
   get dark(){return this.on&&this.night&&this.since>race*.62}
   private rest(clock:number){return (this.night?nightHour:dayHour)+.8*Math.sin(clock*.011)}
   hour(clock:number){
      if(!this.on)return hourAt(clock)
      const rest=this.rest(clock)
      if(!this.racing)return rest%24
      const f=clamp(this.since/race)
      return (this.from+(this.to-this.from)*smooth(0,1,f)+(rest-(this.to%24))*f)%24
   }
   // The sun never goes back.
   private run(){
      const {r}=this
      this.to=this.night?nightHour:dayHour
      while(this.to<this.from+2)this.to+=24
      this.since=0
      void r
   }
   // Somebody has cut the big clock loose. The first shift is the day shift.
   start(){
      this.from=hourAt(this.r.journal.clock)
      this.r.journal.flags.add('pendulum');this.r.journal.flags.delete('nightShift');this.run()
   }
   punch(o:Place){
      const {r}=this,{flags}=r.journal
      this.struck.set(o.id,r.t)
      r.cue('bellRing',o.at)
      if(!this.on||this.since<race+.25)return false
      this.from=this.hour(r.journal.clock)
      if(this.night)flags.delete('nightShift');else flags.add('nightShift')
      r.dirty=true;this.run();r.cue('zoomRev',o.at)
      return true
   }
   reset(){this.since=99}
   step(dt:number){this.since+=dt}
}
