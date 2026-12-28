import {V,clamp,mix} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import {tick} from '../../shell/motion'
import {deedFor} from './deeds'
import {meetFoe,type ContactShape,type Foe} from './enemies'
import {squall} from './gifts'
import {Player,type Orders,type Support} from './player'
import {rewardSeed} from './rewards'
import {Wedge} from './wedge'
import {Bubble} from './bubble'
import {Weather} from './weather'
import {Breath} from './breath'
import {Echo} from './echo'
import {Gleam} from './gleam'
import {Sight} from './sight'
import {held} from './hands'
import type {Item} from './atlas'
import type {Cue,Fall} from './company'
import type {Journal} from './journal'

export interface Aim{at:V;hint:string}
export const range=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
// Whatever has a name on an island: a lamp, a chest, a sign, a lever.
export interface Spot{id:string;kind:string;at:V;area:number;text:string;stop?:number;asks?:unknown}
interface Land<P extends Spot> extends Support{
   readonly book:{items:Item[];places:P[];named:Map<string,P>}
   readonly rock?:{hit(from:V,way:V,far:number):{distance:number}|null|undefined}
   readonly contact?:{penetration(p:V):number}
}
interface Trail<P extends Spot>{
   prompt(o:P):unknown
   pass(o:P,distance:number,dy:number):void
   interact(o:P):void
   unlock(o:P):void
   stepOrders(dt:number,orders:Orders):void
   readonly busy?:boolean
   readonly scene?:unknown
}
// Where he wakes up beside each lamp: metres east and north of it, and his heading.
export type Spawns=Record<string,readonly [east:number,north:number,heading:number]>
interface Helper{step(dt:number):void}
// How far he reaches while something carries him, wider than on foot.
export interface Grip{wide:number;reach:number;up:number;down:number}
const onFoot:Grip={wide:1.31,reach:0,up:.28,down:0}

// The rules of an adventure, the same on every island: how a knock and a fall
// cost a heart, what a lamp remembers, what he picks up, whom he talks to, and
// in which order all that happens. An island extends this and says only what is
// its own: what lives there, what is dangerous, and where to go next.
export abstract class Quest<P extends Spot,F extends Land<P>>{
   readonly hero:Player
   protected readonly wedge:Wedge
   abstract readonly trail:Trail<P>
   abstract readonly enemies:readonly {p:V;hit:number}[]
   abstract readonly gifts:Helper&{float():unknown;ward():unknown;sip():unknown;post():unknown;refill(o:P):void}
   abstract readonly tips:Helper
   // Somebody is standing at the counter.
   trading=false
   readonly sounds:Cue[]=[]
   /** What protects him for a minute, and what falls from above. */
   readonly bubble:Bubble
   readonly weather=new Weather()
   /** How long he can stay down, the call that finds what is hidden, the burst of light, and what he sees by. */
   readonly breath:Breath
   readonly echo=new Echo()
   readonly gleam:Gleam
   readonly sight:Sight
   t=0
   dirty=false
   coins=0
   combo=0;falls=0;jumps=0;kills=0;shotsFired=0
   section=0
   message='';sayFor=0;hintId=''
   chapter=0
   checkpointTime=-9
   showEnd=false
   // The melodica comes out by itself, with the golden keys lit.
   teaching=false
   /** Which song that is about, if it is not the island's own. */
   lesson?:string
   down=0
   spill?:Fall
   near?:P
   protected readonly sights=new Set<string>()
   private wound=-9
   private footsteps=0
   private lastStep=-1
   private reach=0
   private notes=0
   private strokes=0
   constructor(readonly floor:F,readonly journal:Journal,readonly limit:number){
      this.hero=new Player(floor,kind=>{
         if(kind==='jump'||kind==='doubleJump')this.jumps++
         if(kind==='land'){this.combo=0;this.lastStep=this.t}
         this.cue(kind,this.hero.p)
      })
      this.bubble=new Bubble(this as never);this.breath=new Breath(this as never);this.gleam=new Gleam(this as never);this.sight=new Sight(this as never)
      this.wedge=new Wedge(this.hero,p=>floor.contact?.penetration(p)??0,at=>this.cue('respawn',at))
      for(const item of floor.book.items)if(item.kind==='gem'&&journal.inventory.has(item.id))this.coins++
   }
   get book():F['book']{return this.floor.book}
   get seeds(){return this.journal.seeds}
   cue(kind:Sfx,at:V,tone?:number,phrase?:number){this.sounds.push({kind,at:at.clone(),tone,phrase})}
   speak(text:string,time=4.6,id=''){this.message=text;this.sayFor=time;this.hintId=id}

