import {tick} from '../../shell/motion'
import {rewardSeed} from '../../berry/game/rewards'
import {V,clamp,mix} from '../../src/math'
import type {Cue} from '../../berry/game/run'
import type {Fall} from '../../berry/game/company'
import {Player,type Orders} from '../../berry/game/player'
import type {Sfx} from '../../../src/audio/audio'
import {eastWay,hall,indoors,lava,relief,rimRoad,shoulder,slopes,westWay} from '../stage/mountain'
import {gardenLane,foundryLane,market,orchardBridge,orchardSwing,walkable} from '../stage/gardens'
import {Floor} from './floor'
import {Journal,available,released} from './journal'
import {place,start,type Directory,type Place} from './places'
import {Blaze} from './runner'
import {Trail,seals} from './trail'
import {Gifts,squall} from '../../berry/game/gifts'
import {Stall} from '../../berry/game/stall'
import {Tips} from '../../berry/game/nudge'
import {tips} from './tips'
import {Sling,type Mark} from '../../berry/game/sling'
import {Glide,roadsOf,wayOf} from '../../berry/game/glide'
import {areas} from './route'
import {Trio} from './trio'

export {available,seals}
export {tick}
// Where the rope hangs while the road above a lantern is closed. `past` is
// how far beyond it a point lies, so there is always a way back out.
export const ropes=[
   {x:3,n:50.1,y:10,yaw:0,wide:2.3,past:(_x:number,n:number)=>n-49.9},
   {x:39.8,n:76.9,y:22.1,yaw:-.2,wide:4.6,past:(_x:number,n:number)=>n-76.7},
   {x:21.6,n:131.4,y:20.4,yaw:.79,wide:2.2,past:(x:number,n:number)=>Math.min(n-119,23.2-x-(131-n)*.6)},
   {x:-28.6,n:129.2,y:21.4,yaw:.4,wide:2.4,past:(x:number,n:number)=>Math.min(-14-x,129.6-n,n-60)}
]
export interface Aim {at:V;hint:string}
export const range=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)

