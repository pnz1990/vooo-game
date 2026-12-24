import type {V} from '../../src/math'
import type {Orders} from '../../berry/game/player'
import {asks} from '../../berry/game/stall'
import {Sling,type Mark as AnyMark} from '../../berry/game/sling'
import {Glide} from '../../berry/game/glide'
import type {Scene} from '../../berry/game/scenes'
import {hall,towers,yard} from '../stage/plan'
import {depot} from '../stage/depot'
import {span,tower} from '../stage/tower'
import {Blade} from '../../berry/game/blade'
import {Deep} from './deep'
import {Docks} from './docks'
import {Mill} from './mill'
import {Sorting} from './sorting'
import {Rooftops} from './rooftops'
import {Depot} from './depot'
import type {Foe} from './patrol'
import type {Place} from './places'
import type {Run} from './run'

// What the slingshot can find here.
export interface Mark extends AnyMark{foe?:Foe}
const inside=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
// The hall, the quay and the towers. Out over the harbour the wind turns him
// round, before there is nothing but water.
const grounds=[[0,hall.x1,-hall.n,42],[yard.x0,yard.x1,42,80],[44,towers.one.x1,33,towers.two.n1],[70,towers.east.x1,58,68],[tower.x0,tower.x1,tower.n0,tower.n1],[span.x0,span.x1,tower.n1,-30],[0,hall.x1,42,70],[hall.x1,depot.x+depot.r,depot.n-depot.r,depot.n+depot.r],[13,23,-51,-41],[79,111,-55,-hall.n]] as const
export function home(p:V){
   const n=-p.z
   let far=Infinity,x=0,z=0
   for(const [x0,x1,n0,n1] of grounds){
      const dx=inside(p.x,x0,x1)-p.x,dz=n-inside(n,n0,n1),d=Math.hypot(dx,dz)
      if(d<far){far=d;x=dx/(d||1);z=dz/(d||1)}
   }
   return {x,z,far}
}
export class Trail{
   prize?:Place
   revealAge=0
   readonly ember=0
   guide?:V
   aside=0
   scene?:Scene
   private after?:()=>void
   readonly opened=new Map<string,number>()
   readonly sling:Sling<Mark>
   readonly glide:Glide
   readonly seen=new Set<string>()
   readonly docks:Docks
   readonly mill:Mill
   readonly deep:Deep
   readonly tower:Sorting
   readonly roofs:Rooftops
   readonly depot:Depot
   readonly blade:Blade<Mark>
   // How long ago something came down on him.
   flat=9
   constructor(readonly r:Run){
      this.sling=new Sling<Mark>(r,{armed:()=>r.journal.carries('sling'),busy:()=>this.busy,marks:()=>this.marks(),
         strike:(m,at)=>this.strike(m,at),loosed:()=>{r.shotsFired++}})
      this.glide=new Glide(r,{has:()=>r.journal.carries('parasol'),sings:()=>true,busy:()=>this.busy,home,says:(id,text)=>this.once(id,text)})
      for(const o of r.book.places)if(this.unlocked(o)){this.opened.set(o.id,-8);if(o.kind==='chest')r.coins+=this.gold(o)}
      this.docks=new Docks(r,this);this.mill=new Mill(r,this);this.deep=new Deep(r,this);this.tower=new Sorting(r,this);this.roofs=new Rooftops(r,this);this.depot=new Depot(r,this)
      this.blade=new Blade<Mark>(r,{armed:()=>r.journal.carries('sword'),busy:()=>this.busy,marks:()=>this.marks(),cuts:()=>[...this.deep.cuts(),...this.tower.cuts(),...this.roofs.cuts(),...this.depot.cuts()],slash:(m,at)=>this.slash(m,at)})
   }
   get ride(){return this.docks.lines.ride??this.tower?.tubes.ride}
   // Carried, at work, or watching. His feet are not his own.
   get busy(){return !!this.scene||!!this.ride||this.manned}
   // At a console: what he does with his hands happens somewhere else.
   get manned(){return this.docks.crane.manned||this.mill?.board.manned}
   gold(o:{id:string}){return o.id==='tideChest'?20:0}
   unlocked(o:{id:string}){return this.r.journal.flags.has(o.id)}
   ready(o:Place){return (o.needs??[]).every(id=>this.r.journal.flags.has(id))}
   unlock(o:{id:string}){
      this.opened.set(o.id,this.r.t)
      this.r.journal.flags.add(o.id);this.r.dirty=true
   }
   reset(){
      this.prize=undefined;this.revealAge=0
      this.end();this.sling.reset();this.glide.reset();this.r.gifts.reset();this.docks.reset();this.mill.reset();this.deep.reset();this.tower.reset();this.roofs.reset();this.depot.reset();this.blade.reset();this.flat=9
   }
   once(key:string,message:string,time=4.1){
      if(this.seen.has(key))return
      this.seen.add(key)
      this.r.speak(message,time,key)
   }
   // Something is shown. What it leads to happens in any case.
   show(scene:Omit<Scene,'age'>,then?:()=>void){this.end();this.scene={...scene,age:0};this.after=then;this.glide.reset()}
   private end(){const f=this.after;this.scene=undefined;this.after=undefined;f?.()}

