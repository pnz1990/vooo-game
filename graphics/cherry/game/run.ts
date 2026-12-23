import {rewardSeed} from '../../berry/game/rewards'
import {V,clamp,mix} from '../../src/math'
import type {Cue} from '../../berry/game/run'
import type {Fall} from '../../berry/game/company'
import {Player,type Orders as Base} from '../../berry/game/player'
import type {Course} from '../../berry/stage/course'
import type {Sfx} from '../../../src/audio/audio'
import {deckOf,inside,isleAt,landing,mouth,paths,terrace,vestibule} from '../stage/isles'
import {level} from '../stage/hollows'
import {aloft,roofed} from '../stage/heartwood'
import {entry} from '../stage/court'
import {court as terraceOf} from '../stage/terraces'
import {Bomb} from './bombs'
import type {Foe} from './foes'
import {Beetle} from './beetles'
import {Moth} from './moths'
import {Silk} from './silks'
import {Flurry} from './flurries'
import type {Floor} from './floor'
import {Journal,available,released} from './journal'
import {Gifts} from './gifts'
import {Tips} from '../../berry/game/nudge'
import {tips} from './tips'
import {Stall} from '../../berry/game/stall'
import {leafRoad,place,start,type Directory,type Place} from './places'
import {Trail} from './trail'

export {available}
export const tick=1/120
export type Orders=Base
export interface Aim{at:V;hint:string}
export const range=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)

