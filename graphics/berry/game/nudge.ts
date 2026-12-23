import type {V} from '../../src/math'
import type {Journal} from './journal'

// Half a minute at the same riddle, and Pip says how it is done. After that he
// waits longer, because somebody may just be enjoying the view. Every island
// has a table of its own, from the goal in the corner to the way it is
// reached. A goal that ends in … stands for all that begin like it.
export const patience=30,again=55
interface Stuck{
   readonly journal:Journal
   readonly sayFor:number
   objective():{at:V;hint:string}
   speak(text:string,seconds?:number):void
}
export function tipFor(tips:Record<string,string>,hint:string){
   if(tips[hint])return tips[hint]
   for(const k in tips)if(k.endsWith('…')&&hint.startsWith(k.slice(0,-1)))return tips[k]
}
export class Tips{
   private waited=new Map<string,number>()
   private deeds=-1
   private rest=0
   // Where he flies to while he says it.
   call?:V
   // `busy` is when he had better keep quiet.
   constructor(readonly r:Stuck,readonly tips:Record<string,string>,readonly busy:()=>boolean){}
   reset(){this.call=undefined}
   step(tick:number){
      // Four times a second is often enough to ask.
      this.rest+=tick
      if(this.rest<.25)return
      const dt=this.rest,{r}=this,{journal:j}=r,deeds=j.flags.size+j.completed*1000
      this.rest=0
      if(deeds!==this.deeds){this.deeds=deeds;this.waited.clear()}
      if(this.busy())return
      const aim=r.objective(),tip=tipFor(this.tips,aim.hint)
      if(!tip)return
      const was=this.waited.get(aim.hint)??0,now=was+dt
      // Never into the middle of something else he is saying.
      if(now>=patience&&r.sayFor>0){this.waited.set(aim.hint,patience-1);return}
      if(now<patience){this.waited.set(aim.hint,now);return}
      this.waited.set(aim.hint,patience-again)
      r.speak(tip,6)
      this.call=aim.at.clone()
   }
}
