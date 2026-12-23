import {tick} from '../../shell/motion'
import {rewardSeed} from '../../berry/game/rewards'
import {V,clamp,mix} from '../../src/math'
import type {Cue} from '../../berry/game/run'
import type {Fall} from '../../berry/game/company'
import {Player,type Orders as Base} from '../../berry/game/player'
import {Stall} from '../../berry/game/stall'
import {Tips} from '../../berry/game/nudge'
import type {Sfx} from '../../../src/audio/audio'
import {indoors as inHall} from '../stage/plan'
import {hillAt} from '../stage/hill'
import {inTower} from '../stage/tower'
import type {Floor} from './floor'
import {Gifts} from './gifts'
import {Journal,available,released} from './journal'
import {Banana,Peels,type Foe} from './patrol'
import {Stamper} from './stamper'
import {Tin} from './tin'
import {start,type Directory,type Place} from './places'
import {Trail} from './trail'
import {tips} from './tips'

export {available}
export {tick}
export type Orders=Base
export interface Aim{at:V;hint:string}
export const range=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
// Whoever waits at the end. He is not at home yet.
export class Nobody{
   battling=false;hp:number=5;story?:'before'|'after';saying=0;sentence=0;lines=0;inTune=false;song=false;yaw=0
   readonly p=new V(100,12,0)
   proceed(){this.story=undefined}
}
// How deep one may fall. The harbour is down there, and in the hall the dark.
export const deep=3.2
const indoors=(x:number,n:number,y:number)=>inHall(x,n,y)||inTower(x,n,y)

