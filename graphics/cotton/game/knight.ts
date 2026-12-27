import {V} from '../../src/math'
import type {Aim} from '../../src/gameplay/errands'
import type {Run} from './run'

// Who comes up out of the lake is still to be told.
export class Knight{
   readonly p=new V(2,-3,0)
   yaw=0;hp=6;lines=0;saying=0;sentence=0
   story?:'before'|'after'
   battling=false
   readonly gift=new V();picked=-9
   constructor(readonly r:Run){}
   get song(){return this.r.journal.flags.has('songGate')}
   /** Is he by the lake, with its song, and is the lake waiting for it? */
   get inTune(){const {r}=this;return !this.song&&r.great?.all&&r.journal.flags.has('lullaby')&&Math.hypot(r.hero.p.x-2,r.hero.p.z)<30}
   reset(){this.story=undefined;this.battling=false}
   proceed(){this.story=undefined}
   step(_dt:number){}
   objective():Aim{return {at:this.p,hint:'Play the Lantern Lullaby by the lake'}}
}
