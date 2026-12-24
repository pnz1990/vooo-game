export type Answer='ignored'|'wrong'|'advance'|'solved'

/** An ordered puzzle can reset on a wrong answer or keep every success.
 * Ignore a double hit unless the next note really is a repeated note. */
export class Sequence<T>{
   private cursor=0
   constructor(readonly steps:readonly T[],readonly miss:'restart'|'keep'='restart'){
      if(!steps.length)throw new Error('A sequence needs at least one step')
   }
   get progress(){return this.cursor}
   get complete(){return this.cursor===this.steps.length}
   get next():T|undefined{return this.steps[this.cursor]}
   restore(n:number){
      if(!Number.isInteger(n)||n<0||n>this.steps.length)throw new Error('Invalid sequence position')
      this.cursor=n
   }
   play(value:T):Answer{
      if(this.complete)return 'ignored'
      if(this.next===value){
         this.cursor++
         return this.complete?'solved':'advance'
      }
      if(this.cursor&&this.steps[this.cursor-1]===value)return 'ignored'
      if(this.miss==='restart')this.cursor=0
      return 'wrong'
   }
}

/** A stepped lock that survives save, respawn and partially imported
 * journals. The journal is authoritative, including gaps in a route. */
export class KeyOrder<T extends {id:string}>{
   constructor(readonly steps:readonly T[],readonly flags:ReadonlySet<string>){}
   get next():T|undefined{return this.steps.find(step=>!this.flags.has(step.id))}
   play(step:T,activate:(step:T)=>void):Answer{
      if(this.flags.has(step.id))return 'ignored'
      if(this.next?.id!==step.id)return 'wrong'
      activate(step)
      return this.next?'advance':'solved'
   }
}