export class Run{
   readonly hero:Player
   readonly enemies:Foe[]
   readonly patrol:Banana[]
   readonly tins:Tin[]
   readonly stampers:Stamper[]
   readonly peels:Peels
   readonly trail:Trail
   readonly gifts:Gifts
   readonly tips:Tips
   readonly stall:Stall
   readonly jan=new Nobody()
   get sling(){return this.trail.sling}
   get glide(){return this.trail.glide}
   trading=false
   readonly sounds:Cue[]=[]
   t=0
   dirty=false
   coins=0
   get seeds(){return this.journal.seeds}
   combo=0;falls=0;jumps=0;kills=0;shotsFired=0
   section=0
   message='';sayFor=0;hintId=''
   chapter=0
   checkpointTime=-9
   showEnd=false
   teaching=false
   down=0
   spill?:Fall
   near?:Place
   private wound=-9
   private footsteps=0
   private lastStep=-1
   private reach=0
   private notes=0
   private sights=new Set<string>()
   constructor(readonly floor:Floor,readonly journal=new Journal(),readonly limit=released){
      const {book}=floor
      floor.done=id=>journal.flags.has(id)
      this.hero=new Player(floor,kind=>{
         if(kind==='jump'||kind==='doubleJump')this.jumps++
         if(kind==='land'){this.combo=0;this.lastStep=this.t}
         this.cue(kind,this.hero.p)
      })
      this.stampers=book.guards.filter(f=>f.stamp).map((f,i)=>new Stamper(f,i))
      this.patrol=book.guards.filter(f=>!f.tin&&!f.stamp).map((f,i)=>new Banana(f,i));this.tins=book.guards.filter(f=>f.tin).map((f,i)=>new Tin(f,i))
      this.enemies=[...this.patrol,...this.tins,...this.stampers]
      this.peels=new Peels(this)
      for(const item of book.items)if(item.kind==='gem'&&journal.inventory.has(item.id))this.coins++
      this.stall=new Stall(this);this.gifts=new Gifts(this)
      this.tips=new Tips(this,tips,()=>!!(this.trail.scene||this.trail.ride||this.trail.prize||this.spill||this.down||this.trading||this.jan.story))
      this.trail=new Trail(this)
      this.resume()
   }
   get book():Directory{return this.floor.book}
   cue(kind:Sfx,at:V,tone?:number,phrase?:number){this.sounds.push({kind,at:at.clone(),tone,phrase})}
   speak(text:string,time=4.6,id=''){this.message=text;this.sayFor=time;this.hintId=id}
   resume(){
      const {hero,journal,book}=this,o=book.named.get(journal.checkpoint)
      this.showEnd=this.teaching=false
      this.spill=undefined;this.near=undefined
      this.wound=-9
      this.reach=this.down=this.combo=0
      if(o){
         // Beside the lamp and facing on, clear of the post itself.
         // The gantry opens west towards the roots. Leave room behind the
         // camera under the arch and line the walk up with the basket rail.
         const spawns:Record<string,[number,number,number]>={craneLight:[-1.6,1.2,-.4],beltLight:[-2.2,1.2,-.35],light1:[1.8,1.9,.5],pressLight:[-1.4,-1.2,1.2],eastLight:[-1.1,1.2,-1.2],campLight:[1.6,1.5,.2],hubLight:[1.1,-1.3,.6],tankLight:[-1.5,-1.6,3.3],whistleLight:[-1.1,1.3,-.3],boilerLight:[1.2,-.6,.2],walkLight:[1.8,.2,2.9],light2:[-1.6,-1.8,.3],bankLight:[-1.4,1.6,-.4],gantryLight:[-1,-4.06,-Math.PI/2],light3:[2,-1.6,.6],mailLight:[-1.5,.4,Math.PI-.5],westLight:[1.4,.4,2.2],ringLight:[-1.2,-1.6,Math.PI+.6],streetLight:[1.5,-1.6,Math.PI/2],crownLight:[-1.8,1,-Math.PI/2-.3],light4:[1.4,-1.6,-.4]}
         const [dx,dn,heading]=spawns[o.id]??[-.8,-.8,0],p=new V(o.at.x+dx,o.at.y,o.at.z-dn)
         p.y=this.floor.surface(p.x,p.z,o.at.y+.6)
         hero.set(p,Math.PI-heading)
         this.section=Math.min(o.stop?o.area:o.area+1,this.limit-1)
      }else{
         hero.set(start(),Math.PI-.18)
         this.section=0
      }
      this.trail.reset();this.peels.reset()
      for(const e of this.enemies)e.calm()
      for(const e of this.patrol)if(e.def.when)e.out=this.journal.flags.has(e.def.when)
      hero.immune=1.6
   }
   reset(){
      this.resume()
      this.cue('respawn',this.hero.p)
      this.speak(this.journal.checkpoint==='home'?'Back on the gallery.':'The lantern kept your place.',2.2)
   }
   hurt(source:V,fall=false,shove=5.6){
      const h=this.hero
      if((!fall&&h.immune>0)||this.down>0||this.spill)return
      if(fall?this.t-this.wound>1.05&&!this.gifts.float():!this.gifts.ward())this.journal.hearts--
      this.wound=fall?-9:this.t
      this.dirty=true
      this.combo=0
      if(fall){
         const at=h.p.clone(),lake=this.trail.deep.tide.under(at.x,-at.z,at.y),hill=-at.z<-29&&!indoors(at.x,-at.z,at.y),water=lake>-9||!hill&&!indoors(at.x,-at.z,at.y)
         at.y=lake>-9?lake+.05:water?.1:at.y
         this.spill={at,back:h.safe.clone(),age:0,water,speed:clamp(-h.v.y/12,.57,1.26)}
         this.reach=this.sayFor=this.chapter=0
         this.near=undefined
         this.glide.reset();this.trail.blade.reset()
         this.cue(water?'splash':'fall',at)
         h.v.setScalar(0);h.push.setScalar(0)
         h.guard=false;h.pace=h.spin=0
      }else{
         this.cue('hurt',h.p)
         h.push.copy(h.p).sub(source).setY(0).normalize().multiplyScalar(shove)
         h.v.set(0,3.063,0);h.stun=.163
         h.grounded=false;h.launch='hurt';h.liftAge=0
      }
      if(!this.journal.hearts&&!this.gifts.sip()){this.down=1.41;this.cue('death',h.p)}
      h.immune=1.874
   }
   private revive(){
      this.journal.hearts=this.journal.maxHearts
      this.reset();this.dirty=true
   }
   private rescue(spill:Fall,dt:number){
      spill.age+=dt
      if(this.down>0)this.down-=dt
      if(!this.journal.hearts){
         if(this.down>0)return
         this.falls++
         this.revive()
         return
      }
      if(spill.age<.96)return
      this.spill=undefined
      this.falls++
      this.hero.set(spill.back,this.hero.yaw)
      this.trail.docks.belts.reset();this.trail.docks.hoist.reset();this.trail.mill.lift.reset()
      // Where he last stood the syrup may stand by now.
      if(this.trail.deep.tide.under(spill.back.x,-spill.back.z,spill.back.y)>spill.back.y){this.resume();this.cue('respawn',this.hero.p);return}
      this.hero.immune=1.874
      // Nobody throws anything at somebody who is still dripping.
      for(const e of this.enemies)e.calm(2.6)
      this.cue('respawn',this.hero.p)
   }
   private pick(){
      const h=this.hero.p,riding=!!this.trail.ride,{carrying}=this.trail.docks.belts,wide=riding?1.5:1.31
      for(const {kind,id,at,area} of this.book.items){
         if(area>=this.limit||Math.abs(at.z-h.z)>wide||Math.abs(at.x-h.x)>wide||this.journal.inventory.has(id))continue
         if(range(h,at)>(riding||carrying>3?1.1:kind==='gem'?.739:.809)||h.y>at.y+(riding?.9:.28)||h.y+1.57<at.y-(riding?.5:0))continue
         this.journal.inventory.add(id)
         this.dirty=true
         if(kind==='gem'){
            this.coins++
            // Every gem is the next note of the Gearwork March.
            this.cue('coin',at,[62,64,65,67,69,65,69,67,65,64,62][this.notes++%11]+12)
         }else if(kind==='heart'){
            const refill=this.journal.hearts<this.journal.maxHearts
            this.journal.hearts=Math.min(this.journal.hearts+1,this.journal.maxHearts)
            this.cue('heart',at)
            this.speak(refill?'One heart back!':this.gifts.post()?'Into the Love Letter with it, for later.':'Every heart is full!',2.3)
         }else rewardSeed(this,at)
      }
   }
   private threats(dt:number,input:Orders){
      const h=this.hero
      for(const e of this.enemies){
         if(range(h.p,e.p)>46||Math.abs(e.p.y-h.p.y)>22)continue
         e.step(this,dt)
         if(e.hit>=0||e.away||e.peace)continue
         const y=e.p.y+e.lift,dist=range(h.p,e.p),rise=h.p.y-y
         const front=(e.p.x-h.p.x)*Math.sin(h.yaw)+(e.p.z-h.p.z)*Math.cos(h.yaw)
         if(dist<1.36&&h.striking&&Math.abs(rise)<.9&&front>=.22*dist){
            e.toss(h.p)
            this.cue('block',e.p)
            continue
         }
         if(dist>.86||rise>1.7||rise< -1.2)continue
         if(h.v.y<=0&&!h.grounded&&h.last.y>y+.9&&rise<=1.45){
            e.bop(this)
            if(e.hit>=0){this.kills++;this.combo++}
            h.leap('stomp',input.hold?9.31:7.68)
            h.immune=Math.max(h.immune,.26)
            this.cue('stomp',e.p)
            if(this.combo>1)this.cue('combo',h.p)
         }else if(dist<.6&&rise<1.1&&rise>-1.3){
            if(h.guard&&front>=.1*dist){
               e.toss(h.p);this.cue('block',h.p)
               h.push.copy(h.p).sub(e.p).setY(0).normalize().multiplyScalar(3.2)
            }else if(!h.immune&&!this.trail.busy)e.touch(this)
         }
      }
      this.peels.step(dt)
   }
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
         if(j.checkpoint===o.id||this.trail.busy)return
         j.checkpoint=o.id;j.hearts=j.maxHearts
         this.trail.unlock(o)
         this.checkpointTime=this.t
         this.cue('checkpoint',o.at)
         this.speak(o.text,3.18)
         return
      }
      if(j.completed>o.area){if(j.checkpoint!==o.id){j.checkpoint=o.id;j.hearts=j.maxHearts;this.dirty=true;this.checkpointTime=this.t;this.cue('checkpoint',o.at)}return}
      if(j.completed!==o.area)return
      if(!this.trail.ready(o)){this.trail.once(o.id,o.id==='light5'?'This lantern is cold. It waits for the whistle.':'This lantern is cold. The belt has to run before it gets any fire.',4.6);return}
      j.checkpoint=o.id
      j.completed=o.area+1
      j.hearts=j.maxHearts
      this.checkpointTime=this.t
      this.section=Math.min(j.completed,this.limit-1)
      this.cue('checkpoint',o.at)
      this.dirty=true
      if(j.completed>=this.limit)this.speak('The sixth lantern! Behind that gate is the Shipping Hall. Soon.',7)
      else{this.speak('A light to lead us home.',3.7);this.chapter=3.43}
   }
   private visit(){
      const h=this.hero
      let nearby:Place|undefined,best=Infinity
      for(const o of this.book.places){
         const distance=range(h.p,o.at),dy=h.p.y-o.at.y
         if(o.area>=this.limit||distance>17||Math.abs(dy)>9)continue
         this.trail.pass(o,distance,dy)
         if(distance>5.3||Math.abs(dy)>2.9)continue
         if(o.kind==='lantern'&&distance<2.41&&Math.abs(dy)<1.24&&h.grounded){this.mark(o);this.gifts.refill(o)}
         if(o.kind==='sign'&&distance<3.18&&Math.abs(dy)<1.4&&!this.sights.has(o.id)&&this.sayFor<1){
            this.sights.add(o.id)
            this.speak(o.text,5.6,o.id)
         }
         if(distance<1.97&&distance<best&&Math.abs(dy)<1.15&&(this.trail.prompt(o)||(o.kind==='console'||o.kind==='board')&&this.trail.manned)){nearby=o;best=distance}
      }
      this.near=nearby
   }
   step(input:Orders,dt=tick){
      this.t+=dt
      this.journal.clock+=dt
      if(this.showEnd)return
      this.sayFor=Math.max(0,this.sayFor-dt)
      this.chapter=Math.max(0,this.chapter-dt)
      const h=this.hero
      if(this.spill){this.rescue(this.spill,dt);return}
      if(this.down>0){
         this.down-=dt
         if(this.down<=0)this.revive()
         return
      }
      // What he does at the console is said there, and not with his hands.
      const manned=this.trail.manned
      this.trail.stepOrders(dt,input)
      this.footsteps+=h.grounded?h.stride:0
      if(this.footsteps>mix(.522,1.017,clamp(h.pace*.174))&&this.t-this.lastStep>.154){
         this.cue('step',h.p);this.footsteps=0;this.lastStep=this.t
      }
      if(!this.trail.busy){
         if(h.p.y<this.brim()){this.hurt(h.p,true);return}
         // Never send anyone back to a brink, a belt or a crate that moves.
         if(h.grounded&&h.touchdown>.26&&!h.immune)this.floor.haven(h.p,h.safe)
      }
      if(!this.trail.scene)this.threats(dt,input)
      this.gifts.step(dt);this.tips.step(dt)
      this.pick()
      if(manned){this.visit();return}
      const shown=input.interact?this.near:undefined
      this.reach=input.interact?.163:Math.max(0,this.reach-dt)
      this.visit()
      const target=shown&&this.trail.prompt(shown)&&range(h.last,shown.at)<2.28?shown:this.near
      if(target&&this.reach&&(input.interact||target.kind==='chest')){
         this.trail.interact(target)
         this.reach=0
         if(!this.trail.prompt(target))this.near=undefined
      }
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
      return j.completed>3?this.trail.roofs.objective():j.completed>2?this.trail.tower.objective():j.completed>1?this.trail.deep.objective():j.completed?this.trail.mill.objective():this.trail.docks.objective()
   }
}
