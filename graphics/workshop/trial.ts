import {at} from '../src/math'
import {Guardian} from '../src/gameplay/guardian'
import {Lift} from '../src/gameplay/platforms'
import type {Orders} from '../src/gameplay/player'
import {Sequence} from '../src/gameplay/puzzles'
import {Journey,distance,type StoragePort} from '../src/level/journey'
import type {Place} from '../src/level/coast'
import {map} from './level'

// Everything in this file belongs to the example. There is no entry in
// the story ledger and there are no chapter numbers in the shared runtime.
const entry={id:'sun'}
export const bells:Place[]=[[-4,22.8],[0,26.9],[4.2,22.8]]
export const terrace={x0:-4.3,x1:8.3,n0:31,n1:43.6,y0:5.84,y1:6.38}
const seat=at(2,38.6,terrace.y1)
const lower=at(2,29.35,1.48)
const upper=at(2,32.7,terrace.y1)

export class Chime extends Guardian<Trial,'rest'|'wind'|'ring'|'bow'|'recoil'>{
   readonly p=seat.clone()
   readonly gift=at(2,37.1,terrace.y1)
   radius=0
   hit=false
   constructor(r:Trial){
      super(r,'rest',{id:'chime',phrases:2,reward:'The bell is singing! Pick up the heart.'})
      this.reset()
   }
   reset(){
      this.resetMemory()
      this.p.copy(seat);this.radius=0
      this.change(this.awake?'friend':'rest')
      if(this.awake&&!this.r.journal.flags.has('memory'))this.talk('after')
   }
   private talk(key:'before'|'after'){
      const h=this.r.hero
      this.face(key,Math.atan2(h.p.x-this.p.x,h.p.z-this.p.z))
   }
   protected begin(){
      this.change('wind',2.4)
      this.r.cue('bossWake',this.p)
   }
   get hint(){
      switch(this.phase){
         case 'before':return 'Jump over my golden ring. When I bow, bounce on my cap!'
         case 'after':return 'I remember that sound. It’s the wind in the orchard!'
         case 'rest':return 'Meet the bell keeper'
         case 'wind':return 'Get ready to jump over the ring'
         case 'ring':return 'Jump over the golden ring!'
         case 'bow':return 'Bounce on the keeper’s cap!'
         case 'recoil':return 'One more bounce to go'
         case 'friend':return 'Pick up the Heart Container'
      }
   }
   step(dt:number,o:Orders){
      const {hero:h}=this.r
      if(this.story){if(o.interact||o.jump)this.proceed();return}
      this.age+=dt
      const d=distance(h.p,this.p),height=h.p.y-this.p.y
      switch(this.phase){
         case 'friend':
            if(this.collect())this.r.speak('Four hearts! You’ve finished the workshop.',4.5)
            return
         case 'rest':
            if(height>=-.05&&h.grounded&&d<6.44&&this.r.journal.flags.has('lift'))this.talk('before')
            return
         case 'wind':
            if(this.f===1){
               this.hit=false;this.radius=0
               this.change('ring',1.32)
               this.r.cue('bossLand',this.p)
            }
            break
         case 'ring':
            this.radius=7.4*this.f
            if(!this.hit&&height>-.24&&height<.2&&Math.abs(d-this.radius)<.25){
               this.hit=true
               if(h.guard)this.r.cue('block',h.p)
               else this.r.hurt(this.p)
            }
            if(this.f===1){this.change('bow',5.25);this.radius=0}
            break
         case 'bow':
            if(!h.grounded&&h.v.y<0&&d<1.11&&height<=.82&&h.last.y>this.p.y+.82){
               this.regain(this.p)
               this.change('recoil',1.22)
            }else if(this.f===1)this.change('wind',1.84)
            break
         case 'recoil':
            if(this.f===1&&h.grounded){
               if(this.awake)this.talk('after')
               else this.change('wind',2.13)
            }
            break
      }
   }
}

