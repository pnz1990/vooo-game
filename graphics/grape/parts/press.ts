import {Fruitling} from '../../src/cast/fruitling'
import type {Person} from '../../src/gameplay/folk'
import type {Part} from '../../src/gameplay/parts'
import {Treading} from '../../src/gameplay/treading'
import {wareKey,wear} from '../../src/gameplay/wares'
import {V} from '../../src/math'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {woodOf} from '../../src/render/wildwood'
import {press} from '../stage/crossing'
import type {Isle} from '../stage/island'
import {ground} from '../stage/land'

// Corky has the best grapes of the island, a vat, and feet of cork: he always
// ends up on top. The press goes to the beat of the Vine Drum, as it always has.
const say=(text:string)=>({who:'grape' as const,name:'Corky',text}),pip=(text:string)=>({who:'pip' as const,text})
export const vintner:Person<Run>={id:'corky',name:'Corky',tall:1.5,tone:41,
   away:r=>r.press.vat.on,
   says:r=>{
      const f=r.journal.flags
      if(f.has('press'))return [say('The best year since the great flood! You may tread any time you like. The grapes ask for you.')]
      if(f.has('met:corky'))return [say('Into the vat with you! When the ring turns gold, jump. When it has closed, you land. Twelve good ones, and the barrel is full.')]
      return [say('Grapes, grapes, grapes, and not one foot to tread them with!'),pip('You have two of them. I counted.'),say('Made of cork, little light. I climb in, and I bob about on top.'),
         say('But YOU have proper ones. Into the vat! When the ring turns gold, jump. When it has closed, you land. That is the beat of the old drum. The grapes like it.')]
   },
   then:r=>{r.journal.flags.add('met:corky');r.dirty=true}}
export class Press implements Part<Place>{
   readonly vat:Treading<Place,never>
   private readonly corky:Fruitling
   private tell=false
   constructor(readonly r:Run,isle:Isle){
      const {site}=isle,{u}=site,at=new V(press.x,ground(press.x,press.n),-press.n)
      this.vat=r.trail.add(new Treading<Place,never>(r,site as never,woodOf(u),{id:'press',at,need:12,beat:1.2,spout:press.spout,tune:[52,52,53,52,55,53,52,52,52,53,55,57],
         word:k=>{if(k==='first'){if(!r.journal.flags.has('met:corky'))r.speak('It squelches! When the ring turns gold, we jump.',3.4)}else r.speak(k==='half'?'Half full! He is dancing. Look at him!':k==='early'?'A little later! Jump when the ring turns gold.':'A little sooner! Jump the moment the ring turns gold.',2.8)},
         full:first=>{this.tell=first;r.cue('levelComplete',r.hero.p);if(!first)r.speak('Another barrel full. What feet we have!',3.4)}}))
      const c=this.corky=new Fruitling(u,{r:.36,tall:1.52,skin:0xc79a66,light:0xe9c793,dark:0x7f5a36,wrinkles:.45,seed:51,limb:0x8a6540,boot:0xb98a58,glove:0xe6d3b0,brow:0x5a3f2a,brows:1.3,moustache:0x6a4a30,top:'straw',ink:0xd9b45a,apron:0x7a3558,cheeks:0xe09a78})
      const p=r.book.get('corky');c.root.position.copy(p.at);c.root.rotation.y=p.angle??0;site.show(c.root,true)
   }
   reset(){this.tell=false}
   step(){
      const {r}=this;if(!this.tell||r.chat||r.trail.scene||!r.hero.grounded)return
      this.tell=false;r.sayFor=0
      r.chat={p:r.book.get('corky').at,tall:1.5,tone:41,age:0,saying:0,lines:[say('FULL! A whole barrel! Taste it! … No, do not taste it. Your feet were in it.'),say('But the COLOUR! I dyed you something in it. There. Now everybody can see that you had a good year.')],
         then:()=>{const f=r.journal.flags;f.add(wareKey('vintage'));wear(f,'vintage');r.dirty=true;r.cue('itemGet',r.hero.p);r.speak('The Vintage scarf! Moss keeps the other ones for us, if we want to change.',4.4)}}
   }
   draw(t:number,_dt:number,eye:V){
      const {r,corky:c,vat}=this,h=r.hero.p,p=c.root.position;if(!(c.root.visible=p.distanceToSquared(eye)<60*60))return
      const talk=r.chat?.line?.name==='Corky'&&r.chat.saying<.25+r.chat.line.text.length*.034?1:0,beat=((r.t-vat.due)/1.2%1+1)%1,near=h.distanceTo(p)
      c.pose({t,look:near<9?h.clone().add(new V(0,.2,0)):undefined,talk,glad:vat.on?.8:r.journal.flags.has('press')?.9:.2,hop:vat.on?.20*Math.max(0,Math.sin(beat*Math.PI*2-Math.PI*1.1)):0,wave:!r.chat&&!vat.on&&near>3.6&&near<13&&!r.journal.flags.has('press')?1:0})
   }
}
