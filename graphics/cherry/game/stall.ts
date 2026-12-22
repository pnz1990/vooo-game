import {V} from '../../src/math'
import type {Place} from './places'
import type {Run} from './run'

// Moss is a snail with a shop for a shell. Never in a hurry, and still there
// before everybody else. What gems are for is settled here.
export interface Ware{id:string;name:string;does:string;price:number;says:string;tint?:[number,number]}
export const wares:Ware[]=[
   {id:'pie',name:'Cherry pie',does:'Fills every heart, here and now.',price:12,says:'Warm from the shell! There, that looks better already.'},
   {id:'chart',name:'Treasure chart',does:'Marks every chest and Star Seed on the map.',price:50,says:'Drawn it myself. Very slowly, so it is very exact.'},
   {id:'whistle',name:'Leaf whistle',does:'From the map, fly to any lantern you have lit.',price:80,says:'Blow, and a leaf comes. Open the map and tap a lantern!'},
   {id:'sip',name:'Second sip',does:'The Dew Flask catches you twice.',price:90,says:'A bigger bottle. Dew is dew, but more dew is more dew.'},
   {id:'rose',name:'Rose scarf',does:'Pink as the king’s own blossoms.',price:25,says:'Oh, that suits you.',tint:[0xc6506f,0xffc0c8]},
   {id:'fern',name:'Fern scarf',does:'Green as the roots after rain.',price:25,says:'My favourite colour. I nibbled the hem a bit.',tint:[0x3d8a55,0xc9e08a]},
   {id:'plum',name:'Plum scarf',does:'The sky here, just before the stars.',price:25,says:'Very elegant. Mind the lanterns.',tint:[0x5b3f8c,0xd9b8f0]}
]
export const sky:Ware={id:'sky',name:'Blue scarf',does:'The one from home.',price:0,says:'The old one is still the best one.'}
export const comet:Ware={id:'comet',name:'Comet Scarf',does:'It draws its tail in any colour.',price:0,says:'You found that yourself? I am impressed.',tint:[0xc9862b,0xf2c35b]}
const key=(id:string)=>'ware:'+id,worn='wear:',pies='pies:'
export type Deal='bought'|'worn'|'poor'|'full'|'needs'|'owned'
export class Stall{
   // What Moss said last, for the page.
   says=''
   constructor(readonly r:Run){}
   private get flags(){return this.r.journal.flags}
   owns(id:string){return id==='sky'||(id==='comet'?this.r.gifts.has('comet'):this.flags.has(key(id)))}
   private tag(start:string){for(const f of this.flags)if(f.startsWith(start))return f.slice(start.length)}
   get pies(){const n=Number(this.tag(pies));return Number.isInteger(n)&&n>0?Math.min(999,n):0}
   get spent(){return wares.reduce((n,o)=>n+(o.id==='pie'?this.pies*o.price:this.owns(o.id)?o.price:0),0)}
   get purse(){return Math.max(0,this.r.coins-this.spent)}
   // The scarf round his neck. The comet is put on when it is found.
   get scarf():Ware{
      const id=this.tag(worn)??(this.owns('comet')?'comet':'sky')
      return [sky,comet,...wares].find(o=>o.id===id&&(o.tint||o===sky)&&this.owns(o.id))??sky
   }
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
            const n=this.pies
            j.flags.delete(pies+n);j.flags.add(pies+(n+1));j.hearts=j.maxHearts
         }else if(state==='buy')j.flags.add(key(o.id))
         if(o.tint||o.id==='sky'){for(const f of [...j.flags])if(f.startsWith(worn))j.flags.delete(f);j.flags.add(worn+o.id)}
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
