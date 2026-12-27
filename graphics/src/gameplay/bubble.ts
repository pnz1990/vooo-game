import type {V} from '../math'
import type {Sfx} from '../../../src/audio/audio'

// The Bubble Spell. For a minute nothing can hurt him, and if he falls into something the bubble floats him back. After
// that it has to rest. Next to a guardian it bursts: somebody as large as that is too much for a bubble.
export const lasts=60,rests=45
interface Blower{
   readonly journal:{carries(tool:string):boolean}
   readonly hero:{p:V;immune:number}
   readonly jan?:{battling?:boolean}
   cue(kind:Sfx,at:V):void
   speak(text:string,time?:number):void
}
export class Bubble{
   /** Seconds it still holds, and seconds until there is breath for the next. */
   left=0;rest=0
   /** Since it was blown, since it was last hit, since it burst. */
   age=9;dent=9;burst=9
   constructor(private readonly r:Blower){}
   get known(){return this.r.journal.carries('bubble')}
   get up(){return this.left>0}
   reset(){this.left=0;this.burst=9}
   cast(){
      const {r}=this;if(!this.known||this.up)return false
      if(r.jan?.battling){r.speak('Pop! Somebody that large is too much for a bubble. We have to look out for ourselves.',3.6);r.cue('bubblePop',r.hero.p);this.burst=0;return false}
      if(this.rest>0){r.speak(`Out of breath. Another ${Math.ceil(this.rest)} seconds, and there will be a new bubble.`,2.4);return false}
      this.left=lasts;this.age=0;this.dent=9;r.cue('bubbleOn',r.hero.p);return true
   }
   /** Something wants to hurt him. True if the bubble took it. */
   holds(){if(!this.up)return false;if(this.dent>.5)this.r.cue('boing',this.r.hero.p);this.dent=0;return true}
   pop(){if(!this.up)return;this.left=0;this.rest=rests;this.burst=0;this.r.cue('bubblePop',this.r.hero.p)}
   step(dt:number){
      this.age+=dt;this.dent+=dt;this.burst+=dt
      if(this.rest>0){this.rest-=dt;if(this.rest<=0&&this.known)this.r.cue('silverNote',this.r.hero.p)}
      if(!this.up)return
      this.left-=dt
      if(this.r.jan?.battling||this.left<=0){this.left=Math.max(.001,this.left);this.pop()}
   }
}
