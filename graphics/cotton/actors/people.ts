import {Group,type Vector3} from 'three'
import {Fruitling,type Fruit} from '../../src/cast/fruitling'
import {V,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import type {Run} from '../game/run'
import {stool} from '../stage/village'

// The sugarplums of Nod. None of them has slept for longer than they can count, and one of them can count very far.
const plum:Fruit={r:.44,tall:1.10,skin:0xb87aa8,light:0xf0c4dc,dark:0x6d4270,limb:0x7a4a5c,boot:0x8a6fb8,glove:0xf4e4dc,cheeks:0xf08aa4,lids:.40,seed:5}
const looks:Record<string,Fruit>={
   praline:{...plum,r:.48,skin:0xa8704f,light:0xe4b48c,dark:0x643c2c,brow:0xf4ece4,brows:1.1,top:'scarf',ink:0x7a8fc8,second:0xf4e4dc,apron:0xf0dcd2,seed:8,lids:.46},
   dragee:{...plum,r:.45,tall:1.16,skin:0x9d86c4,light:0xe0d0f4,dark:0x5c4a86,glasses:0xd8ab4e,brow:0xfaf2ec,brows:.8,top:'scarf',ink:0xc26a92,second:0xf4e0b8,seated:.33,seed:14,lids:.5},
   nougat:{...plum,r:.38,tall:1.2,skin:0xe2c39a,light:0xfaeccc,dark:0x9a7348,top:'beret',ink:0x5fa394,seed:23,lids:.28},
   nonpareil:{...plum,r:.235,tall:1.05,skin:0xe08cab,light:0xffd9e4,dark:0x9a4a70,eye:1.32,top:'stem',ink:0x5fa394,seed:31,lids:.06}
}
export class People{
   readonly root=new Group()
   private readonly all:{id:string;name:string;who:Fruitling;at:V}[]
   constructor(u:Fields,readonly run:Run){
      this.root.name='People of Nod'
      this.all=([['praline','Praline'],['dragee','Dame Dragée'],['nougat','Nougat'],['nonpareil','Nonpareil']] as const).map(([id,name])=>{
         const o=run.book.get(id),who=new Fruitling(u,looks[id]),at=o.at.clone();if(id==='dragee')at.set(stool.x,o.at.y+stool.y,-stool.n)
         who.root.position.copy(at);who.root.rotation.y=o.angle??0;this.root.add(who.root);return {id,name,who,at}
      })
   }
   render(t:number,eye:Vector3){
      const {run}=this,h=run.hero.p,{chat}=run,f=run.journal.flags,head=new V(h.x,h.y+.25,h.z),still=f.has('home')
      this.all.forEach(({id,name,who,at},i)=>{
         if(!(who.root.visible=at.distanceToSquared(eye)<64*64))return
         const d=h.distanceTo(at),talk=chat?.line?.name===name&&chat.saying<.25+chat.line.text.length*.034?1:0
         const asleep=!chat&&(still||id==='dragee'&&f.has('counted'))?1:0
         // Whoever has not slept nods off for a moment, and starts up again.
         const nod=asleep||chat||id==='nonpareil'||d<4?0:Math.pow(Math.max(0,Math.sin(t*.42+i*1.9)),6)
         who.pose({t:t+i*.8,look:asleep?undefined:run.trail.scene?undefined:d<9?head:undefined,talk,asleep:Math.max(asleep,nod),glad:id==='nonpareil'?f.has('mobile')?1:.5:0,wave:!asleep&&!chat&&id==='nonpareil'?smooth(14,10,d)*smooth(3,4.5,d):0,hop:id==='nonpareil'&&f.has('mobile')&&!asleep?.10*Math.max(0,Math.sin(t*5)):0})
      })
   }
}
