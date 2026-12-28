import type {Object3D} from 'three'
import type {V} from '../math'
import type {Scene} from '../camera/scenes'
import {Blade,type Cut} from './blade'
import type {Placed} from './directory'
import {Glide} from './glide'
import {held} from './hands'
import type {Journal} from './journal'
import type {Orders,Player} from './player'
import {Sling,type Archer,type Mark as AnyMark} from './sling'
import {asks} from './stall'
import {Switchboard} from './switches'
import type {Sfx} from '../../../src/audio/audio'

// Everything on an island that answers to Vooo is a part: one object that
// builds its picture, is as solid as it looks, and knows what happens when he
// steps on it, uses it, shoots at it or cuts it. The trail only goes round and
// asks. So a new contraption is one new file, and nothing else has to know.
export interface Part<P extends Placed=Placed>{
   /** Before he moves. Whatever carries him moves its picture here. */
   before?(dt:number,input:Orders):void
   /** After he has moved. */
   step?(dt:number,input:Orders):void
   /** He goes by something with a name. */
   pass?(o:P,distance:number,dy:number):void
   /** What the button would do to it, in two words. */
   prompt?(o:P):string|undefined
   /** True if it was this part's to deal with. */
   use?(o:P):boolean|void
   marks?(list:Mark[]):void
   cuts?(list:Cut[]):void
   /** What the Anchor Hammer breaks. */
   cracks?(list:Cut[]):void
   reset?():void
   /** His feet are not his own. */
   readonly busy?:boolean
   draw?(t:number,dt:number,eye:V):void
   readonly node?:Object3D
}
export interface Prey{readonly p:V;hit:number;readonly heart:number;readonly hard?:boolean;readonly def:{id:string};peace?:boolean
   pop(r:unknown):void;split?(r:unknown,from:V):void}
