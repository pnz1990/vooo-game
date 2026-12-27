import type {Sfx} from '../../../src/audio/audio'
import {V} from '../math'
import {Player,type Orders} from '../gameplay/player'
import type {Fall} from '../gameplay/party'
import {Patrol,meetRoller,type PatrolPath} from '../gameplay/enemies'
import {Switchboard} from '../gameplay/switches'
import {Coast,type Plan} from './coast'
import {tick} from '../../shell/motion'

export interface Page{
   flags:string[]
   clock:number
   hearts:number
}
export type StoragePort=Pick<Storage,'getItem'|'setItem'|'removeItem'>
export const saveKey=(id:string)=>'vooo.workshop.v1.'+id
export class Notebook{
   readonly flags=new Set<string>(['shield'])
   readonly inventory=new Set<string>()
   clock=0
   hearts=3
   get maxHearts(){return 3+Number(this.flags.has('container'))}
   constructor(readonly id:string,private readonly store?:StoragePort){
      if(!/^[a-z][a-z0-9-]{0,47}$/.test(id))throw new Error('Invalid level id')
      try{
         const page:Page=JSON.parse(store?.getItem(saveKey(id))||'null')
         if(!page||!Array.isArray(page.flags)||!page.flags.every(flag=>typeof flag==='string'))return
         for(const flag of page.flags)this.flags.add(flag)
         if(Number.isFinite(page.clock)&&page.clock>=0)this.clock=page.clock
         if(Number.isInteger(page.hearts)&&page.hearts>=1&&page.hearts<=this.maxHearts)this.hearts=page.hearts
      }catch{ /* A private window can still play. */ }
   }
   save(){
      const {clock,hearts,flags}=this
      try{this.store?.setItem(saveKey(this.id),JSON.stringify({flags:[...flags],clock,hearts}))}catch{ /* stay in memory */ }
   }
   erase(){try{this.store?.removeItem(saveKey(this.id))}catch{ /* no persistent storage */ }}
}

class Guide extends Switchboard<Journey>{
   ember=0
   guide?:V
   ride?:object
   prize?:never
}

export interface Cue{kind:Sfx;at:V}
export type Walker=Patrol<PatrolPath&{id:string}>
export const distance=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)

/** A small, playable chapter base. Story routes decide what to do before
 * movement, on contact, and at a checkpoint. A draft has a private notebook,
 * so opening one can never write to a player's campaign. */
export abstract class Journey{
   readonly journal:Notebook
   readonly floor:Coast
   readonly hero:Player
   readonly trail=new Guide(this)
   readonly book={items:[]}
   readonly enemies:Walker[]=[]
   readonly sounds:Cue[]=[]
   t=0
   chapter=0
   dirty=false
   sayFor=0
   message=''
   down=0
   combo=0
   kills=0
   flash=-10
   spill?:Fall
   constructor(readonly map:Plan,store?:StoragePort){
      this.journal=new Notebook(map.id,store)
      this.floor=new Coast(map)
      this.hero=new Player(this.floor,kind=>this.cue(kind,this.hero.p))
      this.hero.set(this.floor.place(map.spawn),Math.PI-map.heading)
   }
   get done(){return this.journal.flags.has('container')}
   abstract get goal():string
   abstract get target():V|undefined
   get prompt():string{return ''}
   get talking(){return false}
   protected before(_dt:number){}
   protected abstract after(o:Orders,dt:number):void
   protected respawn(){this.hero.set(this.floor.place(this.map.spawn),Math.PI-this.map.heading)}
   retry(){
      this.down=0
      this.spill=undefined
      this.combo=this.sayFor=0
      this.respawn()
      this.hero.immune=1.25
      this.cue('respawn',this.hero.p)
   }
   protected patrol(id:string,def:PatrolPath){
      const actor=new Patrol({...def,id},this.enemies.length)
      actor.patrol(0,this.floor)
      if(this.journal.flags.has(id))actor.hit=9
      this.enemies.push(actor)
      return actor
   }
   save(){this.journal.save();this.dirty=false}
   cue(kind:Sfx,p:V){
      if(this.sounds.length<32)this.sounds.push({kind,at:p.clone()})
   }
   speak(message:string,time=3){
      this.sayFor=time;this.message=message
   }
   hurt(from:V){
      const h=this.hero
      if(this.down||h.immune>0)return
      this.cue('hurt',h.p)
      this.flash=this.t
      h.immune=1.65;h.stun=.24
      h.push.subVectors(h.p,from).setY(0).normalize().multiplyScalar(5.2)
      h.leap('hurt',4.31)
      if(--this.journal.hearts<=0){
         this.down=.84;this.journal.hearts=this.journal.maxHearts
      }
      this.dirty=true
   }
   step(o:Orders){
      if(this.talking){
         if(o.interact||o.jump)this.after(o,0)
         return
      }
      this.t+=tick
      this.journal.clock+=tick
      this.sayFor=Math.max(0,this.sayFor-tick)
      if(this.down>0){
         if(this.spill)this.spill.age+=tick
         this.down=Math.max(0,this.down-tick)
         if(this.down===0)this.retry()
         return
      }
      this.before(tick)
      const h=this.hero
      h.step(tick,o,this.journal.flags.has('shield'))
      if(h.grounded)this.combo=0
      if(h.p.y<.025){
         this.down=.74
         this.spill={at:h.p.clone(),back:h.safe.clone(),water:true,age:0,speed:-h.v.y}
         this.cue('splash',h.p)
         return
      }
      for(const e of this.enemies){
         e.patrol(tick,this.floor)
         if(e.hit>=0)continue
         meetRoller(this,e,o.hold)
         if(e.hit>=0)this.trail.trigger(e.def)
      }
      if(!this.down)this.after(o,tick)
   }
}