export class Run{
   readonly hero:Player
   readonly bombs:Bomb[]
   readonly moths:Moth[]
   readonly beetles:Beetle[]
   readonly silks:Silk[]
   readonly flurries:Flurry[]
   readonly enemies:Foe[]
   readonly trail:Trail
   readonly gifts:Gifts
   readonly tips:Tips
   get sling(){return this.trail.sling}
   get glide(){return this.trail.canopy}
   readonly stall:Stall
   // Somebody is standing at the counter.
   trading=false
   readonly sounds:Cue[]=[]
   t=0
   dirty=false
   coins=0
   get seeds(){return this.journal.seeds}
   combo=0
   falls=0
   jumps=0
   kills=0
   shotsFired=0
   section=0
   private wedged=0
   message=''
   sayFor=0
   hintId=''
   chapter=0
   checkpointTime=-9
   showEnd=false
   // The melodica comes out by itself, with the golden keys lit.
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
      floor.done=id=>id==='fern'?this.trail.depths.bridge:journal.flags.has(id)
      this.hero=new Player(floor,kind=>{
         if(kind==='jump'||kind==='doubleJump')this.jumps++
         if(kind==='land'){this.combo=0;this.lastStep=this.t}
         this.cue(kind,this.hero.p)
      })
      this.bombs=book.foes.filter(f=>!f.flies&&!f.horn&&!f.hangs&&!f.fans).map((f,i)=>new Bomb(f,i))
      this.moths=book.foes.filter(f=>f.flies).map((f,i)=>new Moth(f,i))
      this.beetles=book.foes.filter(f=>f.horn).map((f,i)=>new Beetle(f,i))
      this.silks=book.foes.filter(f=>f.hangs).map((f,i)=>new Silk(f,i))
      this.flurries=book.foes.filter(f=>f.fans).map((f,i)=>new Flurry(f,i))
      this.enemies=[...this.bombs,...this.moths,...this.beetles,...this.silks,...this.flurries]
      for(const item of book.items){
         if(!journal.inventory.has(item.id))continue
         if(item.kind==='gem')this.coins++
      }
      this.stall=new Stall(this);this.gifts=new Gifts(this);this.tips=new Tips(this,tips,()=>!!(this.trail.busy||this.trail.prize||this.spill||this.down||this.trading||this.jan.story))
      this.trail=new Trail(this)
      if(limit>1)floor.back=(x,n,top)=>top>100?Math.max(this.trail.terraces.back(x,n,top),this.trail.court.back(x,n,top)):this.trail.depths.worm.back(x,n,top)
      this.resume()
   }
   get book():Directory{return this.floor.book}
   // Whoever waits at the end. The page knows him by the name of the first.
   get jan(){return this.trail.court.king}
   cue(kind:Sfx,at:V,tone?:number,phrase?:number){this.sounds.push({kind,at:at.clone(),tone,phrase})}
   speak(text:string,time=4.6,id=''){this.message=text;this.sayFor=time;this.hintId=id}
   resume(){
      const {hero,journal,book}=this
      this.trail.reset()
      this.showEnd=this.teaching=false
      this.spill=undefined
      this.near=undefined
      this.wound=-9
      this.reach=this.down=this.combo=0
      for(const e of this.enemies)e.calm()
      const o=book.named.get(journal.checkpoint)
      if(o){
         // Beside the lamp and facing on, clear of the post itself.
         const spawns:Record<string,[number,number,number]>={lampLight:[1.4,-1.7,1.6],millLight:[1.3,1.1,.9],pondLight:[-1.2,1.5,-.7],light1:[1.4,-.6,0],farLight:[-1.9,-.5,2.5],beachLight:[.9,1.3,-1],light2:[-1.2,-1.1,.12],trunkLight:[-1.5,.5,0],westLight:[-1.3,.4,2.7],light3:[1.3,.9,3.14],perchLight:[1.3,1.1,.9],eastLight:[-1.5,.9,-1.9],light4:[-1.3,-1.1,.6],stepsLight:[1.6,1.1,.47],bellLight:[-1.3,-1.4,-.3],light5:[-1.6,.9,-.5],court:[0,0,Math.atan2(-Math.cos(entry),-Math.sin(entry))]}
         const [dx,dn,heading]=spawns[o.id]??[-.8,-.8,0]
         const at=place(o.at.x+dx,-o.at.z+dn,o.at.y)
         at.y=this.floor.surface(at.x,at.z,o.at.y+.6)
         hero.set(at,Math.PI-heading)
         this.section=Math.min(o.stop?o.area:o.area+1,this.limit-1)
      }else{
         hero.set(start(),Math.PI+.42)
         this.section=0
      }
      hero.immune=1.6
   }
   reset(){
      this.resume()
      this.cue('respawn',this.hero.p)
      const at=this.journal.checkpoint
      this.speak(at==='home'?'Back at the lookout.':at==='court'?'Back on the dancing floor.':'The lantern kept your place.',2.2)
   }
   hurt(source:V,fall=false,shove=5.6){
      const h=this.hero
      if((!fall&&h.immune>0)||this.down>0||this.spill)return
      if(!fall||this.t-this.wound>1.05)this.journal.hearts--
      this.wound=fall?-9:this.t
      this.dirty=true
      this.combo=0
      if(fall){
         // A small cloud is always on its way to whoever falls. Under the
         // roof there is only the pool.
         const at=h.p.clone(),water=this.trail.depths.wet(at)
         at.y=water?level:at.y-.2
         this.spill={at,back:h.safe.clone(),age:0,water,cloud:!water,speed:clamp(-h.v.y/12,.57,1.26)}
         this.trail.reset(true)
         this.reach=this.sayFor=this.chapter=0
         this.near=undefined
         this.cue('splash',at)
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
      this.hero.immune=1.874
      this.cue('respawn',this.hero.p)
   }
   private pick(){
      const h=this.hero.p,riding=!!this.trail.ride||!!this.trail.depths.surf||!!this.trail.terraces.ride
      for(const {kind,id,at,area} of this.book.items){
         const wide=riding?1.5:1.31
         if(area>=this.limit||Math.abs(at.z-h.z)>wide||Math.abs(at.x-h.x)>wide||this.journal.inventory.has(id))continue
         if(range(h,at)>(riding?1.25:kind==='gem'?.739:.809)||h.y>at.y+(riding?.9:.28)||h.y+1.57<at.y-(riding?.5:0))continue
         this.journal.inventory.add(id)
         this.dirty=true
         if(kind==='gem'){
            this.coins++
            // Every gem is the next note of the Blossom Waltz.
            this.cue('coin',at,[74,71,67,74,71,69,72,69,65,67][this.notes++%10])
         }else if(kind==='heart'){
            const refill=this.journal.hearts<this.journal.maxHearts
            this.journal.hearts=Math.min(this.journal.hearts+1,this.journal.maxHearts)
            this.cue('heart',at)
            this.speak(refill?'One heart back!':'Every heart is full!',2.3)
         }else{
            rewardSeed(this,at)
         }
      }
   }
   private threats(dt:number,input:Orders){
      const h=this.hero
      for(const e of this.enemies){
         if(e.def.area>=this.limit||range(h.p,e.p)>46||Math.abs(e.p.y-h.p.y)>22)continue
         e.step(this,dt)
         if(e.hit>=0||e.away)continue
         if(e.meet){e.meet(this,input);continue}
         if(e.peace)continue
         const y=e.p.y+e.lift,dist=range(h.p,e.p),rise=h.p.y-y
         const front=(e.p.x-h.p.x)*Math.sin(h.yaw)+(e.p.z-h.p.z)*Math.cos(h.yaw)
         if(dist<1.3&&h.striking&&Math.abs(rise)<.86&&front>=.22*dist){
            e.toss(h.p)
            this.cue('block',e.p)
            continue
         }
         if(dist>.82||rise>1.05||rise< -1.2)continue
         if(h.v.y<=0&&!h.grounded&&h.last.y>y+.26&&rise<=.74&&dist<.8){
            e.bop(this)
            this.kills++;this.combo++
            h.leap('stomp',input.hold?9.31:7.68)
            h.immune=Math.max(h.immune,.26)
            this.cue('stomp',e.p)
            if(this.combo>1)this.cue('combo',h.p)
         }else if(dist<.57&&rise<.56&&rise>-1){
            if(h.guard&&front>=.1*dist){
               e.toss(h.p);this.cue('block',h.p)
               h.push.copy(h.p).sub(e.p).setY(0).normalize().multiplyScalar(3.2)
            }else if(!h.immune&&!this.trail.busy)e.touch(this)
         }
      }
   }
   remember(solo=false){
      const j=this.journal,{court}=this.trail
      if(solo&&!j.flags.has('solo')){j.flags.add('solo');this.dirty=true}
      if(!j.flags.has('tablet'))return
      if(court.king.inTune&&!court.open)court.unlock()
      else this.speak('The petals turn round to listen.',2.6)
   }
   mark(o:Place){
      const {journal:j}=this
      if(j.completed!==o.area)return
      if(o.stop){
         // On the isles one lamp follows the other. Below, the ways part, and
         // the lamp he touched last is the one that keeps his place.
         const saved=this.book.named.get(j.checkpoint)
         if((o.area?j.checkpoint===o.id:(saved?.stop??0)>=o.stop)||this.trail.busy)return
         j.checkpoint=o.id;j.hearts=j.maxHearts
         this.trail.unlock(o)
         this.checkpointTime=this.t
         this.cue('checkpoint',o.at)
         this.speak(o.text,3.18)
         return
      }
      if(!this.trail.ready(o)){this.trail.once(o.id,o.text,4.6);return}
      j.checkpoint=o.id
      j.completed=o.area+1
      j.hearts=j.maxHearts
      this.checkpointTime=this.t
      this.section=Math.min(j.completed,this.limit-1)
      this.cue('checkpoint',o.at)
      this.dirty=true
      if(j.completed>=this.limit)this.speak(['The first lantern of Cherry Sky! The Root Hollows below still sleep. They open soon.','The second lantern! The way up inside the trunk opens soon.','The third lantern, in the crown of the tree! The Canopy opens soon.','The fourth lantern, on top of the world! The King’s Terraces open soon.','The fifth lantern! Up there somebody is dancing all alone. The King’s Court opens soon.'][j.completed-1],6)
      else{this.speak('A light to lead us home.',3.7);this.chapter=3.43}
   }
   // Rocks can close on him like a chimney. If he tries for a second and
   // cannot move at all, put him back on the last ground that held him.
   private unwedge(input:Orders,dt:number){
      const h=this.hero,tries=input.jump||Math.hypot(input.east,input.north)>.3
      if(this.trail.busy||h.p.distanceToSquared(h.last)>1e-7||(this.floor.contact?.penetration(h.p)??0)<.003)this.wedged=0
      else if(tries)this.wedged+=dt
      if(this.wedged<1)return
      this.wedged=0
      h.set(h.safe.clone(),h.yaw)
      this.cue('respawn',h.p)
   }
   private visit(){
      const h=this.hero
      let nearby:Place|undefined,best=Infinity
      for(const o of this.book.places){
         const distance=range(h.p,o.at),dy=h.p.y-o.at.y
         if(o.area>=this.limit||distance>9||Math.abs(dy)>7)continue
         this.trail.pass(o,distance,dy)
         if(distance>5.3||Math.abs(dy)>2.9)continue
         if(o.kind==='lantern'&&distance<2.41&&Math.abs(dy)<1.24&&h.grounded){this.mark(o);this.gifts.refill(o)}
         if(o.kind==='sign'&&distance<3.18&&Math.abs(dy)<1.4&&!this.sights.has(o.id)&&this.sayFor<1){
            this.sights.add(o.id)
            this.speak(o.text,4.7,o.id)
         }
         if(distance<(o.asks?1.25:1.97)&&distance<best&&Math.abs(dy)<1.15&&this.trail.prompt(o)){nearby=o;best=distance}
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
      this.trail.stepOrders(dt,input)
      this.unwedge(input,dt)
      this.footsteps+=h.grounded?h.stride:0
      if(this.footsteps>mix(.522,1.017,clamp(h.pace*.174))&&this.t-this.lastStep>.154){
         this.cue('step',h.p);this.footsteps=0;this.lastStep=this.t
      }
      if(!this.trail.busy){
         if(this.trail.depths.wet(h.p)){this.hurt(h.p,true);return}
         if(h.p.y<h.safe.y-6.4&&h.v.y< -12.1&&!this.trail.climb.inside&&!this.trail.canopy.forgiving&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<h.safe.y-9||h.p.y<15){this.hurt(h.p,true);return}
         // Never send anyone back to a brink, a cloud or a leaf.
         if(h.grounded&&h.touchdown>.26&&!h.immune)this.floor.haven(h.p,h.safe)
      }
      if(!this.trail.scene)this.threats(dt,input)
      this.trail.court.after(dt)
      this.gifts.step(dt);this.tips.step(dt)
      this.pick()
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
   // The isle or crossing underfoot, or the last one that was.
   where='first'
   private locate(){
      const {x,y,z}=this.hero.p,n=-z
      if(inside(x,n,y))this.where='gate'
      else if(Math.abs(x-terrace.x)<terrace.w+1&&Math.abs(n-terrace.n)<terrace.d+1&&Math.abs(y-terrace.y)<2)this.where='terrace'
      else{
         for(const [id,d] of deckOf)if(id!=='deckStair'){const s=d.road.near(x,n);if(s.distance<d.half+.4&&Math.abs(s.y-y)<2.6&&s.station>1&&s.station<d.road.length-1)return this.where=id}
         const s=isleAt(x,n,y)
         if(s&&y<s.y+9)this.where=s.id
      }
      return this.where
   }
   objective():Aim{
      const j=this.journal,p=this.hero.p,n=-p.z
      const aim=(id:string,hint:string)=>({at:this.book.get(id).at,hint}),has=(id:string)=>j.flags.has(id)
      const on=(c:Course,hint:string,ahead=5,back=false)=>{
         const s=c.near(p.x,n).station
         return {at:c.at(clamp(s+(back?-ahead:ahead),0,c.length)),hint}
      }
      const deck=(id:string,hint:string,back=false)=>on(deckOf.get(id)!.road,hint,5,back)
      const {depths,climb,canopy,terraces,court}=this.trail
      if(j.completed>=this.limit)return [{at:this.book.get('curtain').at,hint:'The Root Hollows open soon'},{at:place(0,0,31),hint:'The way up the trunk opens soon'},{at:this.book.get('curtain3').at,hint:'The Canopy opens soon'},{at:this.book.get('light4').at,hint:'The King’s Terraces open soon'},{at:this.book.get('songGate').at,hint:'The King’s Court opens soon'}][this.limit-1]
      const flowerward=()=>depths.where()==='floor'||depths.where()==='beach'?{at:this.book.get('breath').at,hint:'Climb into the great flower'}:depths.objective()
      if(j.completed===5&&court.here)return court.objective()
      // Everything is done, and he is somewhere below.
      if(j.completed===5&&has('home')&&j.inventory.has('star3'))return {at:place(terraceOf.x,terraceOf.n,terraceOf.y),hint:'Explore Cherry Sky'}
      if(j.completed>=4)return depths.here?flowerward():terraces.objective()
      if(j.completed===3){
         // Back in the tree, everything that blows blows upwards.
         if(roofed(p.x,n,p.y))return {at:place(aloft.x,aloft.n,aloft.y),hint:'Let the petals carry you up'}
         return depths.here?flowerward():canopy.objective()
      }
      if(j.completed===2){
         if(climb.here)return climb.objective()
         if(depths.here)return flowerward()
         if(has('rootDoor')&&(p.y>40&&p.y<50&&Math.hypot(p.x,p.z)<32))return climb.objective()
      }
      if(depths.here&&j.completed===1)return depths.objective()
      const at=this.locate(),bells=has('pondBell')&&has('highBell')
      if(at==='gate')return j.completed?{at:place(vestibule.x,vestibule.to+2,vestibule.y),hint:'Into the Root Hollows'}:aim('light1','Light the lantern')
      if(at==='terrace'&&bells)return {at:place(mouth.x,mouth.n+2,mouth.y),hint:'Through the Orchard Gate'}
      if(at==='first')return aim('breeze','Step into the petal stream')
      if(at==='lamp')return p.x< -51?on(paths.lamp,'Cross the rope bridge'):deck('lampBridge','Cross the rope bridge')
      if(at==='lampBridge')return deck('lampBridge','Cross the rope bridge')
      const gate='Look at the Orchard Gate'
      if(!has('sling')){
         if(!has('sawGate')){
            if(at==='root')return range(p,paths.ascent.at(99))<3?deck('rootBridge',gate):on(paths.ascent,gate)
            if(at==='rootBridge')return deck('rootBridge',gate)
         }
         if(at==='terrace'||at==='rootBridge')return deck('rootBridge','Find something that reaches the bells',true)
         if(at==='root'||at==='meadowSteps')return deck('meadowSteps','Down the steps to the meadow')
         if(at==='meadow'&&p.x<11)return on(paths.meadow,'East across the meadow')
         if(at==='meadow'||at==='plankBridge')return deck('plankBridge','Cross the plank bridge')
         if(at==='slab')return p.x<33?on(paths.slab,'Hop up the floating stones'):{at:this.book.slabs.find(s=>s.id==='floe0')!.home,hint:'Hop up the floating stones'}
         return aim('sling','Open the chest by the windmill')
      }
      if(!has('cloudBell'))return aim('cloudBell','Shoot the silver bell')
      if(at==='mill'||at==='cloudWay')return deck('cloudWay','Cross the clouds to the pond')
      if(!has('pondBell'))return aim('pondBell','Shoot the bell over the pond')
      if(!has('highBell'))return at==='perch'?aim('highBell','Shoot the bell under the rock'):aim('mushroom','Bounce up to the ledge')
      if(at==='perch')return {at:this.book.get('pondLight').at,hint:'Hop back down to the pond'}
      if(at==='pond'){const l=leafRoad.at(0);return {at:range(p,l)<4?leafRoad.at(4):l,hint:'Ride the leaf to the gate'}}
      if(['root','rootBridge'].includes(at))return deck('rootBridge','To the Orchard Gate')
      return {at:leafRoad.at(this.trail.leafAt+3),hint:'To the Orchard Gate'}
   }
   get home(){return landing}
}