   get armed(){return this.sling.armed}
   get aim(){return this.sling.aim}
   get shots(){return this.sling.shots}
   get aimAge(){return this.sling.aimAge}
   marks(){
      const list:Mark[]=[]
      for(const e of this.r.enemies)if(e.hit<0&&!e.peace)list.push({id:e.def.id,at:e.p.clone().setY(e.p.y+e.heart),foe:e})
      this.docks.marks(list);this.mill.marks(list);this.deep.marks(list);this.roofs.marks(list)
      return list
   }
   private strike({foe}:Mark,at:V){
      const {r}=this
      if(foe&&foe.hit<0){foe.pop(r);if(foe.hit>=0){r.kills++;r.cue('pebbleHit',at)}}
   }
   private slash({foe,hit}:Mark,at:V){
      const {r}=this
      if(!foe){hit?.(at);return}
      if(foe.hit>=0)return
      foe.split?.(r,r.hero.p)
      if(foe.hit>=0){r.kills++;r.combo++;r.cue('stomp',at)}
   }
   pass(o:Place,distance:number,dy:number){
      if(o.kind==='stall')this.r.stall.notice(distance)
      this.docks.pass(o,distance,dy);this.mill.pass(o,distance,dy);this.deep.pass(o,distance,dy);this.tower.pass(o,distance,dy);this.roofs.pass(o,distance,dy);this.depot.pass(o,distance,dy)
   }
   stepOrders(dt:number,orders:Orders){
      if(this.scene){
         const s=this.scene
         s.age+=dt
         if(s.age>.5&&(orders.interact||orders.jump)||s.age>=s.span)this.end()
         orders.interact=orders.jump=orders.shoot=orders.dash=orders.guard=orders.bonk=false;orders.east=orders.north=0
      }
      this.flat+=dt
      const slides=this.docks.step(dt,orders)
      this.mill.step(dt,orders);this.deep.step(dt);this.roofs.step(dt);this.depot.step(dt)
      const carried=this.tower.step(dt)||slides
      this.blade.step(dt,orders);this.sling.step(dt,orders)
      if(carried)return
      const still=this.manned?{...orders,east:0,north:0,jump:false,guard:false,bonk:false,dash:false}:orders
      this.glide.step(dt,still);this.mill.steam.lift(dt);this.roofs.lift(dt,still);this.depot.lift(dt,!!(still.east||still.north))
      this.r.hero.step(dt,still,true)
      this.docks.after(dt);this.depot.after(dt);if(!this.scene)this.mill.hoop.threat()
   }
   interact(o:Place){
      const r=this.r
      if(o.kind==='sign')r.speak(o.text,5.6,o.id)
      if(o.kind==='stall'){r.trading=true;return}
      this.docks.interact(o);this.mill.interact(o);this.deep.interact(o);this.tower.interact(o);this.roofs.interact(o)
      if(o.kind!=='chest'||this.unlocked(o))return
      this.unlock(o)
      this.prize=o;this.revealAge=0
      r.cue('chestOpen',o.at)
      const gold=this.gold(o)
      if(gold){r.coins+=gold;r.speak(gold+' gems, and only a little sticky!',4.6);return}
      r.gifts.open(o)
   }
   prompt(o?:Place){
      if(!o||this.scene||this.ride)return ''
      if(o.kind==='console')return this.docks.crane.prompt
      if(this.docks.crane.manned)return ''
      if(this.mill.board.manned)return this.mill.prompt(o)
      if(o.kind==='sign'&&this.r.sayFor===0)return 'Read'
      if(o.kind==='chest'&&!this.unlocked(o)&&!this.docks.buried(o))return 'Open chest'
      if(o.kind==='stall')return asks
      return this.docks.prompt(o)||(o.area===4?this.roofs.prompt(o):o.area===3?this.tower.prompt(o):o.area===2?this.deep.prompt(o):this.mill.prompt(o))
   }
}