// Every road of the mountain, for the wind that takes him back to one.
const home=roadsOf([...areas.flatMap(a=>[a.route,...a.branches]),...[shoulder,slopes,rimRoad,westWay,eastWay].map(wayOf)])
export class Run{
   readonly hero:Player
   readonly enemies:Blaze[]
   readonly trail:Trail
   readonly gifts:Gifts
   readonly stall=new Stall(this)
   trading=false
   // Slingshot and parasol, for whoever has been to the Cherry Sky already.
   private aloft=()=>!!(this.trail.ride||this.trail.prize||this.jan.story)
   readonly glide=new Glide(this,{has:()=>this.journal.carries('parasol'),sings:()=>this.journal.flags.has('container'),busy:this.aloft,home,
      says:(id,text)=>this.trail.once(id,text,4)})
   readonly sling=new Sling<Mark&{bell?:Place}>(this,{armed:()=>this.journal.carries('sling'),busy:this.aloft,
      marks:()=>[...this.enemies.filter(e=>e.hit<0).map(e=>({id:e.def.id,at:new V(e.p.x,e.p.y+e.heart,e.p.z),foe:e})),
         // A bell only from right in front of it. Its island comes first.
         ...this.book.places.filter(o=>o.kind==='bell'&&o.id!=='lowDrum'&&!this.trail.unlocked(o)&&this.trail.ready(o)&&Math.abs(o.at.y-this.hero.p.y)<1.6)
            .map(o=>({id:o.id,at:new V(o.at.x,o.at.y+1.75,o.at.z),bell:o,far:6}))],
      strike:({foe,bell},at)=>{
         if(foe&&foe.hit<0){(foe as Blaze).bonk(this.hero.p,this.floor);this.kills++;this.cue('pebbleHit',at)}
         if(bell&&!this.trail.unlocked(bell))this.trail.ring(bell)
      }})
   readonly tips=new Tips(this,tips,()=>!!(this.trail.ride||this.trail.prize||this.spill||this.down||this.trading||this.teaching||this.jan.story))
   readonly jan:Trio
   readonly sounds:Cue[]=[]
   t=0
   dirty=false
   coins=0
   get seeds(){return this.journal.seeds}
   combo=0
   falls=0
   jumps=0
   kills=0
   section=0
   private wedged=0
   message=''
   sayFor=0
   hintId=''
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
   private sights=new Set<string>()
   constructor(readonly floor:Floor,readonly journal=new Journal(),readonly limit=released){
      const {book}=floor
      this.hero=new Player(floor,kind=>{
         if(kind==='jump'||kind==='doubleJump')this.jumps++
         if(kind==='land'){this.combo=0;this.lastStep=this.t}
         this.cue(kind,this.hero.p)
      })
      this.enemies=book.foes.map((f,i)=>new Blaze(f,i))
      for(const item of book.items){
         if(!journal.inventory.has(item.id))continue
         if(item.kind==='gem')this.coins++
      }
      this.trail=new Trail(this)
      this.jan=new Trio(this)
      this.gifts=new Gifts(this,{
         open:area=>area<this.limit&&area<=journal.completed,
         lit:(o:Place)=>o.area<this.limit&&(journal.completed>o.area||!!o.stop&&this.trail.unlocked(o)),
         blow:(e:Blaze,from)=>this.blown(e,from),
         busy:()=>this.jan.battling||!!this.jan.story||!!this.trail.ride,
         held:()=>this.jan.battling||!!this.jan.story||!!this.trail.ride||!!this.trail.prize||this.down>0||!!this.spill
      })
      floor.ring=()=>this.jan.inside?{x:0,n:100,r:8.6}:undefined
      const rope=ropes[limit-1]
      floor.closed=(x,n)=>Math.max(rope?rope.past(x,n):-1,this.jan.past(x,n))
      this.resume()
   }
   get book():Directory{return this.floor.book}
   cue(kind:Sfx,at:V,tone?:number,phrase?:number){this.sounds.push({kind,at:at.clone(),tone,phrase})}
   speak(text:string,time=4.6,id=''){this.message=text;this.sayFor=time;this.hintId=id}
   resume(){
      const {hero,journal,book}=this
      this.trail.reset()
      this.sling.reset()
      this.glide.reset()
      this.jan.reset()
      this.gifts.reset()
      this.showEnd=false
      this.spill=undefined
      this.near=undefined
      this.wound=-9
      this.reach=this.down=this.combo=0
      for(const e of this.enemies)e.calm()
      const o=book.named.get(journal.checkpoint)
      if(o){
         // Beside the lantern and facing on, clear of the post itself.
         const spawns:Record<string,[number,number,number]>={
            isletLight:[-.23,1.13,-1.24],footLight:[.39,1.17,.61],
            light1:[-1.7,.6,0],organLight:[.37,1.47,.86],light2:[-.9,1.3,.2],light3:[-1.2,.9,-.7],light4:[.3,-1.4,-2.6],light5:[1.6,.9,1.25],drum:[-2.4,-1.2,-1.2]}
         const [dx,dn,heading]=spawns[o.id]??[-.8,-.8,0]
         const at=place(o.at.x+dx,-o.at.z+dn,o.at.y)
         at.y=this.floor.surface(at.x,at.z,o.at.y+.5)
         hero.set(at,Math.PI-heading)
         this.section=Math.min(o.stop?o.area:o.area+1,this.limit-1)
      }else{
         hero.set(start(),Math.PI-1.29)
         this.section=0
      }
      hero.immune=1.6
   }
   reset(){
      this.resume()
      this.cue('respawn',this.hero.p)
      const at=this.journal.checkpoint
      this.speak(at==='home'?'Back at the garden bridge.':at==='drum'?'Back beside the drum.':'The lantern kept your place.',2.2)
   }
   hurt(source:V,fall=false,burn=false){
      const h=this.hero
      if((!fall&&h.immune>0)||this.down>0||this.spill)return
      if(fall?this.t-this.wound>1.05&&!this.gifts.float():!this.gifts.ward())this.journal.hearts--
      this.wound=fall?-9:this.t
      this.dirty=true
      this.combo=0
      if(fall){
         const at=h.p.clone()
         if(burn)at.y=lava(at.x,-at.z)
         this.spill={at,back:h.safe.clone(),age:0,water:burn,speed:clamp(-h.v.y/12,.57,1.26)}
         this.trail.reset()
         this.reach=this.sayFor=this.chapter=0
         this.near=undefined
         this.cue(burn?'fizzle':'hurt',at)
         h.v.setScalar(0);h.push.setScalar(0)
         h.guard=false;h.pace=h.spin=0
      }else{
         this.cue('hurt',h.p)
         h.push.copy(h.p).sub(source).setY(0).normalize().multiplyScalar(6.7)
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
      if(spill.age<(spill.water?.76:.51))return
      this.spill=undefined
      this.falls++
      this.hero.set(spill.back,this.hero.yaw)
      this.hero.immune=1.874
      this.cue('respawn',this.hero.p)
   }
   private pick(){
      const h=this.hero.p
      for(const {kind,id,at,area} of this.book.items){
         if(area>this.journal.completed||Math.abs(at.z-h.z)>1.31||Math.abs(at.x-h.x)>1.31||this.journal.inventory.has(id))continue
         if(range(h,at)>(kind==='gem'?.739:.809)||h.y>at.y+.28||h.y+1.57<at.y)continue
         this.journal.inventory.add(id)
         this.dirty=true
         if(kind==='gem'){
            this.coins++
            // Nine gems ring the Ember Call, an octave under the tablet.
            this.cue('coin',at,[69,69,69,72,71,69,69,69,76][(this.coins-1)%9])
         }else if(kind==='heart'){
            const refill=this.journal.hearts<this.journal.maxHearts
            this.journal.hearts=Math.min(this.journal.hearts+1,this.journal.maxHearts)
            this.cue('heart',at)
            this.speak(refill?'One heart back!':this.gifts.post()?'Into the Love Letter with it, for later.':'Every heart is full!',2.3)
         }else{
            rewardSeed(this,at)
         }
      }
   }
   // The storm out of the shield, on an island where everybody burns.
   private blown(e:Blaze,from:V){
      if(e.hit>=0||e.p.distanceTo(from)>=squall||Math.abs(e.p.y-from.y)>=1.9)return false
      const eye=from.clone(),ray=e.p.clone().sub(from).setY(0),dist=ray.length()
      eye.y+=.511
      if(dist>.12&&this.floor.rock?.hit(eye,ray.normalize(),dist-.08))return false
      e.bonk(from,this.floor)
      this.kills++
      return true
   }
   private threats(dt:number,input:Orders){
      const h=this.hero
      for(const e of this.enemies){
         if(range(h.p,e.p)>46)continue
         e.step(this,dt)
         if(e.hit>=0)continue
         const dist=range(h.p,e.p),rise=h.p.y-e.p.y
         const front=(e.p.x-h.p.x)*Math.sin(h.yaw)+(e.p.z-h.p.z)*Math.cos(h.yaw)
         if(dist<1.256&&h.striking&&Math.abs(rise)<.746&&front>=.26*dist){
            const from=h.p.clone();from.y+=.511
            const ray=e.p.clone().sub(h.p).setY(0).normalize()
            if(dist>.12&&this.floor.rock?.hit(from,ray,dist-.08))continue
            e.bonk(h.p,this.floor)
            this.kills++
            this.cue('block',from.addScaledVector(ray,Math.min(dist,.697)))
            this.cue('stomp',e.p)
            continue
         }
         if(dist>.863||rise>1.024||rise< -1.11)continue
         if(h.v.y<=0&&!h.grounded&&h.last.y>e.p.y+.283&&rise<=.654&&dist<.773){
            e.hit=0
            this.kills++;this.combo++
            h.leap('stomp',input.hold?9.31:7.68)
            h.immune=Math.max(h.immune,.26)
            this.cue('stomp',e.p)
            if(this.combo>1)this.cue('combo',h.p)
         }else if(dist<.52&&rise<.491&&rise>-.785){
            if(!(h.guard&&front>=.11*dist)){if(!e.open)this.hurt(e.p)}
            else if(!h.immune&&h.bashAge>.266){
               h.push.copy(h.p).sub(e.p).setY(0).normalize().multiplyScalar(e.mode==='go'?5.2:3.9)
               h.immune=.439
               e.stagger()
               this.cue('block',h.p)
            }
         }
      }
   }
   // The melodica has just finished a complete performance of the song.
   remember(solo=false){
      const j=this.journal
      if(!j.flags.has('tablet'))return
      if(solo&&!j.flags.has('solo')){j.flags.add('solo');this.dirty=true}
      if(this.jan.inTune&&!this.jan.song){
         const gate=this.book.get('songGate')
         this.trail.unlock(gate)
         this.cue('gate',gate.at);this.cue('silverNote',gate.at,undefined,2)
         this.trail.guide=gate.at
         this.speak('Knock, knock! The gate knew the beat.',4)
      }else if(!j.flags.has('ember')){
         j.flags.add('ember');this.dirty=true
         this.trail.guide=rimRoad.at(16)
         this.speak('The Ember Call! Something in the crater is listening.',4.2)
      }
   }
   mark(o:Place){
      const {journal:j}=this
      if(j.completed!==o.area)return
      if(o.stop){
         const saved=this.book.named.get(j.checkpoint)
         if((saved?.stop??0)>=o.stop||this.trail.ride)return
         j.checkpoint=o.id;j.hearts=j.maxHearts
         this.trail.unlock(o)
         this.checkpointTime=this.t
         this.cue('checkpoint',o.at)
         this.speak(o.text,3.18)
         return
      }
      if(o.id==='light5'&&!j.flags.has('ember')){
         this.trail.once('lostSong','The Echo Tablet by the fourth lantern has a song for us. We need it here.')
         return
      }
      j.checkpoint=o.id
      j.completed=o.area+1
      j.hearts=j.maxHearts
      this.checkpointTime=this.t
      this.section=Math.min(j.completed,this.limit-1)
      this.cue('checkpoint',o.at)
      this.speak('A light to lead us home.',3.7)
      this.dirty=true
      if(j.completed===available)this.speak('All five lanterns! Now for the crater.',4)
      else this.chapter=3.43
   }
   // Rocks can close on him like a chimney. If he tries for a second and
   // cannot move at all, put him back on the last ground that held him.
   private unwedge(input:Orders,dt:number){
      const h=this.hero,tries=input.jump||Math.hypot(input.east,input.north)>.3
      if(this.trail.ride||h.p.distanceToSquared(h.last)>1e-7||(this.floor.contact?.penetration(h.p)??0)<.003)this.wedged=0
      else if(tries)this.wedged+=dt
      if(this.wedged<1)return
      this.wedged=0
      h.set(h.safe.clone(),h.yaw)
      this.cue('respawn',h.p)
   }
   private visit(){
      const h=this.hero,rope=ropes[this.limit-1]
      if(rope&&this.journal.completed>=this.limit&&!this.sayFor&&Math.hypot(h.p.x-rope.x,h.p.z+rope.n)<2.4)
         this.trail.once('rope','The road above is still cooling. More of the mountain opens soon!',5)
      let nearby:Place|undefined,best=Infinity
      for(const o of this.book.places){
         const distance=range(h.p,o.at),dy=h.p.y-o.at.y
         if(distance>5.3||Math.abs(dy)>2.9)continue
         // Nothing of the road above speaks up before it opens.
         if(o.area>=this.limit)continue
         this.trail.pass(o,distance,dy)
         if(o.kind==='lantern'&&distance<2.41&&Math.abs(dy)<1.24&&h.grounded){this.mark(o);this.gifts.refill(o)}
         if(o.kind==='sign'&&distance<3.18&&Math.abs(dy)<1.4&&!this.sights.has(o.id)&&this.sayFor<1){
            this.sights.add(o.id)
            this.speak(o.text,4.7,o.id)
         }
         const reach=o.kind==='tablet'?2.24:o.id==='songGate'?3.135:o.asks?1.25:1.97
         if(distance<reach&&distance<best&&Math.abs(dy)<1.15&&this.trail.prompt(o)){nearby=o;best=distance}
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
      if(!this.trail.ride){
         const heat=lava(h.p.x,-h.p.z)
         // Under a raft there is still lava. Only rock keeps it out.
         if(h.p.y<heat+.09&&h.p.y>heat-3){this.hurt(h.p,true,true);return}
         if(h.p.y<h.safe.y-6.4&&h.v.y< -12.1&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<h.safe.y-9||h.p.y<-3){this.hurt(h.p,true);return}
         // Never send anyone back to a slab that moves or has crumbled.
         if(h.grounded&&h.touchdown>.26&&!h.immune){
            const slab=this.floor.under(h.p.x,h.p.z,h.p.y,.09)
            const raised=slab?.note&&this.t-(this.trail.opened.get(slab.id)??Infinity)>1.08
            const y=slab?slab.kind==='column'||raised?slab.y:-99:walkable(h.p.x,-h.p.z,relief(h.p.x,-h.p.z))
            if(Math.abs(h.p.y-y)<.12&&(slab||h.p.z>39||Math.min(relief(h.p.x+.3,-h.p.z),relief(h.p.x-.3,-h.p.z),relief(h.p.x,-h.p.z+.3),relief(h.p.x,-h.p.z-.3))>h.p.y-.35))h.safe.copy(h.p)
         }
      }
      this.threats(dt,input)
      if(!this.down)this.jan.step(dt)
      this.pick()
      this.gifts.step(dt);this.tips.step(dt)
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
   // Which part of the mountain Vooo is standing in, whatever has been lit.
   get where():'slopes'|'halls'|'shoulder'|'mine'|'rim'{
      const {x,y,z}=this.hero.p,n=-z
      if(indoors(x,n,y)||Math.hypot(x-hall.x,n-hall.n)<14&&y<31){
         if(n>120)return 'mine'
         if(n>45)return 'halls'
      }
      if(n<46||n<50&&y<21)return 'slopes'
      return x>14&&y<29.5?'shoulder':'rim'
   }
   objective():Aim{
      const j=this.journal,p=this.hero.p,n=-p.z
      if(j.completed>=this.limit&&this.limit<available)return {at:this.book.get('light'+this.limit).at,hint:'The road above opens soon'}
      const aim=(id:string,hint:string)=>({at:this.book.get(id).at,hint})
      const has=(id:string)=>j.flags.has(id)
      const on=(c:typeof slopes,hint:string,ahead=5)=>{
         const s=c.near(p.x,n).station
         return {at:c.at(Math.min(c.length,s+ahead)),hint}
      }
      if(this.jan.inside)return this.jan.objective()
      const where=this.where
      if(where==='slopes'){
         if(n< -7){
            if(this.trail.ride?.vent.ferry)return {at:this.trail.ride.vent.target!,hint:'Over the lava sea'}
            if(n< -96&&p.x< -36.6)return on(gardenLane,'Follow the bright fruit to the bridge',4)
            if(n< -77)return on(orchardBridge.road,'Cross the high bridge',4.6)
            if(n< -58.7&&p.x> -30){
               if(!has('sunBell'))return n< -73?on(market,'Find the Sun Bell'):aim('sunBell','Ring the Sun Bell')
               return aim('updraft','Ride the warm wind')
            }
            if(p.x< -24){
               if(!has('sunBell'))return aim('backWind','Return to the Sun Bell')
               if(!has('duskBell')){
                  if(p.x> -51.8)return on(orchardSwing.road,'Cross the little bridge to the west')
                  if(p.x> -57)return {at:place(-58.86,-48.21,16.75),hint:'Jump to the lone chimney'}
                  return aim('duskBell','Ring the Bell of Dusk')
               }
               if(p.x< -60)return aim('tailwind','Take the shortcut to the drum')
               if(!has('lowDrum'))return aim('lowDrum','Two bells! Now beat the drum')
               return aim('basket','Take the sky ferry')
            }
            return on(foundryLane,'Follow the path down to the slopes',3.9)
         }
         if(n<33&&p.y<9.8)return on(slopes,n<21?'Jump the lava runs':'Follow the ash road')
         if(!has('west')&&(p.x<1.5||has('east'))){
            if(!indoors(p.x,n,p.y))return on(westWay,'Look inside the cinder hill',4)
            return {at:this.trail.stones[0].p,hint:'Push the stone onto the plate'}
         }
         if(!has('east')){
            if(p.y>12)return aim('east','Climb the columns to the seal')
            return p.x<12?on(eastWay,'Follow the path to the cliff',4):aim('steam1','Step into the steam')
         }
         return aim(j.completed?'light1':'smelter',j.completed?'Into the mountain':'The Smelter Gate is open')
      }
      if(where==='halls'){
         if(j.completed<1)return aim('light1','Light the lantern')
         if(p.y>20.4&&range(p,this.book.get('flue').at)<4.6)return has('bellows')?aim('flue','Ride the great flue'):aim('bellows','Step on the bellows plate')
         const a=this.trail.turn()
         if(p.x>17&&n>61||p.x>11&&p.y>13.6&&p.y<18.6&&a>=254&&!has('key3')){
            const next=this.trail.nextKey()
            if(next){
               if(p.x<17.8)return {at:place(19,64.6,15),hint:'Find the brass keys through the arch'}
               if(n<67.12&&p.x<21)return {at:place(22.23,66.57,15),hint:'Jump on the glowing key'}
               return {at:next.home,hint:'Jump on the bright key  ·  '+next.note!.rank+' of 3'}
            }
            if(p.y>17.79)return {at:this.book.slabs.find(s=>s.id==='bellStep')!.home,hint:'Jump down to the short column'}
            if(p.x>23.8)return {at:place(22,66.66,15),hint:'Jump back to the passage'}
            return p.x>18.6?{at:place(16.4,64.39,15),hint:'Return through the brass arch'}:aim('steam3','Ride the steam up')
         }
         if(p.y>18.6)return a<312?{at:place(...this.round(Math.min(318,a+24)),20),hint:'Follow the ledge to the bridge'}:aim('flue','Jump over to the forge')
         if(p.y>13.6)return a>260?aim('steam3','Ride the steam up'):{at:place(...this.round(Math.min(270,a+24)),15),hint:'Keep climbing round the pool'}
         if(!has('valve1'))return a<150?{at:place(...this.round(a+24),10),hint:'Round the pool to the vent'}:aim('valve1','Find the valve past the vent')
         return aim('steam2','Ride the steam up')
      }
      if(where==='shoulder'){
         if(j.completed<2)return aim('light2','Light the lantern')
         if(p.y>24.6&&!j.inventory.has('star2'))return {at:this.book.items.find(o=>o.id==='star2')!.at,hint:'Take the Star Seed'}
         if(n>120&&j.completed<3)return aim('light3','Light the lantern')
         if(n>122)return {at:place(16,137),hint:'Into the Obsidian Mine'}
         return on(shoulder,n<100?'Cross the lava lake':'Follow the ledge down',5.4)
      }
      if(where==='mine'){
         if(has('crucible'))return p.x> -20?aim('crucible','Go through the Crucible Gate'):aim('light4','Reach the lantern')
         // Finish the tunnel you are in, or point at the nearest one left.
         const left=seals.slice(2).filter(id=>!has(id)).map(id=>this.book.get(id))
         const next=left.sort((a,b)=>range(a.at,p)+3*Math.abs(a.at.y-p.y)-range(b.at,p)-3*Math.abs(b.at.y-p.y))[0]
         if(!next)return aim('crucible','Go through the Crucible Gate')
         if(next.id==='seal1'&&p.y<22)return aim('steam4','Ride the vent to the gallery')
         return {at:next.at,hint:'Find the '+(left.length===3?'first':left.length===2?'second':'last')+' seal'}
      }
      if(j.completed<4)return aim('light4','Reach the lantern')
      if(!has('ember'))return aim('tablet','Learn the Ember Call')
      const s=rimRoad.near(p.x,n)
      if(j.completed<5)return s.station<rimRoad.length-7?on(rimRoad,n>113&&n<121?'Swing across the gully':'Follow the rim road'):aim('light5','Light the last lantern')
      return this.jan.objective()
   }
   private round(a:number):[number,number]{
      const t=a*Math.PI/180
      return [hall.x-Math.sin(t)*11.7,hall.n-Math.cos(t)*11.7]
   }
}
