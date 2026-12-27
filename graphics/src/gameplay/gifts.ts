import {V} from '../math'
import type {Journal} from './journal'
import type {Player} from './player'
import type {Sfx} from '../../../src/audio/audio'
import {comet,scarfIn,wareKey,type Ware} from './wares'

interface Spot{id:string;kind:string;at:V;area:number;when?:string}
// The gifts out of the chests of the Cherry Sky, and what Moss sells, do what
// they do on every island. This is what they need to know about the island
// they are used on.
export interface Ground{
   readonly hero:Player
   readonly journal:Journal
   readonly book:{items:Spot[];places:Spot[]}
   readonly floor:{rock?:{hit(at:V,way:V,far:number):{distance:number}|null|undefined}}
   readonly enemies:readonly {p:V}[]
   t:number
   dirty:boolean
   kills:number
   sayFor:number
   cue(kind:Sfx,at:V,tone?:number):void
   speak(text:string,time?:number):void
   reset():void
}
// What each island adds.
export interface Customs{
   // How far the road is open, and which lanterns burn along it.
   open(area:number):boolean
   lit(o:never):boolean
   // Chests the story itself leads to. The bell need not ring for those.
   told?(o:Spot):boolean
   // What the storm does to one of those who live here. False if it is out of
   // reach or does not mind.
   blow(foe:never,from:V):boolean
   // A scene, in which nothing of all this happens. Then a time when Pip had
   // better keep quiet, and one when no leaf can come for him.
   scene?():boolean
   busy():boolean
   held():boolean
}
export const pull=4.6,squall=3.7
const chest=new V(),line=new V()
interface Called{item:Spot;home:V;speed:number}
export class Gifts<R extends Ground=Ground>{
   // Where the storm broke last, and how long ago.
   readonly burst={at:new V(),age:9}
   // Pip has noticed something. Whoever draws him picks this up.
   call?:V
   private called=new Map<string,Called>()
   private rung=new Map<string,number>()
   private peal=0
   private since=0
   private struck=false
   constructor(readonly r:R,private readonly customs:Customs){}
   has(gift:string){return this.r.journal.has(gift)}
   owns(ware:string){return this.r.journal.flags.has(wareKey(ware))}
   get scarf():Ware{return scarfIn(this.r.journal.flags,this.has(comet.id))}
   // Is there still dew in the flask?
   get dew(){
      const {flags}=this.r.journal
      return this.has('flask')?Number(!flags.has('sipped'))+Number(this.owns('sip')&&!flags.has('sipped:2')):0
   }
   // The last heart is gone. True if the flask has caught him.
   sip(){
      const {r}=this,{journal:j}=r,left=this.dew-1
      if(!this.dew)return false
      j.flags.add(j.flags.has('sipped')?'sipped:2':'sipped');j.hearts=Math.min(3,j.maxHearts)
      r.dirty=true
      r.cue('heartContainer',r.hero.p)
      r.speak(left?'The Dew Flask! Up we get. There is one more sip in it.':'The Dew Flask! Up we get. The next lantern will fill it again.',4.6)
      return true
   }
   refill(o:Spot){
      const {r}=this,{flags}=r.journal
      if(!this.customs.lit(o as never))return
      if(this.has('lunch')&&(flags.has('bite')||flags.has('bite:2'))){
         flags.delete('bite');flags.delete('bite:2');r.dirty=true
         if(!flags.has('sipped')&&r.sayFor<1)r.speak('The Lunchbox is full again.',2.4)
      }
      if(this.has('cap')&&flags.has('dented')){
         flags.delete('dented');r.dirty=true
         if(!flags.has('sipped')&&r.sayFor<1)r.speak('The Foreman’s Cap shines again.',2.4)
      }
      if(this.has('duck')&&flags.has('soaked')){
         flags.delete('soaked');r.dirty=true
         if(!flags.has('sipped')&&r.sayFor<1)r.speak('The Rubber Duck is round again.',2.4)
      }
      if(!flags.has('sipped')&&!flags.has('sipped:2'))return
      flags.delete('sipped');flags.delete('sipped:2');r.dirty=true
      r.cue('splash',o.at)
      if(r.sayFor<1)r.speak('The lantern fills the Dew Flask to the brim.',2.8)
   }
   // The Foreman's Cap has room for one dent.
   get capped(){return this.has('cap')&&!this.r.journal.flags.has('dented')}
   // Somebody has hit him. True if it was the cap that took it.
   ward(){
      const {r}=this
      if(!this.capped)return false
      r.journal.flags.add('dented');r.dirty=true
      r.cue('block',r.hero.p)
      r.speak('Dong! That one only cost us a dent in the cap.',3.2)
      return true
   }
   // The Rubber Duck swims once, and then it wants air.
   // How long ago it did.
   swam=9
   get afloat(){return this.has('duck')&&!this.r.journal.flags.has('soaked')}
   // He has fallen into something deep. True if the duck was there first.
   float(){
      const {r}=this
      if(!this.afloat)return false
      r.journal.flags.add('soaked');r.dirty=true;this.swam=0
      r.cue('boing',r.hero.p)
      r.speak('Quack! The Rubber Duck carries us back.',3.2)
      return true
   }
   // Hearts he does not need go into the Love Letter. It holds two of them, and
   // opens when he is down to his last.
   get posted(){const {flags}=this.r.journal;return this.has('letter')?Number(flags.has('posted'))+Number(flags.has('posted:2')):0}
   post(){
      const {flags}=this.r.journal,n=this.posted
      if(!this.has('letter')||n>1)return false
      flags.add(n?'posted:2':'posted');this.r.dirty=true
      return true
   }
   private unseal(){
      const {r}=this,{journal:j,hero:h}=r,n=this.posted
      if(j.hearts!==1||j.maxHearts<2||!n||h.calm<.5||this.customs.held())return
      j.flags.delete('posted');j.flags.delete('posted:2');j.hearts=Math.min(j.maxHearts,1+n);r.dirty=true
      r.cue('heart',h.p);r.speak(n>1?'The Love Letter opens by itself. Two hearts were in it!':'The Love Letter opens by itself. There was a heart in it!',3.6)
   }
   // The Stamp Card: every foe is a stamp, and the eighth one is a heart.
   private kills=-1
   get stamps(){for(const f of this.r.journal.flags)if(f.startsWith('card:'))return Number(f.slice(5))||0;return 0}
   private card(){
      const {r}=this,{journal:j}=r,news=r.kills-this.kills
      this.kills=r.kills
      if(news<=0||news>9||!this.has('card'))return
      const was=this.stamps,n=Math.min(8,was+news)
      if(n!==was){j.flags.delete('card:'+was);j.flags.add('card:'+n);r.dirty=true}
   }
   private redeem(){
      const {r}=this,{journal:j}=r
      if(j.hearts<1||j.hearts>=j.maxHearts||!j.flags.has('card:8')||!this.has('card')||this.customs.held())return
      j.flags.delete('card:8');j.hearts++;r.dirty=true
      r.cue('heart',r.hero.p)
      if(r.sayFor<1)r.speak('Eight stamps on the card! That is one heart for us.',2.8)
   }
   // How many bites are left in the box.
   get lunch(){const {flags}=this.r.journal;return this.has('lunch')?2-Number(flags.has('bite'))-Number(flags.has('bite:2')):0}
   private bite(){
      const {r}=this,{journal:j,hero:h}=r
      if(h.calm<1.6||!this.lunch||j.hearts>=j.maxHearts||j.hearts<1||this.customs.held())return
      j.flags.add(j.flags.has('bite')?'bite:2':'bite');j.hearts++;h.calm=0;r.dirty=true
      r.cue('heart',h.p)
      if(r.sayFor<1)r.speak(this.lunch?'A bite from the Lunchbox. Better!':'The last bite. A lantern fills the box again.',2.6)
   }
   // The Post Pigeon looks for a heart whenever one is missing.
   errand=0
   private pigeon(dt:number){
      const {r}=this,{journal:j}=r
      if(!this.has('pigeon')||j.hearts<1||j.hearts>=j.maxHearts){this.errand=0;return}
      if(this.customs.held())return
      if((this.errand+=dt)<55)return
      this.errand=0;j.hearts++;r.dirty=true
      r.cue('heart',r.hero.p)
      if(r.sayFor<1)r.speak('Coo! The Post Pigeon has found us a heart.',2.8)
   }
   // The Alarm Clock rings when he has been hit, and everybody jumps back.
   private rang=false
   private alarm(){
      const {r}=this,h=r.hero,now=h.launch==='hurt'&&h.immune>1&&h.liftAge<.3
      if(now&&!this.rang&&this.has('alarm')){h.immune=Math.max(h.immune,3.8);r.cue('bellRing',h.p)}
      this.rang=now
   }
   reset(){
      for(const {item,home} of this.called.values())item.at.copy(home)
      this.called.clear();this.struck=false;this.peal=0;this.burst.age=9
   }
   /** The boomerang has gone by it. False if it stays where it is. */
   fetch(item:Spot){const {journal:j}=this.r;if(this.called.has(item.id)||j.inventory.has(item.id)||!this.there(item)||item.kind==='heart'&&j.hearts>=j.maxHearts)return false;this.called.set(item.id,{item,home:item.at.clone(),speed:0});return true}
   private attract(dt:number){
      const {r}=this,{journal:j,hero:h}=r
      chest.copy(h.p).y+=.8
      const full=j.hearts>=j.maxHearts&&!(this.has('letter')&&this.posted<2)
      if(this.has('magnet'))for(const item of r.book.items){
         const {at,id,kind}=item
         if(kind==='star'||Math.abs(at.x-chest.x)>pull||Math.abs(at.z-chest.z)>pull||Math.abs(at.y-chest.y)>pull||!this.there(item)||kind==='heart'&&full||this.called.has(id)||j.inventory.has(id))continue
         const d=line.subVectors(at,chest).length()
         // Not through a wall. That would give away what is behind it.
         if(d>pull||r.floor.rock?.hit(chest,line.multiplyScalar(1/Math.max(.01,d)),Math.max(0,d-.4)))continue
         this.called.set(id,{item,home:at.clone(),speed:0})
      }
      for(const [id,o] of this.called){
         if(j.inventory.has(id)){this.called.delete(id);continue}
         line.subVectors(chest,o.item.at)
         const d=line.length()
         o.speed=Math.min(19,o.speed+30*dt)
         if(d>.01)o.item.at.addScaledVector(line,Math.min(1,o.speed*dt/d))
      }
   }
   // A bonk lets the storm out of the shield.
   private storm(){
      const {r}=this,h=r.hero,now=h.striking
      if(now&&!this.struck&&this.has('storm')){
         this.burst.at.copy(h.p);this.burst.age=0
         r.cue('shockwave',h.p)
         for(const e of r.enemies)if(this.customs.blow?.(e as never,h.p))r.cue('block',e.p)
      }
      this.struck=now
   }
   // Can one get there, and is it there yet? A prize is not before it is won.
   private there(o:Spot){return this.customs.open(o.area)&&(!o.when||this.r.journal.flags.has(o.when))}
   // What is hidden close by? Pip smells a star by himself, unless somebody
   // has just handed it to them. For chests he needs the bell.
   private scent(dt:number){
      const {r,customs}=this,{journal:j,hero:h}=r,bell=this.has('bell')
      if(this.peal>0){
         const was=this.peal
         this.peal=Math.max(0,this.peal-dt)
         for(const [k,tone] of [[.42,86],[.24,90],[.06,93]])if(was>k&&this.peal<=k)r.cue('silverNote',h.p,tone)
      }
      if((this.since+=dt)<.25)return
      this.since=0
      if(!h.grounded||r.sayFor>.4||customs.busy())return
      let near=bell?21:14.5,id='',at:V|undefined
      const look=(o:Spot)=>{
         const d=o.at.distanceTo(h.p)
         if(this.there(o)&&d<near&&d>2.4&&Math.abs(o.at.y-h.p.y)<10){near=d;id=o.id;at=o.at}
      }
      for(const o of r.book.items)if(o.kind==='star'&&!o.when&&!j.inventory.has(o.id))look(o)
      const star=id
      if(bell)for(const o of r.book.places)if(o.kind==='chest'&&!customs.told?.(o)&&!j.flags.has(o.id))look(o)
      if(!at||r.t-(this.rung.get(id)??-99)<34)return
      const first=!this.rung.has(id)
      this.rung.set(id,r.t)
      this.call=at.clone();this.peal=.6
      if(first)r.speak(id===star?'I smell stardust! A Star Seed is hidden close by.':'Ding! There is a chest nobody has opened. Over there!',4)
   }
   step(dt:number){
      this.swam+=dt
      this.burst.age+=dt
      this.card()
      if(this.customs.scene?.())return
      this.attract(dt);this.storm();this.scent(dt);this.pigeon(dt);this.alarm();this.bite();this.redeem();this.unseal()
   }
   // -------------------------------------------------- lanterns and marks
   get lit():Spot[]{return this.r.book.places.filter(o=>o.kind==='lantern'&&this.customs.lit(o as never))}
   protected get canLeave(){return this.r.hero.grounded&&!this.customs.held()}
   get grounded(){return this.owns('whistle')&&this.canLeave}
   // The leaf comes for him and sets him down at a lantern he has lit.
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
      const {book,journal:j}=this.r
      return [...book.places.filter(o=>o.kind==='chest'&&this.there(o)&&!j.flags.has(o.id)).map(o=>({at:o.at,star:false})),
         ...book.items.filter(o=>o.kind==='star'&&this.there(o)&&!j.inventory.has(o.id)).map(o=>({at:o.at,star:true}))]
   }
}