export interface Mark extends AnyMark{foe?:Prey}
/** What comes out of a chest that is not gems. */
export interface Present{gift:string;name:string;says:string;does:string}
export interface Wanderer extends Archer{
   readonly hero:Player
   readonly journal:Journal
   readonly book:{places:Placed[]}
   readonly gifts:Archer['gifts']&{open?(o:Placed):void;reset():void}
   readonly stall:{notice(distance:number):void}
   readonly enemies:readonly Prey[]
   readonly jan?:{story?:unknown}
   kills:number;combo:number;shotsFired:number;coins:number;sayFor:number;dirty:boolean;trading:boolean;teaching:boolean
   speak(text:string,time?:number,id?:string):void
   cue(kind:Sfx,at:V,tone?:number,phrase?:number):void
}
export interface Setting{
   /** The way back to the nearest road, for whoever hangs under the parasol. */
   home(p:V):{x:number;z:number;far:number}
   /** Does the air of this island carry the parasol already? */
   sings():boolean
   /** How fast the air rises where he is, if it does. */
   lift?(p:V):number
   presents:Record<string,Present>
   gold:Record<string,number>
}
export class Handiwork<R extends Wanderer,P extends Placed=Placed> extends Switchboard<R>{
   prize?:P
   revealAge=0
   /** Seconds until the torch in his hand goes out. */
   ember=0
   guide?:V
   aside=0
   scene?:Scene
   ride?:object
   readonly parts:Part<P>[]=[]
   readonly sling:Sling<Mark>
   readonly glide:Glide
   readonly blade:Blade<Mark>
   private after?:()=>void
   private wrist:Mark[]=[]
   constructor(r:R,readonly setting:Setting){
      super(r)
      this.sling=new Sling<Mark>(r,{armed:()=>r.journal.carries('sling'),busy:()=>this.busy,marks:()=>this.marks(),strike:(m,at)=>this.strike(m,at),loosed:()=>{r.shotsFired++}})
      this.glide=new Glide(r,{has:()=>r.journal.carries('parasol'),sings:()=>setting.sings(),busy:()=>this.busy,home:p=>setting.home(p),lift:p=>setting.lift?.(p)??0,says:(id,text)=>this.once(id,text)})
      this.blade=new Blade<Mark>(r,{armed:()=>!!held(r.journal,'near'),busy:()=>this.busy,marks:()=>this.marks(),cuts:()=>this.cuts(),cracks:()=>this.cracks(),slash:(m,at)=>this.slash(m,at)})
      // A chest is called what lies in it.
      for(const o of r.book.places)if(o.kind==='chest'&&!o.text&&setting.presents[o.id])o.text=setting.presents[o.id].name
      for(const o of r.book.places){this.restore(o);if(o.kind==='chest'&&this.unlocked(o))r.coins+=this.gold(o)}
   }
   add<T extends Part<P>>(p:T){this.parts.push(p);return p}
   gold(o:{id:string}){return this.setting.gold[o.id]??0}
   // Carried, at work, or watching.
   get busy(){return !!this.scene||!!this.ride||!!this.prize||!!this.r.jan?.story||this.parts.some(p=>p.busy)}
   get armed(){return this.sling.armed}
   get aim(){return this.sling.aim}
   get shots(){return this.sling.shots}
   get aimAge(){return this.sling.aimAge}
   reset(){
      this.prize=undefined;this.revealAge=0;this.ember=0;this.end()
      this.sling.reset();this.glide.reset();this.blade.reset();this.r.gifts.reset()
      for(const p of this.parts)p.reset?.()
   }
   /** Something is shown. What it leads to happens in any case. */
   show(scene:Omit<Scene,'age'>,then?:()=>void){this.end();this.scene={...scene,age:0};this.said=0;this.after=then;this.glide.reset()}
   private said=0
   private tell({says=[],age}:Scene,until=age){let o;while(this.said<says.length&&says[this.said].t<=until)o=says[this.said++];if(o)this.r.speak(o.text,o.time)}
   // Whoever comes back from a view has no eyes for what has crept up on him: a second's grace.
   private end(){const f=this.after,{hero}=this.r;if(this.scene){this.tell(this.scene,Infinity);hero.immune=Math.max(hero.immune,1.4)}this.scene=undefined;this.after=undefined;f?.()}
   private marks(){
      const list=this.wrist;list.length=0
      for(const e of this.r.enemies)if(e.hit<0&&!e.peace)list.push({id:e.def.id,at:e.p.clone().setY(e.p.y+e.heart),foe:e})
      for(const p of this.parts)p.marks?.(list)
      return list
   }
   private cracks(){const list:Cut[]=[];for(const p of this.parts)p.cracks?.(list);return list}
   private cuts(){const list:Cut[]=[];for(const p of this.parts)p.cuts?.(list);return list}
   private strike({foe,hit}:Mark,at:V){
      const {r}=this
      if(!foe){hit?.(at);return}
      if(foe.hit>=0)return
      foe.pop(r);if(foe.hit>=0){r.kills++;r.cue('pebbleHit',at)}
   }
   private slash({foe,hit}:Mark,at:V){
      const {r}=this
      if(!foe){hit?.(at);return}
      if(foe.hit>=0)return
      if(foe.split)foe.split(r,r.hero.p);else foe.pop(r)
      if(foe.hit>=0){r.kills++;r.combo++;r.cue('stomp',at)}
   }
   pass(o:P,distance:number,dy:number){
      if(o.kind==='stall')this.r.stall.notice(distance)
      for(const p of this.parts)p.pass?.(o,distance,dy)
   }
   stepOrders(dt:number,orders:Orders){
      if(this.scene){
         const s=this.scene
         s.age+=dt;this.tell(s)
         if(s.age>.5&&(orders.interact||orders.jump)||s.age>=s.span)this.end()
         orders.interact=orders.jump=orders.shoot=orders.dash=orders.guard=orders.bonk=false;orders.east=orders.north=0
      }
      for(const p of this.parts)p.before?.(dt,orders)
      this.carry()
      this.blade.step(dt,orders);this.sling.step(dt,orders);this.glide.step(dt,orders)
      if(!this.ride)this.r.hero.step(dt,orders,true)
      this.settle()
      for(const p of this.parts)p.step?.(dt,orders)
   }
   /** What he stands on takes him along, and notices that he is there. */
   protected carry(){}
   protected settle(){}
   interact(o:P){
      const {r}=this
      if(o.kind==='sign'){r.speak(o.text,5.6,o.id);return}
      if(o.kind==='stall'){r.trading=true;return}
      if(this.use(o))return
      for(const p of this.parts)if(p.use?.(o))return
      if(o.kind!=='chest'||this.unlocked(o))return
      this.receive(o)
      const gold=this.gold(o),present=this.setting.presents[o.id]
      if(gold){r.coins+=gold;r.speak(gold+' gems! '+(o.text||'Somebody hid them well.'),4.6)}
      else if(present){r.dirty=true;r.speak(present.says,6.4)}
      else{
         const j=r.journal
         j.hearts=Math.min(j.maxHearts,j.hearts+1);r.cue('heart',o.at)
         r.speak(j.hearts===j.maxHearts?'Every heart is full!':'One heart back!')
      }
   }
   /** He holds it up. Out of a chest, or wherever else something lies that is good for something. */
   receive(o:P){
      const {r}=this,present=this.setting.presents[o.id]
      this.unlock(o);this.prize=o;this.revealAge=0;r.cue('chestOpen',o.at)
      if(o.kind!=='chest'&&present)r.speak(present.says,6.4)
   }
   /** What only this island has, and is too small to be a part. */
   protected use(_o:P):boolean{return false}
   protected says(_o:P):string|undefined{return undefined}
   /** May this chest be opened yet? */
   protected kept(_o:P){return false}
   prompt(o?:P):string{
      if(!o||this.scene||this.ride||this.prize)return ''
      const own=this.says(o);if(own!==undefined)return own
      for(const p of this.parts){const s=p.prompt?.(o);if(s!==undefined)return s}
      if(o.kind==='sign')return this.r.sayFor===0?'Read':''
      if(o.kind==='chest')return !this.unlocked(o)&&!this.kept(o)?'Open chest':''
      if(o.kind==='stall')return asks
      return ''
   }
   draw(t:number,dt:number,eye:V){for(const p of this.parts)p.draw?.(t,dt,eye)}
}
