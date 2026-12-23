import {dances} from './encore'
import {Gifts as Shared,pull,squall} from '../../berry/game/gifts'
import type {Place} from './places'
import type {Foe} from './foes'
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
export {pull,squall}
export class Gifts extends Shared<Run>{
   constructor(r:Run){
      super(r,{
         open:area=>area<r.limit,
         lit:(o:Place)=>o.area<r.limit&&(r.journal.completed>o.area||!!o.stop&&r.trail.unlocked(o)),
         told:o=>!presents[o.id],
         // A horned beetle does not mind the storm, it has been through worse.
         blow:(e:Foe,from)=>{
            if(e.hit>=0||e.away||e.peace||e.meet||e.def.area>=r.limit||e.p.distanceTo(from)>=squall||Math.abs(e.p.y+e.lift-from.y)>=1.9)return false
            e.toss(from)
            return true
         },
         scene:()=>!!r.trail.scene,
         busy:()=>r.trail.busy||r.jan.battling||!!r.trail.aim?.foe||!!r.trail.shots.length,
         held:()=>r.trail.busy||!!r.trail.scene||r.jan.battling||!!r.jan.story||r.down>0||!!r.spill
      })
   }
   get canDance(){
      const r=this.r
      return r.limit===6&&r.journal.completed===5&&r.journal.flags.has('home')&&this.canLeave&&!r.trail.prize&&!r.showEnd
   }
   override fly(id:string){
      if(!id.startsWith('dance-'))return super.fly(id)
      const dance=dances.find(d=>id==='dance-'+d.lamp)
      if(!dance||!this.canDance)return false
      const r=this.r
      r.journal.checkpoint=dance.lamp
      r.resume()
      // A returning dancer looks towards the detour, not the next chapter.
      const {hero:h}=r
      const goal=dance.lamp==='pondLight'?r.book.slabs.find(s=>s.id==='puff1')!.home:
         r.book.get(dance.lamp==='court'?'courtBud':'timekeeper').at
      h.yaw=Math.PI-Math.atan2(goal.x-h.p.x,h.p.z-goal.z)+(dance.lamp==='eastLight'?.38:0)
      r.dirty=true
      r.cue('doubleJump',r.hero.p)
      r.speak('One, two, three… '+dance.name+'!',2.5)
      return true
   }
   // Here the chests themselves are at hand.
   override has(gift:string){return this.r.journal.flags.has(holder[gift as keyof typeof holder])}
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
}
