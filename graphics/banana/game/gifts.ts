import {Gifts as Shared,squall} from '../../src/gameplay/gifts'
import type {Place} from './places'
import type {Foe} from './patrol'
import type {Run} from './run'

// What the chests of the factory hold. Each of these is good for something
// wherever he goes from here.
export type Gift='soles'|'lunch'|'cogs'|'cap'|'whirl'|'duck'|'card'|'letter'|'alarm'|'pigeon'|'label'
export interface Present{gift:Gift;name:string;says:string;does:string}
export const presents:Record<string,Present>={
   yardChest:{gift:'soles',name:'Grip Soles',says:'Grip Soles! With these on our boots, nothing makes us slip any more.',does:'Nothing makes Vooo slip any more.'},
   dockChest:{gift:'lunch',name:'Lunchbox',says:'A Lunchbox! Stand still for a moment when you are hurt, and we have a bite. Lanterns fill it again.',does:'Stand still when hurt, and Vooo has a bite. Lanterns refill it.'},
   hallChest:{gift:'cogs',name:'Cog Pebbles',says:'Cog Pebbles! They bounce off one foe and straight on to the next.',does:'Pebbles bounce on to the next foe.'},
   balconyChest:{gift:'cap',name:'Foreman’s Cap',says:'The Foreman’s Cap! The first knock on the head costs us nothing. Lanterns polish it again.',does:'The first knock costs no heart. Lanterns polish it again.'},
   cageChest:{gift:'whirl',name:'Briar Bloom',says:'A Briar Bloom! It winds itself round the thorn. Two strokes in a row, and the second one goes all the way round.',does:'The second stroke in a row goes all the way round.'},
   ledgeChest:{gift:'duck',name:'Rubber Duck',says:'A Rubber Duck! The next time we fall into something deep, it carries us back for free. Lanterns blow it up again.',does:'The first fall costs no heart. Lanterns blow it up again.'},
   cardChest:{gift:'card',name:'Stamp Card',says:'A Stamp Card! Every foe is a stamp, and for eight of them we get a heart.',does:'Every eighth foe gives a heart back.'},
   letterChest:{gift:'letter',name:'Love Letter',says:'A Love Letter that never arrived! Hearts we do not need go in here, and it opens when we are down to the last one.',does:'Keeps two spare hearts for when only one is left.'},
   doveChest:{gift:'pigeon',name:'Post Pigeon',says:'A Post Pigeon! When we have lost a heart, she flies off to look for a new one. It takes her a little while.',does:'Looks for a heart when one is missing, once a minute.'},
   wagonChest:{gift:'alarm',name:'Alarm Clock',says:'The watchman’s Alarm Clock! When something hits us, it rings so loud that nobody dares to touch us for a while.',does:'After a knock, nothing can hurt Vooo for twice as long.'},
   logeChest:{gift:'label',name:'Address Label',says:'An Address Label! Whatever we send off now gets there, however far it is. Even a pebble.',does:'Pebbles reach foes from much farther away.'}
}
export class Gifts extends Shared<Run>{
   constructor(r:Run){
      super(r,{
         open:area=>area<r.limit,
         lit:(o:Place)=>r.journal.flags.has(o.id)||!o.stop&&r.journal.completed>o.area,
         told:o=>!presents[o.id],
         blow:(e:Foe,from)=>{
            if(e.hit>=0||e.away||e.peace||e.p.distanceTo(from)>=squall||Math.abs(e.p.y+e.lift-from.y)>=1.9)return false
            e.toss(from)
            return true
         },
         scene:()=>!!r.trail.scene,
         busy:()=>r.trail.busy||r.jan.battling||!!r.trail.aim?.foe||!!r.trail.shots.length,
         held:()=>r.trail.busy||r.jan.battling||!!r.jan.story||r.down>0||!!r.spill
      })
   }
   open(o:Place){
      const present=presents[o.id]
      if(present)this.r.speak(present.says,6.4)
   }
}
