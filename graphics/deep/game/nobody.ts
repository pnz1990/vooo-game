import {V} from '../../src/math'

// Stands in for the guardian until there is one (`Guardian` in src/gameplay/guardian.ts).
export class Nobody{
   readonly p=new V(0,-90,0)
   yaw=0;hp=3;lines=0;saying=0;sentence=0
   story?:'before'|'after'
   readonly battling:boolean=false
   readonly inTune:boolean=false
   readonly song:boolean=false
   proceed(){this.story=undefined}
   reset(){}
   step(_dt:number){}
}