   // ------------------------------------------------- what an island tells us
   // Beside which side of a lamp he wakes up, and where he looks. Without an
   // entry he stands at `beside`. All of it in metres east and north of it.
   protected readonly spawns:Spawns={}
   protected readonly beside:readonly [east:number,north:number,heading:number]=[-.8,-.8,0]
   // From how far above a lamp his feet look for the ground.
   protected readonly stepIn:number=.6
   // Where the island begins.
   protected abstract dawn():{at:V;yaw?:number}
   // What he hears when he is back, by the lamp he is back at.
   protected readonly welcome:Record<string,string>={}
   // The tune its gems play, one note after the other.
   protected abstract readonly tune:readonly number[]
   // How hard a knock throws him.
   protected readonly shove:number=5.6
   // How long he lies where he fell before he is brought back.
   protected rest(_fall:Fall){return .96}
   // Everything on the island goes back to how it was.
   protected abstract settle():void
   // Is the road open as far as this?
   protected open(area:number){return area<this.limit}
   // Where a fall ends. `at` may be moved to the surface he went through.
   protected abstract landing(at:V):{water:boolean;sound:Sfx;cloud?:boolean;back?:V}
   // What he lets go of when he falls.
   protected letGo(){}
   // Bring him back to where he last stood safely.
   protected fetch(fall:Fall){this.hero.set(fall.back,this.hero.yaw)}
   // True if the island has just hurt him. Also where safe ground is noted.
   protected abstract perils():boolean
   // Before he moves, and once whoever lives here has.
   protected before(){}
   protected after(_dt:number){}
   // His feet are not his own, and nothing can wedge him in.
   protected get carried():boolean{return !!this.trail.busy}
   // Do the Wind Boots find anything to kick off from? On an island that has
   // been healed they always do.
   protected get airy(){return this.journal.flags.has('container')}
   protected get grip():Grip|undefined{return undefined}
   // His hands are at work somewhere else, and reach for nothing here.
   protected get occupied(){return false}
   protected readonly shape?:ContactShape
   // From how far a place takes notice of him, across and up.
   protected readonly notice:readonly [across:number,up:number]=[9,7]
   protected readonly reading:number=4.7
   protected passes(o:P){return !this.open(o.area)}
   protected legible(_o:P,dy:number){return Math.abs(dy)<1.4&&this.sayFor<1}
   protected armLength(o:P):number{return o.asks?1.25:1.97}
   protected offers(o:P):unknown{return this.trail.prompt(o)}
   // True if nothing more is to be done with it.
   protected greet(_o:P,_distance:number,_dy:number){return false}
   get spell(){return held(this.journal,'spell')?.id}
   cast(){const s=this.spell;return s==='gleam'?this.gleam.cast():s==='bubble'&&this.bubble.cast()}
   abstract mark(o:P):void
   abstract objective():Aim

   /** He has played one of the songs that can be played anywhere (`anywhere` in shell/ui/song.ts), and knows it from now on. */
   sing(tune='rain'){
      const {journal:j,hero}=this
      if(!j.carries(tune)){j.flags.add(tune);this.dirty=true}
      if(tune==='rain'){this.weather.rain();this.cue('splash',hero.p);this.rained()}
      else if(tune==='summit'){this.weather.hush();this.cue('calm',hero.p)}
      else if(tune==='echo'){this.echo.call(hero.p);this.cue('echo',hero.p)}
      this.heard(tune)
   }
   protected rained(){}
   /** Whatever else a song does here: the tide comes, an old door opens. */
   protected heard(_tune:string){}
   /** How dark it is where he stands, 0 to 1. Above a third the lamp burns. */
   protected gloom(){return 0}

