import {V,clamp} from '../../src/math'
import type {Item,Place} from './places'
import type {Run} from './run'

// What the hard chests hold. Everything in here is good for something from
// the moment it is found, and stays in the bag for good.
export type Gift='bell'|'magnet'|'flask'|'petal'|'twins'|'storm'|'comet'
export interface Present{gift:Gift;name:string;says:string;does:string}
const petal:Present={gift:'petal',name:'Heart Petal',says:'A Heart Petal! Four of them grow a whole new heart.',does:'Four of them grow a new heart.'}
export const presents:Record<string,Present>={
   nookChest:{gift:'bell',name:'Treasure Bell',says:'A Treasure Bell! It rings near hidden chests, and I will show you the way.',does:'Rings near chests nobody has opened.'},
   fallChest:{gift:'magnet',name:'Magnet Blossom',says:'A Magnet Blossom! Now the gems come flying to us.',does:'Gems and hearts come flying.'},
   denChest:{gift:'flask',name:'Dew Flask',says:'A Dew Flask! It catches us once when our last heart goes. Lanterns refill it.',does:'Brings Vooo back once. Lanterns refill it.'},
   nicheChest:petal,westChest:petal,cloudChest:petal,roostChest:petal,
   loftChest:{gift:'twins',name:'Cherry Twins',says:'The Cherry Twins! The slingshot hits two things at once now.',does:'The slingshot hits two things at once.'},
   barrowChest:{gift:'storm',name:'Storm Buckler',says:'The Storm Buckler! One bonk, and everything around us goes flying.',does:'A bonk sends everything around flying.'},
   cradleChest:{gift:'comet',name:'Comet Scarf',says:'The Comet Scarf! Run, and it draws a tail of stars behind us.',does:'Draws a tail of stars.'}
}
const chestOf=(gift:Gift)=>Object.keys(presents).find(id=>presents[id].gift===gift)!
const holder={bell:chestOf('bell'),magnet:chestOf('magnet'),flask:chestOf('flask'),twins:chestOf('twins'),storm:chestOf('storm'),comet:chestOf('comet')}
export const pull=4.6,squall=3.7
const chest=new V(),line=new V()
interface Called{item:Item;home:V;speed:number}
export class Gifts{
   // Where the storm broke last, and how long ago.
   readonly burst={at:new V(),age:9}
   // Pip has noticed something. Whoever draws him picks this up.
   call?:V
   private called=new Map<string,Called>()
   private rung=new Map<string,number>()
   private peal=0
   private since=0
   private struck=false
   constructor(readonly r:Run){}
   has(gift:Exclude<Gift,'petal'>){return this.r.journal.flags.has(holder[gift])}
   // Is there still dew in the flask?
   get dew(){
      const {flags}=this.r.journal
      return this.has('flask')?Number(!flags.has('sipped'))+Number(this.r.stall.owns('sip')&&!flags.has('sipped:2')):0
   }
   // Everything that has been found, for the page that lists it.
   get bag(){
      const {petals,flags}=this.r.journal,list=Object.entries(presents).filter(([id,o])=>o.gift!=='petal'&&flags.has(id)).map(([,o])=>({name:o.name,does:o.gift==='flask'&&!this.dew?'Empty. The next lantern refills it.':o.does}))
      if(petals)list.push({name:'Heart Petals '+petals+' / 4',does:petals===4?'A whole new heart.':petal.does})
      return list
   }
   // Chests that were opened when there were only gems in them.
   late(){
      const {flags}=this.r.journal
      if(flags.has('bag'))return false
      flags.add('bag');this.r.dirty=true
      return Object.keys(presents).some(id=>flags.has(id))
   }
   open(o:Place){
      const present=presents[o.id],{r}=this,{journal:j}=r
      if(!present)return
      j.flags.add('bag')
      if(present.gift==='petal'&&j.petals===4){
         j.hearts=j.maxHearts
         r.cue('heartContainer',r.hero.p)
         r.speak('Four Heart Petals! They grow into a new heart, and it goes everywhere with us.',6)
      }else if(present.gift==='petal'&&j.petals>1)r.speak(j.petals===3?'The third Heart Petal! Only one more.':'Another Heart Petal! Two more, and they grow a new heart.',5)
      else r.speak(present.says,6.4)
   }
   // The last heart is gone. True if the flask has caught him.
   sip(){
      const {r}=this,{journal:j}=r,left=this.dew-1
      if(!this.dew)return false
      j.flags.add(j.flags.has('sipped')?'sipped:2':'sipped');j.hearts=Math.min(3,j.maxHearts)
      r.cue('heartContainer',r.hero.p)
      r.speak(left?'The Dew Flask! Up we get. There is one more sip in it.':'The Dew Flask! Up we get. The next lantern will fill it again.',4.6)
      return true
   }
   refill(o:Place){
      const {r}=this,{flags}=r.journal
      if(!flags.has('sipped')&&!flags.has('sipped:2')||!(o.stop&&r.trail.unlocked(o)||r.journal.completed>o.area))return
      flags.delete('sipped');flags.delete('sipped:2');r.dirty=true
      r.cue('splash',o.at)
      if(r.sayFor<1)r.speak('The lantern fills the Dew Flask to the brim.',2.8)
   }
   reset(){
      for(const {item,home} of this.called.values())item.at.copy(home)
      this.called.clear();this.struck=false;this.peal=0;this.burst.age=9
   }
   private attract(dt:number){
      const {r}=this,{journal:j,hero:h}=r
      if(!this.has('magnet'))return
      chest.copy(h.p).y+=.8
      const full=j.hearts>=j.maxHearts
      for(const item of r.book.items){
         const {at,id,kind}=item
         if(kind==='star'||Math.abs(at.x-chest.x)>pull||Math.abs(at.z-chest.z)>pull||Math.abs(at.y-chest.y)>pull||item.area>=r.limit||kind==='heart'&&full||this.called.has(id)||j.inventory.has(id))continue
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
   // A bonk lets the storm out of the shield. A horned beetle does not mind,
   // it has been through worse.
   private storm(){
      const {r}=this,h=r.hero,now=h.striking
      if(now&&!this.struck&&this.has('storm')){
         this.burst.at.copy(h.p);this.burst.age=0
         r.cue('shockwave',h.p)
         for(const e of r.enemies){
            if(e.hit>=0||e.away||e.peace||e.meet||e.def.area>=r.limit)continue
            if(e.p.distanceTo(h.p)<squall&&Math.abs(e.p.y+e.lift-h.p.y)<1.9){e.toss(h.p);r.cue('block',e.p)}
         }
      }
      this.struck=now
   }
   // What is hidden close by? Pip smells a star by himself. For chests he
   // needs the bell.
   private scent(dt:number){
      const {r}=this,{journal:j,hero:h}=r,bell=this.has('bell')
      if(this.peal>0){
         const was=this.peal
         this.peal=Math.max(0,this.peal-dt)
         for(const [k,tone] of [[.42,86],[.24,90],[.06,93]])if(was>k&&this.peal<=k)r.cue('silverNote',h.p,tone)
      }
      if((this.since+=dt)<.25)return
      this.since=0
      if(!h.grounded||r.sayFor>.4||r.jan.battling||r.trail.aim?.foe||r.trail.shots.length)return
      let near=bell?21:14.5,id='',at:V|undefined
      const look=(o:{id:string;at:V;area:number})=>{
         const d=o.at.distanceTo(h.p)
         if(o.area<r.limit&&d<near&&d>2.4&&Math.abs(o.at.y-h.p.y)<10){near=d;id=o.id;at=o.at}
      }
      for(const o of r.book.items)if(o.kind==='star'&&!j.inventory.has(o.id))look(o)
      const star=!!at
      if(bell)for(const o of r.book.places)if(presents[o.id]&&!j.flags.has(o.id))look(o)
      if(!at||r.t-(this.rung.get(id)??-99)<34)return
      const first=!this.rung.has(id)
      this.rung.set(id,r.t)
      this.call=at.clone();this.peal=.6
      if(first)r.speak(star&&r.book.items.some(o=>o.id===id)?'I smell stardust! A Star Seed is hidden close by.':'Ding! There is a chest nobody has opened. Over there!',4)
   }
   step(dt:number){
      this.burst.age+=dt
      const {trail}=this.r
      if(trail.scene)return
      this.attract(dt);this.storm()
      if(!trail.busy)this.scent(dt)
   }
}
export const glow=(age:number)=>clamp(1-age/.62)
