import {V} from '../../src/math'
import {drum} from '../stage/hollow'
import type {Aim} from '../../src/gameplay/errands'
import type {Run} from './run'

// She sleeps. What happens when she does not any more is still to be told.
export class Dreamer{
   readonly p=new V(0,13,0)
   yaw=0;lines=0;saying=0;sentence=0
   story?:'before'|'after'
   get battling(){return this.r.colossus?.up??false}
   /** So many bars of her song are still to be found. */
   get hp(){return this.r.colossus?.left??5}
   get song(){return this.r.journal.flags.has('songGate')}
   /** Is he at the drum, with its song and with wings on his feet? */
   get inTune(){
      const {r}=this,{flags}=r.journal,{p}=r.hero
      return !this.song&&flags.has('zilly')&&flags.has('vines')&&r.journal.carries('boots')&&p.y<4&&Math.hypot(p.x,p.z+drum.n)<3.6
   }
   /** Boom… ba-boom. She has heard it. */
   rouse(){
      const {r}=this
      r.journal.flags.add('songGate');r.dirty=true;r.cue('heartbeat',r.hero.p)
      r.colossus.rouse()
   }
   /** Where the heart lies, and when he took it. */
   readonly gift=new V();picked=-9
   constructor(readonly r:Run){}
   reset(){this.story=undefined}
   proceed(){this.story=undefined}
   step(_dt:number){}
   objective():Aim{return {at:this.p,hint:'Listen'}}
}
