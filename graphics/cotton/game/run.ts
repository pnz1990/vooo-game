import {Errands} from '../../src/gameplay/errands'
import {Folk,type Chat} from '../../src/gameplay/folk'
import {Gifts} from '../../src/gameplay/gifts'
import {roadsOf,wayOf} from '../../src/gameplay/glide'
import {Tips} from '../../src/gameplay/nudge'
import {Handiwork} from '../../src/gameplay/parts'
import {Quest,type Aim} from '../../src/gameplay/quest'
import {Stall} from '../../src/gameplay/stall'
import {V} from '../../src/math'
import {Bale} from '../parts/bale'
import {Climb} from '../parts/climb'
import {Coil} from '../parts/coil'
import {Drizzle} from '../parts/drizzle'
import {Flock} from '../parts/flock'
import {Frogs} from '../parts/frogs'
import {Great} from '../parts/great'
import {Mobile} from '../parts/mobile'
import {Needles} from '../parts/needles'
import {Nod} from '../parts/nod'
import {Roll} from '../parts/roll'
import {Stage} from '../parts/stage'
import {Steps} from '../parts/steps'
import {meadow,nod,outside,roads,shore,start} from '../stage/land'
import type {Isle} from '../stage/island'
import {errands} from './errands'
import {Hopper} from './hopper'
import {lanterns,type Journal} from './journal'
import {Knight} from './knight'
import {gold,presents,type Floor,type Place} from './places'
import {people} from './people'
import {tips} from './tips'

