import {tin} from '../../src/gameplay/enemies'
import {tick} from '../../shell/motion'
import type {V} from '../../src/math'
import {Quest,range,type Aim,type Spawns} from '../../src/gameplay/quest'
import type {Fall} from '../../src/gameplay/company'
import type {Orders as Base} from '../../src/gameplay/player'
import {Stall} from '../../src/gameplay/stall'
import {Tips} from '../../src/gameplay/nudge'
import {indoors as inHall} from '../stage/plan'
import {hillAt} from '../stage/hill'
import {inTower} from '../stage/tower'
import {inDepot} from '../stage/depot'
import type {Floor} from './floor'
import {Gifts} from './gifts'
import {Journal,available,released} from './journal'
import {Slicks} from '../../src/gameplay/slick'
import {spills} from '../stage/spills'
import {Banana,Peels,type Foe} from './patrol'
import {Stamper} from './stamper'
import {Tin} from './tin'
import {start,type Place} from './places'
import {Trail} from './trail'
import {tips} from './tips'

export {available}
export {tick}
export type Orders=Base
export {range,type Aim}
// How deep one may fall. The harbour is down there, and in the hall the dark.
export const deep=3.2
const indoors=(x:number,n:number,y:number)=>inHall(x,n,y)||inTower(x,n,y)||inDepot(x,n,y)

// How far he reaches on a line or in a tube, and how far on a belt.
const riding={wide:1.5,reach:1.1,up:.9,down:.5},onBelt={wide:1.31,reach:1.1,up:.28,down:0}

