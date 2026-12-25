import {tick} from '../../shell/motion'
import {type V,clamp} from '../../src/math'
import {Quest,range,type Aim,type Spawns} from '../../src/gameplay/quest'
import type {Orders as Base} from '../../src/gameplay/player'
import type {Course} from '../../src/environment/course'
import {deckOf,inside,isleAt,landing,mouth,paths,terrace,vestibule} from '../stage/isles'
import {level} from '../stage/hollows'
import {aloft,roofed} from '../stage/heartwood'
import {entry} from '../stage/court'
import {encore} from './encore'
import {Bomb} from './bombs'
import type {Foe} from './foes'
import {Beetle} from './beetles'
import {Moth} from './moths'
import {Silk} from './silks'
import {Flurry} from './flurries'
import type {Floor} from './floor'
import {Journal,available,released} from './journal'
import {Gifts} from './gifts'
import {Tips} from '../../src/gameplay/nudge'
import {tips} from './tips'
import {Stall} from '../../src/gameplay/stall'
import {leafRoad,place,start,type Place} from './places'
import {Trail} from './trail'

export {available}
export {tick}
export type Orders=Base
export {range,type Aim}

// What is said where the road ends for now, by the lantern lit last.
const soon=['The first lantern of Cherry Sky! The Root Hollows below still sleep. They open soon.','The second lantern! The way up inside the trunk opens soon.','The third lantern, in the crown of the tree! The Canopy opens soon.','The fourth lantern, on top of the world! The King’s Terraces open soon.','The fifth lantern! Up there somebody is dancing all alone. The King’s Court opens soon.']
const riding={wide:1.5,reach:1.25,up:.9,down:.5}
export class Run extends Quest<Place,Floor>{
   readonly bombs:Bomb[]
   readonly moths:Moth[]
   readonly beetles:Beetle[]
   readonly silks:Silk[]
   readonly flurries:Flurry[]
   readonly enemies:Foe[]
   readonly trail:Trail
   readonly gifts:Gifts
   readonly tips:Tips
   readonly stall:Stall
   get sling(){return this.trail.sling}
   get glide(){return this.trail.canopy}
   // Whoever waits at the end. The page knows him by the name of the first.
   get jan(){return this.trail.court.king}
   constructor(floor:Floor,journal=new Journal(),limit=released){
      super(floor,journal,limit)
      const {book}=floor
      floor.done=id=>id==='fern'?this.trail.depths.bridge:journal.flags.has(id)
      this.bombs=book.foes.filter(f=>!f.flies&&!f.horn&&!f.hangs&&!f.fans).map((f,i)=>new Bomb(f,i))
      this.moths=book.foes.filter(f=>f.flies).map((f,i)=>new Moth(f,i))
      this.beetles=book.foes.filter(f=>f.horn).map((f,i)=>new Beetle(f,i))
      this.silks=book.foes.filter(f=>f.hangs).map((f,i)=>new Silk(f,i))
      this.flurries=book.foes.filter(f=>f.fans).map((f,i)=>new Flurry(f,i))
      this.enemies=[...this.bombs,...this.moths,...this.beetles,...this.silks,...this.flurries]
      this.stall=new Stall(this);this.gifts=new Gifts(this);this.tips=new Tips(this,tips,()=>!!(this.trail.busy||this.trail.prize||this.spill||this.down||this.trading||this.jan.story))
      this.trail=new Trail(this)
      if(limit>1)floor.back=(x,n,top)=>top>100?Math.max(this.trail.terraces.back(x,n,top),this.trail.court.back(x,n,top)):this.trail.depths.worm.back(x,n,top)
      this.resume()
   }
   protected override readonly spawns:Spawns={lampLight:[1.4,-1.7,1.6],millLight:[1.3,1.1,.9],pondLight:[-1.2,1.5,-.7],light1:[1.4,-.6,0],farLight:[-1.9,-.5,2.5],beachLight:[.9,1.3,-1],light2:[-1.2,-1.1,.12],trunkLight:[-1.5,.5,0],westLight:[-1.3,.4,2.7],light3:[1.3,.9,3.14],perchLight:[1.3,1.1,.9],eastLight:[-1.5,.9,-1.9],light4:[-1.3,-1.1,.6],stepsLight:[1.6,1.1,.47],bellLight:[-1.3,-1.4,-.3],light5:[-1.6,.9,-.5],court:[0,0,Math.atan2(-Math.cos(entry),-Math.sin(entry))]}
   protected override readonly welcome={home:'Back at the lookout.',court:'Back on the dancing floor.'}
   // Every gem is the next note of the Blossom Waltz.
   protected override readonly tune=[74,71,67,74,71,69,72,69,65,67]
   protected override dawn(){return {at:start(),yaw:Math.PI+.42}}
   protected override settle(){
      this.trail.reset()
      for(const e of this.enemies)e.calm()
   }
   // A small cloud is always on its way to whoever falls. Under the roof there
   // is only the pool.
   protected override landing(at:V){
      const water=this.trail.depths.wet(at)
      at.y=water?level:at.y-.2
      return {water,cloud:!water,sound:'splash' as const}
   }
   protected override letGo(){this.trail.reset(true)}
   protected override get grip(){return this.trail.ride||this.trail.depths.surf||this.trail.terraces.ride?riding:undefined}
   protected override after(dt:number){this.trail.court.after(dt)}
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
         if(!(o.area?j.checkpoint===o.id:(saved?.stop??0)>=o.stop)&&!this.trail.busy)this.camp(o)
         return
      }
      if(!this.trail.ready(o)){this.trail.once(o.id,o.text,4.6);return}
      const last=soon[o.area]
      this.kindle(o,last&&o.area+1>=this.limit?[last,6]:undefined)
   }
   protected override perils(){
      if(this.trail.busy)return false
      const h=this.hero
      if(this.trail.depths.wet(h.p)||h.p.y<h.safe.y-6.4&&h.v.y< -12.1&&!this.trail.climb.inside&&!this.trail.canopy.forgiving&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<h.safe.y-9||h.p.y<15){this.hurt(h.p,true);return true}
      // Never send anyone back to a brink, a cloud or a leaf.
      if(h.grounded&&h.touchdown>.26&&!h.immune)this.floor.haven(h.p,h.safe)
      return false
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
      if(j.completed===5&&has('home'))return encore(this)
      if(j.completed===5&&court.here)return court.objective()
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
