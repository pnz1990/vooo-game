import {V} from '../../src/math'
import type {Aim} from '../../src/gameplay/errands'
import type {Run} from './run'

// She sleeps. What happens when she does not any more is still to be told.
export class Dreamer{
   readonly p=new V(0,13,0)
   yaw=0;hp=5;lines=0;saying=0;sentence=0
   story?:'before'|'after'
   battling=false
   inTune=false
   song=false
   constructor(readonly r:Run){}
   reset(){this.story=undefined;this.battling=false}
   proceed(){this.story=undefined}
   step(_dt:number){}
   objective():Aim{return {at:this.p,hint:'Listen'}}
}