export class Trial extends Journey{
   readonly plate=this.floor.place([-1.42,5.06])
   readonly posts=bells.map(p=>this.floor.place(p))
   readonly order=new Sequence([0,1,2],'keep')
   readonly lift=new Lift(this,{x0:.52,x1:3.48,n0:27.88,n1:31.02,stops:[lower.y,terrace.y1],awake:()=>this.ready})
   readonly jan:Chime
   readonly rung=[-9,-9,-9]
   constructor(store?:StoragePort){
      super(map,store)
      this.floor.decks.push(this.lift,terrace)
      this.patrol('strawbite',{from:this.floor.place([-2.79,19.8]),to:this.floor.place([2.7,19.8]),pace:1.05})
      for(const p of this.posts)this.floor.posts.push({x:p.x,z:p.z,bottom:p.y,top:p.y+1.51,radius:.327})
      this.trail.restore(entry)
      while(!this.order.complete&&this.journal.flags.has('bell'+this.order.next))this.order.play(this.order.next!)
      this.jan=new Chime(this)
      this.respawn()
   }
   get ready(){return this.order.complete}
   get onTop(){return this.hero.p.y>=terrace.y1-.16&&-this.hero.p.z>=terrace.n0}
   override get talking(){return !!this.jan.story}
   private get near(){
      const {p}=this.hero
      return this.posts.findIndex(b=>distance(p,b)<1.89&&Math.abs(p.y-b.y)<1.66)
   }
   override get prompt(){return this.talking?'Continue':!this.ready&&this.near>=0?'Ring bell':''}
   get goal(){
      if(this.done)return 'The cove is singing'
      if(!this.trail.unlocked(entry))return 'Step on the sun plate'
      if(!this.ready)return 'Ring the glowing bell  ·  '+this.order.progress+' / 3'
      if(!this.onTop)return this.lift.riding?'Ride to the bell tower':'Stand on the sun lift'
      return this.jan.hint
   }
   get target(){
      if(this.done)return
      if(!this.trail.unlocked(entry))return this.plate
      if(!this.ready)return this.posts[this.order.next!]
      if(!this.onTop)return lower
      return this.jan.awake?this.jan.gift:this.jan.p
   }
   protected override respawn(){
      if(this.journal.flags.has('lift'))this.hero.set(upper)
      else if(this.journal.flags.has('bank'))this.hero.set(this.floor.place([0,18.08]))
      else super.respawn()
      this.lift.reset()
      this.jan.reset()
   }
   protected override before(dt:number){
      this.lift.step(dt)
      this.trail.ride=this.lift.riding?this.lift:undefined
   }
   protected after(o:Orders,dt:number){
      const {hero:h,trail:t}=this,p=h.p
      if(this.talking){this.jan.step(dt,o);return}
      if(h.grounded&&distance(p,this.plate)<.87&&t.trigger(entry)){
         this.cue('checkpoint',p);this.speak('Follow the gold light across the bridge.')
         t.guide=this.posts[0]
      }
      if(h.grounded&&-p.z>17.8&&t.trigger({id:'bank',needs:['sun']})){
         this.cue('checkpoint',p)
         if(this.enemies[0].hit<0)this.speak('Bounce on the berry or use your shield.')
      }
      const i=this.near
      if(i>=0&&o.interact&&!this.ready){
         if(!t.unlocked(entry)){this.speak('The sun plate is over the bridge.');t.guide=this.plate;return}
         this.rung[i]=this.t;this.cue('bellRing',this.posts[i])
         const result=this.order.play(i)
         if(result==='wrong')this.speak('Try the one with the golden petals.')
         else if(result!=='ignored')t.trigger({id:'bell'+i})
         if(result==='solved'){
            this.cue('checkpoint',p)
            this.speak('The lift is awake! Stand in the middle.')
         }
         t.guide=this.target
      }
      if(h.grounded&&this.onTop&&this.ready&&t.trigger({id:'lift'}))this.cue('checkpoint',p)
      if(this.onTop||this.jan.phase==='friend')this.jan.step(dt,o)
      else if(!this.jan.awake&&this.jan.phase!=='rest'&&p.y<terrace.y0-1)this.jan.reset()
   }
}