export class Run extends Quest<Place,Floor>{
   readonly enemies:Foe[]
   readonly patrol:Banana[]
   readonly tins:Tin[]
   readonly stampers:Stamper[]
   readonly peels:Peels
   readonly slicks=new Slicks(this,spills,{first:'Whoa! Banana oil. If only these boots had some grip!',held:'The Grip Soles! Not even a wobble.'})
   readonly trail:Trail
   readonly gifts:Gifts
   readonly tips:Tips
   readonly stall:Stall
   // Whoever waits at the end.
   get jan(){return this.trail.depot.king}
   get sling(){return this.trail.sling}
   get glide(){return this.trail.glide}
   constructor(floor:Floor,journal=new Journal(),limit=released){
      super(floor,journal,limit)
      const {book}=floor
      floor.done=id=>journal.flags.has(id)
      this.stampers=book.guards.filter(f=>f.stamp).map((f,i)=>new Stamper(f,i))
      this.patrol=book.guards.filter(f=>!f.tin&&!f.stamp).map((f,i)=>new Banana(f,i));this.tins=book.guards.filter(f=>f.tin).map((f,i)=>new Tin(f,i))
      this.enemies=[...this.patrol,...this.tins,...this.stampers]
      this.peels=new Peels(this)
      this.stall=new Stall(this);this.gifts=new Gifts(this)
      this.tips=new Tips(this,tips,()=>!!(this.trail.scene||this.trail.mill.board.manned||this.trail.ride||this.trail.prize||this.spill||this.down||this.trading||this.jan.story))
      this.trail=new Trail(this)
      this.resume()
   }
   // Beside the lamp and facing on, clear of the post itself. The gantry opens
   // west towards the roots. Leave room behind the camera under the arch and
   // line the walk up with the basket rail.
   protected override readonly spawns:Spawns={light5:[-3.2,-1.7,1.86],depotLight:[.9,-2.7,1.5],craneLight:[-1.6,1.2,-.4],beltLight:[-2.2,1.2,-.35],light1:[1.8,1.9,.5],pressLight:[-1.4,-1.2,1.2],eastLight:[-1.2,-1.7,Math.PI-.25],campLight:[1.6,1.5,.2],hubLight:[1.1,-1.3,.6],tankLight:[-1.5,-1.6,3.3],whistleLight:[-1.1,1.3,-.3],boilerLight:[1.2,-.6,.2],walkLight:[1.8,.2,2.9],light2:[-1.6,-1.8,.3],bankLight:[-1.4,1.8,-Math.PI/2+.2],gantryLight:[-1,-4.06,-Math.PI/2],light3:[2,-1.6,.6],mailLight:[-1.5,.4,Math.PI-.5],westLight:[1.4,.4,2.6],ringLight:[-2.0,-1.6,Math.PI+.2],streetLight:[1.9,-1.6,.85],crownLight:[-1.8,-1.2,-Math.PI/2+.3],light4:[1.4,-1.6,-.4]}
   protected override readonly welcome={home:'Back on the gallery.'}
   // Every gem is the next note of the Gearwork March.
   protected override readonly tune=[74,76,77,79,81,77,81,79,77,76,74]
   protected override readonly notice=[17,9] as const
   protected override readonly reading=5.6
   protected override readonly shape=tin
   protected override dawn(){return {at:start(),yaw:Math.PI-.18}}
   protected override settle(){
      this.trail.reset();this.peels.reset()
      for(const e of this.enemies)e.calm()
      for(const e of this.patrol)if(e.def.when)e.out=this.journal.flags.has(e.def.when)
   }
   protected override landing(at:V){
      const inside=indoors(at.x,-at.z,at.y),lake=this.trail.deep.tide.under(at.x,-at.z,at.y),hill=-at.z<-29&&!inside,water=lake>-9||!hill&&!inside
      at.y=lake>-9?lake+.05:water?.1:at.y
      return {water,sound:water?'splash' as const:'fall' as const}
   }
   protected override letGo(){this.glide.reset();this.trail.blade.reset()}
   protected override fetch(fall:Fall){
      super.fetch(fall)
      this.trail.docks.belts.reset();this.trail.docks.hoist.reset();this.trail.mill.lift.reset()
      // Where he last stood the syrup may stand by now.
      if(this.trail.deep.tide.under(fall.back.x,-fall.back.z,fall.back.y)>fall.back.y)this.resume()
      // Nobody throws anything at somebody who is still dripping.
      for(const e of this.enemies)e.calm(2.6)
   }
   protected override get grip(){return this.trail.ride?riding:this.trail.docks.belts.carrying>3?onBelt:undefined}
   protected override before(){super.before();this.slicks.step(tick)}
   protected override threats(dt:number,input:Orders){super.threats(dt,input);this.peels.step(dt)}
   remember(solo=false){
      const j=this.journal
      if(solo&&!j.flags.has('solo')){j.flags.add('solo');this.dirty=true}
      if(!j.flags.has('tablet'))return
      if(this.trail.roofs.inTune)this.trail.roofs.blow()
      else this.speak('Somewhere a wheel begins to turn in time.',2.6)
   }
   mark(o:Place){
      const {journal:j}=this
      if(o.stop){
         // The lamp he touched last is the one that keeps his place.
         if(j.checkpoint!==o.id&&!this.trail.busy)this.camp(o)
         return
      }
      if(j.completed>o.area){if(j.checkpoint!==o.id){j.checkpoint=o.id;j.hearts=j.maxHearts;this.dirty=true;this.checkpointTime=this.t;this.cue('checkpoint',o.at)}return}
      if(j.completed!==o.area)return
      if(!this.trail.ready(o)){this.trail.once(o.id,o.id==='light5'?'This lantern is cold. It waits for the whistle.':'This lantern is cold. The belt has to run before it gets any fire.',4.6);return}
      this.kindle(o,o.area+1>=this.limit?['A light to lead us home. On from here, the way is still shut.',6]:undefined)
   }
   // What he does at the console is said there, and not with his hands.
   protected override get occupied(){return !!this.trail.manned}
   protected override offers(o:Place){return this.trail.prompt(o)||(o.kind==='console'||o.kind==='board')&&this.trail.manned}
   protected override perils(){
      if(this.trail.busy)return false
      const h=this.hero
      if(h.p.y<this.brim()){this.hurt(h.p,true);return true}
      // Never send anyone back to a brink, a belt or a crate that moves.
      if(h.grounded&&h.touchdown>.26&&!h.immune)this.floor.haven(h.p,h.safe)
      return false
   }
   // How deep he may be here. As long as the lift is asleep the cellar is only a
   // hole he has fallen into.
   private brim(){
      const {x,y,z}=this.hero.p
      // In the tower everybody lands in the letters. Between it and the hall is
      // the hill.
      if(inTower(x,-z,y))return -9
      if(!indoors(x,-z,y)&&(z>29||(x<-1.9||x>113.9)&&z>-22))return Math.max(deep,hillAt(x,-z)+.3)
      if(!this.journal.flags.has('lift')||!indoors(x,-z,y))return deep
      const lake=this.trail.deep.tide.under(x,-z,y)
      return lake>-9?lake-.12:-1
   }
   objective():Aim{
      const j=this.journal
      return j.completed>4?this.trail.depot.objective():j.completed>3?this.trail.roofs.objective():j.completed>2?this.trail.tower.objective():j.completed>1?this.trail.deep.objective():j.completed?this.trail.mill.objective():this.trail.docks.objective()
   }
}
