import type {Gifts} from './gifts'
import type {Island,Journal} from './journal'
import {comet,eat,made,piesIn,sky,spentIn,wareKey as key,wares,wear,type Ware} from './wares'

// Moss is a snail with a shop for a shell. Never in a hurry, and still there
// before everybody else, on every island. What gems are for is settled here.
export {sky,comet,wares,type Ware} from './wares'
export type Deal='bought'|'worn'|'poor'|'full'|'needs'|'owned'
export interface Customer{
   readonly journal:Journal
   readonly gifts:Pick<Gifts,'has'|'scarf'>
   coins:number;dirty:boolean;sayFor:number
   // He is standing at the counter. Whoever turns the pages picks this up.
   trading:boolean
   speak(text:string,seconds?:number):void
}
export const asks='Trade with Moss'
// How they meet again, and what is new on the shelf.
const arrival:Record<Island,string>={
   berry:'Oh, back home? So am I. I never really left.',
   volcano:'There you are! I took the sea floor, it is quieter. And look, I brought a whistle.',
   cherry:'Up here already? It is windy, so I brought more scarves.',
   banana:'I came in a parcel. They stamped my shell, look. And I have a new band for you.',
   grape:'The jungle! Everything here grows faster than I walk. Look, this grew on me overnight.',
   cotton:'Good morning! Or good night. In here one never knows. I have been awake for three days, and I am a TORTOISE.',
   mallow:'Brrr. I have pulled in everything that can be pulled in. Come closer, the shell is heated.',
   bay:'Salt water! Do not splash. I took the ferry. I am the ferry, in a way.',
   deep:'You came down as well? I just let go, and here I was. It is the easiest way I have ever gone.',
   castle:'Shhh. They do not know that I am here. A snail in the dark is only a stone.'
}
export class Stall{
   // What Moss said last, for the page.
   says=''
   private noticed=false
   constructor(readonly r:Customer){}
   private get flags(){return this.r.journal.flags}
   owns(id:string){return id==='sky'||(id==='comet'?this.r.gifts.has('comet'):this.flags.has(key(id)))}
   get pies(){return piesIn(this.flags)}
   get spent(){return spentIn(this.flags)}
   // Gems are gems, wherever they were found.
   get purse(){return Math.max(0,this.r.coins+this.r.journal.abroad-this.spent)}
   get scarf():Ware{return this.r.gifts.scarf}
   get shelf(){return [...wares.filter(o=>o.from<=this.r.journal.reach||this.owns(o.id)),...made.filter(o=>this.owns(o.id)),...(this.owns('comet')?[comet]:[]),...([...wares,...made].some(o=>o.tint&&this.owns(o.id))||this.owns('comet')?[sky]:[])]}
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
   // Pip is the first to see the shell, and never gets used to it.
   notice(distance:number){
      const {r}=this
      if(this.noticed||distance>7||r.sayFor>=.5||this.flags.has('mossHere'))return
      this.noticed=true
      r.speak(this.flags.has('moss')?'Moss is here as well! How does a snail do that?':'That is Moss, who trades! Our gems are worth something there.',4.6)
   }
   hello(){
      const {flags}=this,first=!flags.has('moss'),here=!flags.has('mossHere'),tale=!flags.has('mossTale')
      this.says=first?'Good day! I am Moss. I have been waiting here for you, and I left only yesterday.'
         :here?arrival[this.r.journal.name]
         :tale?'The grey wind? It blew through me as well. But I forget as slowly as I walk.'
         :this.purse<12?'Just looking? Looking is free, and so is the shade.':'Back again! And with full pockets, I hear.'
      flags.add('moss').add('mossHere')
      if(!first&&!here)flags.add('mossTale')
      this.r.dirty=true
      return first
   }
}