const home=roadsOf(Object.values(roads).map(wayOf))
export class Trail extends Handiwork<Run,Place>{
   constructor(r:Run){super(r,{home:p=>home(p),sings:()=>r.journal.flags.has('container'),lift:p=>Math.max(0,...r.air.map(f=>f(p))),presents,gold})}
   protected override carry(){this.r.floor.ride(this.r.hero)}
   protected override settle(){this.r.floor.settle(this.r.hero)}
   protected override use(o:Place){if(o.kind!=='tablet')return false;this.unlock(o);this.r.teaching=true;return true}
   protected override says(o:Place){return o.kind==='tablet'?this.r.journal.flags.has('lullaby')?'Play song':'Echo Tablet':undefined}
}
export class Run extends Quest<Place,Floor>{
   readonly enemies:Hopper[]
   readonly trail:Trail
   readonly great:Great
   readonly roll:Roll
   readonly steps:Steps
   readonly drizzle:Drizzle
   readonly bale:Bale
   readonly frogs:Frogs
   readonly needles:Needles
   readonly coil:Coil
   readonly stage:Stage
   readonly flock:Flock
   readonly mobile:Mobile
   readonly climb:Climb
   /** Wherever the air rises. */
   readonly air:((p:V)=>number)[]=[]
   /** Somebody is telling him something. */
   chat?:Chat
   readonly gifts:Gifts
   readonly stall=new Stall(this)
   readonly jan:Knight
   readonly errands=new Errands<Run>(this,errands)
   readonly tips=new Tips(this,tips,()=>!!(this.trail.busy||this.spill||this.down||this.trading||this.teaching||this.jan.battling))
   constructor(readonly isle:Isle,journal:Journal){
      const {floor}=isle;super(floor,journal,8)
      this.enemies=isle.site.book.foes.map((f,i)=>new Hopper(f,i))
      this.gifts=new Gifts(this,{
         open:()=>true,lit:(o:Place)=>this.trail.unlocked(o),told:()=>false,
         blow:(e:Hopper,from)=>{if(e.hit>=0||e.p.distanceTo(from)>=4.6)return false;e.toss(from);this.kills++;return true},
         scene:()=>!!this.trail.scene,busy:()=>this.trail.busy||this.jan.battling,held:()=>this.trail.busy||this.jan.battling||this.down>0||!!this.spill
      })
      this.jan=new Knight(this)
      this.trail=new Trail(this)
      this.trail.add(new Folk<Run,Place>(this,people))
      this.great=new Great(this,isle,{hill:floor.book.get('hillCrystal').at,steps:floor.book.get('stepsCrystal').at,coil:floor.book.get('coilCrystal').at})
      this.roll=this.trail.add(new Roll(this,isle,this.great));this.steps=this.trail.add(new Steps(this,isle,this.great))
      this.trail.add(this.great)
      this.drizzle=this.trail.add(new Drizzle(this,isle));this.bale=this.trail.add(new Bale(this,isle))
      this.frogs=this.trail.add(new Frogs(this,isle));this.needles=this.trail.add(new Needles(this,isle));this.coil=this.trail.add(new Coil(this,isle,this.great))
      this.stage=this.trail.add(new Stage(this,isle))
      this.flock=this.trail.add(new Flock(this,isle));this.mobile=this.trail.add(new Mobile(this,isle));this.climb=this.trail.add(new Climb(this,isle));this.trail.add(new Nod(this,isle))
      this.resume()
   }
   get sling(){return this.trail.sling}
   get glide(){return this.trail.glide}
   protected override readonly tune=[65,72,71,69,67,69,65]
   protected override readonly beside=[.9,-.9,.6] as const
   protected override readonly welcome={home:'Back at the way in. Quietly.'}
   protected override dawn(){return {at:start.clone(),yaw:Math.PI}}
   protected override settle(){this.trail.reset();this.jan.reset();for(const e of this.enemies)e.calm()}
   protected override open(){return true}
   protected override passes(){return false}
   /** Whoever falls off the stage while they dance is put back on it, away from the lance. */
   protected override landing(at:V){at.y=0;return {water:true,sound:'splash' as const,...(this.jan.battling?{back:this.jan.aside}:{})}}
   protected override letGo(){this.trail.ember=0}
   protected override rest({water}:{water?:boolean}){return water?.9:.6}
   protected override get airy(){return true}
   protected override get carried(){return !!(this.trail.ride||this.jan.story)}
   protected override after(dt:number){this.jan.step(dt);this.section=this.where}
   /** Wading is fine. Where he cannot stand any more, the water has him. */
   protected override perils(){
      const h=this.hero
      if(this.trail.ride)return false
      if(h.p.y<-.46){this.hurt(h.p,true);return true}
      if(h.grounded&&h.touchdown>.22&&!h.immune&&h.p.y>.02)this.floor.haven(h.p,h.safe)
      return false
   }
   mark(o:Place){
      const {journal:j}=this
      if(j.checkpoint===o.id)return
      const fresh=!this.trail.unlocked(o)
      if(fresh)this.camp(o)
      else{j.checkpoint=o.id;if(j.hearts<j.maxHearts){j.hearts=j.maxHearts;this.cue('heart',o.at)}this.dirty=true}
      j.completed=Math.min(lanterns,this.book.places.filter(p=>p.kind==='lantern'&&this.trail.unlocked(p)).length)
   }
   remember(solo=false){
      const j=this.journal
      if(!j.flags.has('tablet'))return
      if(this.jan.inTune){j.flags.add('songGate');this.dirty=true;this.stage.rise();return}
      if(solo)j.flags.add('solo')
      if(!j.flags.has('lullaby')){j.flags.add('lullaby');this.speak('The Lantern Lullaby! Something down in the lake yawned.',4.6)}
      this.dirty=true
   }
   protected override rained(){
      const f=this.journal.flags
      if(!f.has('rained')){f.add('rained');this.dirty=true;this.speak(this.hero.p.distanceTo(this.drizzle.p)<16?'It is raining! Inside a cave! And look how pleased our cloud is.':'It is raining! Inside a cave!',4.6)}
   }
   /** Which part of the cave he is in. */
   get where(){
      const {x,y,z}=this.hero.p,n=-z
      if(y>5&&n<-38&&Math.abs(x)<30)return 0
      if(x<-63&&n<22)return 3
      if(x<-36&&n<24)return 2
      if(x<-20&&n>=24||y>9&&n>39)return 7
      if(Math.hypot(x-nod.x,n-nod.n)<15)return 5
      if(Math.hypot(x-meadow.x,n-meadow.n)<17)return 6
      if(x>21&&n<-18)return 4
      return 1
   }
   objective():Aim{return this.errands.aim()??{at:this.hero.p,hint:'Look around'}}
   protected override sink(){void shore;void outside}
}
