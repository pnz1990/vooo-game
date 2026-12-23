import {V} from '../../src/math'
import type {Place} from './places'
import type {Run} from './run'
import {comet,eat,piesIn,scarfIn,sky,spentIn,wareKey as key,wares,wear,type Ware} from '../../berry/game/wares'

// Moss is a snail with a shop for a shell. Never in a hurry, and still there
// before everybody else. What gems are for is settled here.
export {sky,comet,wares,type Ware} from '../../berry/game/wares'
export type Deal='bought'|'worn'|'poor'|'full'|'needs'|'owned'
export class Stall{
   // What Moss said last, for the page.
   says=''
   constructor(readonly r:Run){}
   private get flags(){return this.r.journal.flags}
   owns(id:string){return id==='sky'||(id==='comet'?this.r.gifts.has('comet'):this.flags.has(key(id)))}
   get pies(){return piesIn(this.flags)}
   get spent(){return spentIn(this.flags)}
   // Gems are gems, wherever they were found.
   get purse(){return Math.max(0,this.r.coins+this.r.journal.abroad-this.spent)}
   get scarf():Ware{return scarfIn(this.flags,this.owns('comet'))}
   get shelf(){return [...wares,...(this.owns('comet')?[comet]:[]),...(wares.some(o=>o.tint&&this.owns(o.id))||this.owns('comet')?[sky]:[])]}
   // What the button beside it says.
   state(o:Ware):Deal|'buy'{
      const {journal:j,gifts}=this.r
      if(o.tint||o.id==='sky'){if(this.owns(o.id))return this.scarf.id===o.id?'worn':'owned'}
      else if(this.owns(o.id))return 'bought'
      if(o.id==='pie'&&j.hearts>=j.maxHearts)return 'full'
      if(o.id==='sip'&&!gifts.has('flask'))return 'needs'
      return this.purse>=o.price?'buy':'poor'
   }
   take(id:string):Deal{
      const o=this.shelf.find(w=>w.id===id),{r}=this,{journal:j}=r
      if(!o)return 'needs'
      const state=this.state(o)
      if(state==='buy'||state==='owned'){
         if(o.id==='pie'){
            eat(j.flags);j.hearts=j.maxHearts
         }else if(state==='buy')j.flags.add(key(o.id))
         if(o.tint||o.id==='sky')wear(j.flags,o.id)
         if(o.id==='sip')j.flags.delete('sipped:2')
         r.dirty=true;this.says=o.says
         return o.tint||o.id==='sky'?'worn':'bought'
      }
      this.says=state==='poor'?`That is ${o.price} gems. You have ${this.purse}. No hurry! I never am.`
         :state==='full'?'All hearts full. Come back hungry!'
         :state==='needs'?'First you need a flask to pour it into. One of the chests has it.'
         :state==='worn'?'You are wearing it, dear.':'You have that one already.'
      return state
   }
   hello(){
      const first=!this.flags.has('moss')
      this.flags.add('moss')
      this.says=first?'Good day! I am Moss. I have been waiting here for you, and I left only yesterday.'
         :this.purse<12?'Just looking? Looking is free, and so is the shade.':'Back again! And with full pockets, I hear.'
      return first
   }
   // -------------------------------------------------- lanterns and marks
   get lit():Place[]{const {journal:j,trail,limit,book}=this.r;return book.places.filter(o=>o.kind==='lantern'&&o.area<limit&&(j.completed>o.area||!!o.stop&&trail.unlocked(o)))}
   get grounded(){const {hero:h,trail,jan,down,spill}=this.r;return this.owns('whistle')&&h.grounded&&!trail.busy&&!trail.scene&&!jan.battling&&!jan.story&&!(down>0)&&!spill}
   fly(id:string){
      const o=this.lit.find(p=>p.id===id),{r}=this
      if(!o||!this.grounded)return false
      r.journal.checkpoint=o.id
      r.reset();r.dirty=true
      r.cue('doubleJump',r.hero.p)
      r.speak('Whee! The leaf set us down by the lantern.',2.6)
      return true
   }
   // What is still out there: closed chests and Star Seeds.
   get marks():{at:V;star:boolean}[]{
      if(!this.owns('chart'))return []
      const {book,journal:j,limit}=this.r
      return [...book.places.filter(o=>o.kind==='chest'&&o.area<limit&&!j.flags.has(o.id)).map(o=>({at:o.at,star:false})),
         ...book.items.filter(o=>o.kind==='star'&&o.area<limit&&!j.inventory.has(o.id)).map(o=>({at:o.at,star:true}))]
   }
}
