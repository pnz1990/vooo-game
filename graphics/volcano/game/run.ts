import {meetRoller,runner} from '../../src/gameplay/enemies'
import {tick} from '../../shell/motion'
import {V} from '../../src/math'
import {Quest,range,type Aim} from '../../src/gameplay/quest'
import type {Fall} from '../../src/gameplay/company'
import type {Orders} from '../../src/gameplay/player'
import {eastWay,hall,indoors,lava,relief,rimRoad,shoulder,slopes,westWay} from '../stage/mountain'
import {gardenLane,foundryLane,market,orchardBridge,orchardSwing,walkable} from '../stage/gardens'
import {Floor} from './floor'
import {Journal,available,released} from './journal'
import {place,start,type Place} from './places'
import {Blaze} from './runner'
import {Trail,seals} from './trail'
import {Gifts} from '../../src/gameplay/gifts'
import {Stall} from '../../src/gameplay/stall'
import {Tips} from '../../src/gameplay/nudge'
import {tips} from './tips'
import {Sling,type Mark} from '../../src/gameplay/sling'
import {Glide,roadsOf,wayOf} from '../../src/gameplay/glide'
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
export {range,type Aim}

// Every road of the mountain, for the wind that takes him back to one.
const home=roadsOf([...areas.flatMap(a=>[a.route,...a.branches]),...[shoulder,slopes,rimRoad,westWay,eastWay].map(wayOf)])
export class Run extends Quest<Place,Floor>{
   readonly enemies:Blaze[]
   readonly trail:Trail
   readonly gifts:Gifts
   readonly stall=new Stall(this)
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
   constructor(floor:Floor,journal=new Journal(),limit=released){
      super(floor,journal,limit)
      const {book}=floor
      this.enemies=book.foes.map((f,i)=>new Blaze(f,i))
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
   // Beside the lantern and facing on, clear of the post itself.
   protected override readonly spawns={
      isletLight:[-.23,1.13,-1.24],footLight:[.39,1.17,.61],
      light1:[-1.7,.6,0],organLight:[.37,1.47,.86],light2:[-.9,1.3,.2],light3:[-1.2,.9,-.7],light4:[.3,-1.4,-2.6],light5:[1.6,.9,1.25],drum:[-2.4,-1.2,-1.2]
   } as const
   protected override readonly stepIn=.5
   protected override readonly welcome={home:'Back at the garden bridge.',drum:'Back beside the drum.'}
   // Nine gems ring the Ember Call, an octave under the tablet.
   protected override readonly tune=[69,69,69,72,71,69,69,69,76]
   protected override readonly shove=6.7
   protected override readonly notice=[5.3,2.9] as const
   protected override dawn(){return {at:start(),yaw:Math.PI-1.29}}
   protected override settle(){
      this.trail.reset()
      this.sling.reset()
      this.glide.reset()
      this.jan.reset()
      this.gifts.reset()
      for(const e of this.enemies)e.calm()
   }
   protected override open(area:number){return area<=this.journal.completed}
   // Nothing of the road above speaks up before it opens.
   protected override passes(o:Place){return o.area>=this.limit}
   protected override rest({water}:Fall){return water?.76:.51}
   // Under a raft there is still lava. Only rock keeps it out.
   private get burning(){
      const {x,y,z}=this.hero.p,heat=lava(x,-z)
      return y<heat+.09&&y>heat-3
   }
   protected override landing(at:V){
      const water=this.burning
      if(water)at.y=lava(at.x,-at.z)
      return {water,sound:water?'fizzle' as const:'hurt' as const}
   }
   protected override letGo(){this.trail.reset()}
   protected override get carried(){return !!this.trail.ride}
   protected override threats(dt:number,input:Orders){
      const h=this.hero
      for(const e of this.enemies){
         if(range(h.p,e.p)>46)continue
         e.step(this,dt)
         meetRoller(this,e,input.hold,runner)
      }
   }
   protected override after(dt:number){if(!this.down)this.jan.step(dt)}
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
         if((saved?.stop??0)<o.stop&&!this.trail.ride)this.camp(o)
         return
      }
      if(o.id==='light5'&&!j.flags.has('ember')){
         this.trail.once('lostSong','The Echo Tablet by the fourth lantern has a song for us. We need it here.')
         return
      }
      this.kindle(o,o.area+1===available?['All five lanterns! Now for the crater.',4]:undefined)
   }
   protected override visit(){
      const h=this.hero,rope=ropes[this.limit-1]
      if(rope&&this.journal.completed>=this.limit&&!this.sayFor&&Math.hypot(h.p.x-rope.x,h.p.z+rope.n)<2.4)
         this.trail.once('rope','The road above is still cooling. More of the mountain opens soon!',5)
      super.visit()
   }
   protected override armLength(o:Place){return o.kind==='tablet'?2.24:o.id==='songGate'?3.135:super.armLength(o)}
   protected override perils(){
      if(this.trail.ride)return false
      const h=this.hero
      if(this.burning||h.p.y<h.safe.y-6.4&&h.v.y< -12.1&&this.floor.surface(h.p.x,h.p.z,h.p.y+.2)<h.safe.y-9||h.p.y<-3){this.hurt(h.p,true);return true}
      // Never send anyone back to a slab that moves or has crumbled.
      if(h.grounded&&h.touchdown>.26&&!h.immune){
         const slab=this.floor.under(h.p.x,h.p.z,h.p.y,.09)
         const raised=slab?.note&&this.t-(this.trail.opened.get(slab.id)??Infinity)>1.08
         const y=slab?slab.kind==='column'||raised?slab.y:-99:walkable(h.p.x,-h.p.z,relief(h.p.x,-h.p.z))
         if(Math.abs(h.p.y-y)<.12&&(slab||h.p.z>39||Math.min(relief(h.p.x+.3,-h.p.z),relief(h.p.x-.3,-h.p.z),relief(h.p.x,-h.p.z+.3),relief(h.p.x,-h.p.z-.3))>h.p.y-.35))h.safe.copy(h.p)
      }
      return false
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