   // ----------------------------------------------------------- the rules
   protected stand(o:P):{at:V;yaw:number}{
      const [east,north,heading]=this.spawns[o.id]??this.beside
      const at=new V(o.at.x+east,o.at.y,o.at.z-north)
      at.y=this.floor.surface(at.x,at.z,o.at.y+this.stepIn)
      return {at,yaw:Math.PI-heading}
   }
   resume(){
      const {hero,journal}=this
      this.showEnd=this.teaching=false
      this.spill=this.near=undefined
      this.wound=-9
      this.reach=this.down=this.combo=0
      this.wedge.reset();this.bubble.reset();this.breath.reset();this.echo.reset();this.gleam.reset();this.sight.reset()
      const o=this.book.named.get(journal.checkpoint)
      if(o){
         const {at,yaw}=this.stand(o)
         hero.set(at,yaw)
         this.section=Math.min(o.stop?o.area:o.area+1,this.limit-1)
      }else{
         const {at,yaw}=this.dawn()
         hero.set(at,yaw)
         this.section=0
      }
      this.settle()
      hero.immune=1.6
   }
   reset(){
      // Whoever goes back while he is down has got his breath back too.
      if(this.journal.hearts<1)this.journal.hearts=this.journal.maxHearts
      this.resume()
      this.cue('respawn',this.hero.p)
      this.speak(this.welcome[this.journal.checkpoint]??'The lantern kept your place.',2.2)
   }
   hurt(source:V,fall=false,shove=this.shove){
      const h=this.hero
      if((!fall&&h.immune>0)||this.down>0||this.spill)return
      if(!fall&&this.bubble.holds()){h.push.copy(h.p).sub(source).setY(0).normalize().multiplyScalar(shove*.45);h.immune=.5;return}
      // A single knock that sends him over the edge costs one heart.
      if(fall?this.t-this.wound>1.05&&!this.bubble.holds()&&!this.gifts.float():!this.gifts.ward())this.journal.hearts--
      this.wound=fall?-9:this.t
      this.dirty=true
      this.combo=0
      if(fall){
         const at=h.p.clone(),{water,sound,cloud,back}=this.landing(at)
         this.spill={at,back:(back??h.safe).clone(),age:0,water,cloud,speed:clamp(-h.v.y/12,.57,1.26)}
         this.letGo()
         this.reach=this.sayFor=this.chapter=0
         this.near=undefined
         this.cue(sound,at)
         h.v.setScalar(0);h.push.setScalar(0)
         h.guard=false;h.pace=h.spin=0
      }else{
         this.cue('hurt',h.p)
         h.push.copy(h.p).sub(source).setY(0).normalize().multiplyScalar(shove)
         h.v.set(0,3.063,0);h.stun=.163
         h.grounded=false;h.launch='hurt';h.liftAge=0
      }
      if(this.journal.hearts<1&&!this.gifts.sip()){this.down=1.41;this.cue('death',h.p)}
      h.immune=1.874
   }
   private revive(){
      this.journal.hearts=this.journal.maxHearts
      this.reset();this.dirty=true
   }
   private rescue(spill:Fall,dt:number){
      if(spill.water&&spill.age<.22&&spill.age+dt>=.22)this.sink(spill)
      spill.age+=dt
      if(this.down>0)this.down-=dt
      if(this.journal.hearts<1){
         if(this.down>0)return
         this.falls++
         this.revive()
         return
      }
      if(spill.age<this.rest(spill))return
      this.spill=undefined
      this.falls++
      this.fetch(spill)
      this.hero.immune=1.874
      this.cue('respawn',this.hero.p)
   }
   protected sink(_fall:Fall){}
   private pick(){
      const h=this.hero.p,g=this.grip??onFoot,{journal:j}=this
      for(const {kind,id,at,area,when} of this.book.items){
         if(when&&!j.flags.has(when))continue
         if(!this.open(area)||Math.abs(at.z-h.z)>g.wide||Math.abs(at.x-h.x)>g.wide||j.inventory.has(id))continue
         if(range(h,at)>(g.reach||(kind==='gem'?.739:.809))||h.y>at.y+g.up||h.y+1.57<at.y-g.down)continue
         j.inventory.add(id)
         this.dirty=true
         if(kind==='gem'){
            this.coins++
            this.cue('coin',at,this.tune[this.notes++%this.tune.length])
         }else if(kind==='heart'){
            const refill=j.hearts<j.maxHearts
            j.hearts=Math.min(j.hearts+1,j.maxHearts)
            this.cue('heart',at)
            this.speak(refill?'One heart back!':this.gifts.post()?'Into the Love Letter with it, for later.':'Every heart is full!',2.3)
         }else rewardSeed(this,at)
      }
   }
   // Whoever lives here and is near enough to matter.
   protected threats(dt:number,input:Orders){
      const h=this.hero
      for(const foe of this.enemies){
         const e=foe as unknown as Foe<unknown>&{def:{area:number};meet?(r:unknown,input:Orders):void}
         if(!this.open(e.def.area)||range(h.p,e.p)>46||Math.abs(e.p.y-h.p.y)>22)continue
         e.step(this,dt)
         if(e.meet&&e.hit<0&&!e.away){e.meet(this,input);continue}
         meetFoe(this as never,e as never,input.hold,this.shape)
      }
   }
   // The storm out of the shield reaches further than a bonk, but it does not
   // go through a wall either. For those who roll away when they are hit.
   protected blown<G>(e:{p:V;hit:number;bonk(from:V,floor:G):void},from:V){
      if(e.hit>=0||e.p.distanceTo(from)>=squall||Math.abs(e.p.y-from.y)>=1.9)return false
      const eye=from.clone(),ray=e.p.clone().sub(from).setY(0),dist=ray.length()
      eye.y+=.511
      if(dist>.12&&this.floor.rock?.hit(eye,ray.normalize(),dist-.08))return false
      e.bonk(from,this.floor as never)
      this.kills++
      return true
   }
   // A lamp along the way. It keeps his place and opens nothing.
   protected camp(o:P){
      const {journal:j}=this
      j.checkpoint=o.id;j.hearts=j.maxHearts
      this.trail.unlock(o)
      this.checkpointTime=this.t
      this.cue('checkpoint',o.at)
      this.speak(o.text,3.18)
   }
   // The great lantern at the end of an area. `last` is said instead if the
   // road ends here.
   protected kindle(o:P,last?:readonly [text:string,time:number]){
      const {journal:j}=this
      j.checkpoint=o.id
      j.completed=o.area+1
      j.hearts=j.maxHearts
      this.checkpointTime=this.t
      this.section=Math.min(j.completed,this.limit-1)
      this.cue('checkpoint',o.at)
      this.dirty=true
      if(last)this.speak(...last)
      else{this.speak('A light to lead us home.',3.7);this.chapter=3.43}
   }
   protected visit(){
      const h=this.hero,[across,up]=this.notice
      let nearby:P|undefined,best=Infinity
      for(const o of this.book.places){
         const distance=range(h.p,o.at),dy=h.p.y-o.at.y
         if(distance>across||Math.abs(dy)>up||this.passes(o))continue
         this.trail.pass(o,distance,dy)
         if(distance>5.3||Math.abs(dy)>2.9)continue
         if(o.kind==='lantern'&&distance<2.41&&Math.abs(dy)<1.24&&(h.grounded||h.swim)){this.mark(o);this.gifts.refill(o)}
         if(this.greet(o,distance,dy))continue
         if(o.kind==='sign'&&distance<3.18&&!this.sights.has(o.id)&&this.legible(o,dy)){
            this.sights.add(o.id)
            this.speak(o.text,this.reading,o.id)
         }
         if(distance<best&&distance<this.armLength(o)&&Math.abs(dy)<1.15&&this.offers(o)){nearby=o;best=distance}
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
      // With the shield up, the button for everything casts the spell he has on his lips.
      if(input.interact&&input.guard&&this.spell){input.interact=false;this.cast()}
      this.before()
      const occupied=this.occupied
      this.hero.leaps=this.airy&&this.journal.carries('boots')?3:2
      h.heavy=h.sea!==undefined&&held(this.journal,'near')?.id==='anchor';h.sledge=this.journal.carries('sled')
      this.trail.stepOrders(dt,input)
      this.wedge.step(input,dt,this.carried)
      this.footsteps+=h.grounded?h.stride:0
      if(this.footsteps>mix(.522,1.017,clamp(h.pace*.174))&&this.t-this.lastStep>.154){
         this.cue('step',h.p);this.footsteps=0;this.lastStep=this.t
      }
      if(this.perils())return
      if(!this.trail.scene)this.threats(dt,input)
      this.after(dt)
      this.gifts.step(dt);this.tips.step(dt);this.bubble.step(dt);this.weather.step(dt)
      this.echo.step(dt);this.gleam.step(dt);this.sight.step(dt,this.gloom())
      if(h.sea){
         if(h.swim&&h.stroke-this.strokes>1){this.strokes=h.stroke;if(h.pace>.8)this.cue('stroke',h.p)}
         if(this.breath.step(dt)){this.breath.reset();this.hurt(h.p,true);return}
      }
      this.pick()
      if(occupied){this.visit();return}
      // Honour the prompt that was visible when the button went down. Allow a
      // slightly early tap when landing beside a chest after a stomp.
      const shown=input.interact?this.near:undefined
      this.reach=input.interact?.163:Math.max(0,this.reach-dt)
      this.visit()
      const target=shown&&this.trail.prompt(shown)&&range(h.last,shown.at)<2.28?shown:this.near
      if(target&&this.reach&&(input.interact||target.kind==='chest')){
         if(target.kind!=='chest')h.deed=deedFor(target)
         this.trail.interact(target)
         this.reach=0
         if(!this.trail.prompt(target))this.near=undefined
      }
   }
}
