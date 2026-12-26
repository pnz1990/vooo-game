import {Group,type Vector3} from 'three'
import {Fruitling,type Fruit} from '../../src/cast/fruitling'
import {V,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import type {Run} from '../game/run'
import {bench,seat} from '../stage/village'

// The raisins on their bench, the Muscats, and who else there is to talk to.
const raisin:Fruit={r:.40,tall:1.12,skin:0x6d4560,light:0x9a6f8c,dark:0x38202f,wrinkles:1,limb:0x4a2f3a,boot:0x8a5f3a,glove:0xb58aa0,seated:.31}
const looks:Record<string,Fruit>={
   Currant:{...raisin,seed:3,r:.36,tall:1.02,brow:0xf4ece4,brows:1.5,moustache:0xf4ece4,top:'beret',ink:0xb04a4a,lids:.12},
   'Old Sultana':{...raisin,seed:7,r:.42,tall:1.2,skin:0xa8743f,light:0xd8a768,dark:0x5f3a1f,glove:0xd8b48a,glasses:0xe8c25a,brow:0xfaf2e2,brows:.9,top:'scarf',ink:0x5f8f9f,second:0xf0dfa8,yarn:0xd8705a,lids:.22},
   Corinth:{...raisin,seed:12,r:.41,tall:1.14,brow:0xf0e8e0,brows:2.1,beard:0xf2eae2,top:'straw',ink:0xe0bd72,second:0x4f7f8f,lids:.44,stick:bench.high-.05}
}
const muscat:Fruit={r:.46,tall:1.10,skin:0xb9c95a,light:0xf0ee9a,dark:0x6f8a34,clear:1,limb:0x6a5a34,boot:0xb5573f,glove:0xfaf0d4,cheeks:0xf0a07a,seed:21,top:'scarf',ink:0xd86a6a,second:0xfaf0dc,apron:0xfaf0dc}
const child=(i:number):Fruit=>({r:.215,tall:1.04,skin:[0xc4d468,0xaecb5a,0xd6d870,0xb8cf78,0xcfd05c][i],light:0xf6f4ae,clear:1,limb:0x6a5a34,boot:[0xd86a4a,0x4a8a9f,0xe0a83c,0x9a5fb4,0x5f9a4a][i],cheeks:0xf0a07a,seed:30+i*3,eye:1.35,top:i%2?'leaf':'stem',ink:0x6fae4a})
export class People{
   readonly root=new Group()
   private readonly elders:{name:string;who:Fruitling}[]
   private readonly mama:Fruitling
   private readonly kids:Fruitling[]
   constructor(u:Fields,readonly run:Run){
      this.root.name='People'
      this.elders=['Currant','Old Sultana','Corinth'].map((name,i)=>{const who=new Fruitling(u,looks[name]);who.root.position.copy(seat(i)).add(new V(Math.sin(bench.yaw)*.11,-.05,Math.cos(bench.yaw)*.11));who.root.rotation.y=bench.yaw;return {name,who}})
      this.mama=new Fruitling(u,muscat);const m=run.book.get('mama');this.mama.root.position.copy(m.at);this.mama.root.rotation.y=m.angle??0
      this.kids=run.brood.kids.map((_,i)=>new Fruitling(u,child(i)))
      this.root.add(...this.elders.map(e=>e.who.root),this.mama.root,...this.kids.map(k=>k.root))
   }
   render(t:number,eye:Vector3){
      const {run}=this,h=run.hero.p,{chat}=run,speaking=(name:string)=>chat?.line?.name===name&&chat.saying<.25+chat.line.text.length*.034?1:0,head=new V(h.x,h.y+.2,h.z),far=(p:Vector3)=>p.distanceToSquared(eye)<66*66
      this.elders.forEach(({name,who},i)=>{
         const p=who.root.position;if(!(who.root.visible=far(p)))return
         const near=h.distanceTo(p)<7,talker=chat?.line?.name,other=this.elders.find(e=>e.name===talker)
         const look=chat&&other&&talker!==name?other.who.root.position.clone().setY(p.y+.1):near?head:undefined
         who.pose({t:t+i*.7,look,talk:speaking(name),asleep:i===2&&!chat&&!near?1:0})
      })
      const m=this.mama.root,done=run.journal.flags.has('muscat')||run.brood.complete
      if(m.visible=far(m.position))this.mama.pose({t,look:run.awe??(h.distanceTo(m.position)<8?head:undefined),talk:speaking('Mama Muscat'),glad:run.awe?0:done?.9:.15,wave:done||chat||run.awe?0:smooth(13,9,h.distanceTo(m.position))*smooth(3.5,5,h.distanceTo(m.position))})
      run.brood.kids.forEach((k,i)=>{
         const f=this.kids[i];if(!(f.root.visible=k.p.distanceToSquared(eye)<44*44))return
         f.root.position.copy(k.p);f.root.rotation.y=k.yaw
         const hiding=k.state==='hidden',shy=hiding?smooth(7,2.5,h.distanceTo(k.p)):0
         f.pose({t:t+i,look:h.distanceTo(k.p)<9?head:undefined,step:k.step,stride:k.stride,hop:k.hop+(k.state==='home'&&k.stride<.1?.07*Math.max(0,Math.sin(t*3.1+i*1.3)):0),glad:k.state==='joy'?1:hiding?.4+.6*shy:.7,wave:k.state==='joy'?1:0})
         f.root.scale.setScalar(1);if(hiding)f.root.scale.y=.86+.10*Math.sin(t*9)*shy+.05*k.peep
      })
   }
}
