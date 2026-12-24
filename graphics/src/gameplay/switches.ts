interface SwitchRun{
   journal:{flags:Set<string>}
   t:number
   dirty:boolean
   speak(message:string,time:number,id:string):void
}
export interface Gate{id:string;needs?:readonly string[]}

/** Save identity is the authored id. Open times drive the local animation
 * and never leak into a save. Use trigger for a one-shot action, unlock to
 * deliberately replay an animation that is already known. */
export class Switchboard<R extends SwitchRun>{
   readonly opened=new Map<string,number>()
   readonly seen=new Set<string>()
   constructor(readonly r:R,private readonly hintSeconds=4.1){}
   unlocked(o:{id:string}){return this.r.journal.flags.has(o.id)}
   ready(o:Gate){return !o.needs||o.needs.every(id=>this.r.journal.flags.has(id))}
   remaining(needs:readonly string[]){
      let count=0
      for(const id of needs)if(!this.r.journal.flags.has(id))count++
      return count
   }
   unlock(o:{id:string}){
      this.opened.set(o.id,this.r.t)
      this.r.journal.flags.add(o.id)
      this.r.dirty=true
   }
   trigger(o:Gate){
      if(this.unlocked(o)||!this.ready(o))return false
      this.unlock(o)
      return true
   }
   /** For mechanisms with a reversible state, such as day and night. */
   toggle(o:Gate){
      if(!this.ready(o))return false
      if(!this.unlocked(o))this.unlock(o)
      else{
         this.r.journal.flags.delete(o.id)
         this.opened.delete(o.id)
         this.r.dirty=true
      }
      return true
   }
   restore(o:{id:string}){
      if(this.unlocked(o))this.opened.set(o.id,-8)
      else this.opened.delete(o.id)
   }
   once(key:string,message:string,time=this.hintSeconds){
      if(this.seen.has(key))return
      this.seen.add(key)
      this.r.speak(message,time,key)
   }
}
