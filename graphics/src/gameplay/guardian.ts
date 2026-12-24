import {clamp,type V} from '../math'
import type {Player} from './player'

interface Encounter{
   hero:Player
   t:number
   chapter:number
   sayFor:number
   dirty:boolean
   journal:{flags:Set<string>;hearts:number;readonly maxHearts:number}
   trail:{guide?:V}
   speak(text:string,time:number):void
   cue(kind:'bossHit'|'bossDefeat'|'heartContainer',p:V,tone?:number,phrase?:number):void
}
export interface Memory{
   id:string
   phrases:number
   reward:string
   duration?:number
   immune?:number
}
type Talk='before'|'after'
type Common=Talk|'friend'

/** Shared encounter lifecycle. A chapter decides when a hit is allowed, how
 * to telegraph it, and where to go once a phrase has been remembered. */
export abstract class Guardian<R extends Encounter,P extends string>{
   abstract readonly p:V
   abstract readonly gift:V
   private readonly memory:Memory
   phase:P|Common
   age=0
   span=1
   hp:number
   bloom=-9
   phraseAt=-9
   picked=-9
   // Conversation runs on a separate clock, preserving attack timing and
   // the player's remaining immunity for both reading and skipping a line.
   lines=0
   saying=0
   sentence=0
   story?:Talk
   protected constructor(readonly r:R,initial:P,memory:Memory){
      if(!Number.isInteger(memory.phrases)||memory.phrases<1)throw new Error('Missing guardian phrases')
      this.phase=initial
      this.memory=memory
      this.hp=memory.phrases
   }
   get song(){return this.r.journal.flags.has('songGate')}
   get awake(){return this.r.journal.flags.has(this.memory.id)}
   get f(){return clamp(this.age/this.span)}
   change(phase:P|Common,seconds=1){this.phase=phase;this.age=0;this.span=seconds}
   protected resetMemory(){
      this.story=undefined
      this.hp=this.awake?0:this.memory.phrases
      this.bloom=this.phraseAt=this.picked=-9
      this.age=0;this.span=1
   }
   protected face(key:Talk,yaw:number){
      const {r}=this,h=r.hero
      this.change(key)
      this.lines=this.saying=this.sentence=0
      this.story=key
      r.chapter=r.sayFor=0
      h.pace=h.spin=h.stride=0
      h.guard=false
      h.yaw=yaw+Math.PI
      h.v.setScalar(0)
      h.push.setScalar(0)
      r.trail.guide=this.p
   }
   protected abstract begin():void
   // Skip and the last line both enter the same state.
   proceed(){
      this.story=undefined
      if(this.phase==='before')this.begin()
      else if(this.phase==='after'){
         const {r,memory}=this
         r.journal.flags.add('memory')
         r.dirty=true
         this.change('friend')
         r.speak(memory.reward,memory.duration??4)
         r.trail.guide=this.gift
      }
   }
   protected regain(at:V){
      if(this.hp<=0||this.awake)return false
      const {r,memory}=this
      this.hp--
      this.phraseAt=r.t
      r.cue('bossHit',at,undefined,memory.phrases-1-this.hp)
      r.hero.leap('stomp',9.16)
      r.hero.immune=memory.immune??1.25
      if(!this.hp){
         r.journal.flags.add(memory.id)
         r.dirty=true
         this.bloom=r.t
         r.cue('bossDefeat',this.p)
      }
      return true
   }
   collect(radius=1.25,height=1){
      const {r,gift}=this,{journal:j,hero:h}=r
      if(!j.flags.has('memory')||j.flags.has('container'))return false
      if(Math.abs(h.p.y-gift.y)>height||Math.hypot(h.p.x-gift.x,h.p.z-gift.z)>radius)return false
      j.flags.add('container')
      j.hearts=j.maxHearts
      this.picked=r.t
      r.cue('heartContainer',h.p)
      r.dirty=true
      return true
   }
}

interface Finale extends Omit<Encounter,'cue'|'journal'>{
   journal:Encounter['journal']&{checkpoint:string}
   checkpointTime:number
   showEnd:boolean
   cue(kind:'checkpoint'|'levelComplete',p:V):void
}
/** A chapter may add a dance or another coda before calling this. */
export function finishAt(r:Finale,checkpoint:string,at:V){
   const {journal:j,hero:h}=r
   j.flags.add('home')
   j.checkpoint=checkpoint
   j.hearts=j.maxHearts
   r.cue('checkpoint',at)
   r.cue('levelComplete',h.p)
   h.set(h.p,h.yaw)
   r.chapter=r.sayFor=0
   r.checkpointTime=r.t
   r.dirty=r.showEnd=true
}
