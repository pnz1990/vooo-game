import type {V} from '../math'
import type {Sfx} from '../../../src/audio/audio'

// How long he can stay down. With the bubble round him, or the Sea Pearl from the bay, as long as he likes. Otherwise he
// holds his breath, and when that is used up the sea carries him back to where he last stood.
export const holds=16
interface Diver{
   readonly hero:{p:V;swim:number;wet:number}
   readonly journal:{carries(tool:string):boolean}
   readonly bubble:{readonly up:boolean}
   cue(kind:Sfx,at:V):void
   speak(text:string,time?:number):void
   once?(key:string,text:string):void
}
export class Breath{
   left=holds
   /** Is it being used up just now? */
   short=false
   private warned=0
   constructor(private readonly r:Diver){}
   reset(){this.left=holds;this.short=false;this.warned=0}
   /** From 0 to 1, and 1 again for whoever needs none. */
   get full(){return this.left/holds}
   /** True once there is none left. */
   step(dt:number){
      const {r}=this,{hero}=r,under=hero.swim===2||!hero.swim&&hero.wet>=.93
      this.short=under&&!r.bubble.up&&!r.journal.carries('gills')
      if(!this.short){this.left=Math.min(holds,this.left+dt*9);if(this.left>=holds*.6)this.warned=0;return false}
      this.left-=dt
      const beat=this.left<2.4?3:this.left<4.4?2:this.left<6.4?1:0
      if(beat>this.warned){this.warned=beat;r.cue('breathLow',hero.p);if(beat===1)r.speak('Air! Up we go, quickly. Hold jump.',2.2)}
      return this.left<=0
   }
}
