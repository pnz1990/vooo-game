import {V,TAU,clamp,damp,mix,smooth,wrap} from '../../src/math'
import {about,aloftCourt,angleOf,ball,carpet,entry,offCarpet,onBall,ring,roofAt,roofOver,tablet} from '../stage/court'
import {court,forecourt,threshold} from '../stage/terraces'
import type {Key,Scene} from './depths'
import {Pitt,barOf,centre,crownTop,half} from './pitt'
import type {Place} from './places'
import type {Aim,Orders,Run} from './run'
import type {Mark} from './trail'

// The king's court: the gate that wants to hear the whole waltz, the carpet
// that rolls out for whoever has played it, the giant behind the paper, and
// the dance that brings the evening back.

const key=(t:number,eye:V,look:V,fov:number,cut=false):Key=>({t,eye,look,fov,cut})
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
const flat=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
const deg=Math.PI/180,mid=centre
export const scenes:Record<string,Omit<Scene,'age'>>={
   // Bud after bud repeats the tune, the doors fold away, the carpet comes.
   unroll:{id:'unroll',span:7.6,glide:false,keys:[key(0,at(118.9,32.6,155.5),at(120.2,38.5,155.5),44,true),key(3.1,at(119.6,33.9,155.4),at(120.2,38.5,155.4),40),key(3.11,at(127.8,47.2,160.6),at(119.2,42.4,154.8),56,true),key(7.6,at(123.4,51.4,163.2),at(110.4,43.4,157.6),60)]},
   // A giant with two heads. Then the paper folds up, and there he stands.
   arrive:{id:'arrive',span:9,glide:false,keys:[key(0,about(entry-.17,10.6,ball.y+.95),mid.clone().setY(ball.y+3.5),58,true),key(2.7,about(entry-.14,9.4,ball.y+.75),mid.clone().setY(ball.y+3.9),54),
      key(2.71,about(entry-62*deg,16.4,ball.y+5.4),mid.clone().setY(ball.y+5.2),60,true),key(4.8,about(entry-48*deg,18.4,ball.y+4.2),mid.clone().setY(ball.y+5.6),62),
      key(4.81,about(entry+.10,7.1,ball.y+1.35),about(entry,2.5,ball.y+1.05),36,true),key(9,about(entry+.02,6.2,ball.y+1.05),about(entry,2.5,ball.y+.86),34)]},
   // The last dance, and what one sees of it from further and further away.
   finale:{id:'finale',span:18.6,glide:false,keys:[key(0,about(entry,8,ball.y+2),mid.clone().setY(ball.y+1),52,true),key(5.4,about(entry,8,ball.y+2.8),mid.clone().setY(ball.y+1.1),52),
      key(5.41,about(-32*deg,15.6,ball.y+1.9),mid.clone().setY(ball.y+5),60,true),key(9.8,about(-13*deg,25.5,ball.y+6.4),mid.clone().setY(ball.y+5.2),54),
      key(13.4,at(151,-13,146),at(84,30,143),54),key(18.6,at(176,-62,118),at(52,16,116),54)]}
}
export const roofSpring=2.72,capture={blown:5.15,leap:5.9,caught:6.35,on:6.95}

export class Court{
   readonly king:Pitt
   scene?:Scene
   // How far the parasol is open, how much of the carpet has rolled out, how
   // many notes of the last dance have been danced, and when each was struck.
   roof=0
   rolled=0
   row=0
   readonly struck=ring.map(()=>-99)
   // Where the two of them are on the ring, and how far they have turned.
   private phi=entry
   private spin=0
   private goal=entry
   private dusk=0
   private bars=0
   private rung=-1
   private spot=new V()
   constructor(readonly r:Run){
      this.king=new Pitt(r)
      this.restore()
   }
   private has(id:string){return this.r.journal.flags.has(id)}
   get live(){return this.r.limit>5}
   get open(){return this.has('songGate')}
   get dancing(){return this.has('container')&&!this.has('danced')}
   get here(){
      const {x,y,z}=this.r.hero.p,n=-z
      return this.live&&(aloftCourt(x,n,y)||offCarpet(x,n)<1.6&&y>forecourt.y&&y<court.y+4||Math.hypot(x-forecourt.x,n-forecourt.n)<8&&Math.abs(y-forecourt.y)<4)
   }
   restore(){this.roof=Number(this.has('metPitt'));this.rolled=Number(this.open);this.row=this.has('danced')?ring.length:0}
   reset(){
      this.scene=undefined;this.dusk=0;this.phi=this.goal=entry;this.spin=0;this.bars=0
      this.struck.fill(-99);this.king.reset();this.restore()
      if(this.has('container'))this.king.phase=this.has('danced')?'friend':'dance'
   }
   play(id:keyof typeof scenes){
      const o=scenes[id]
      this.scene={...o,age:0,keys:o.keys.map(k=>({...k,eye:k.eye.clone(),look:k.look.clone()}))};this.swept=0
      this.r.hero.guard=false;this.r.near=undefined}
   skip(){const s=this.scene;if(s&&s.age>.5)s.age=Math.max(s.age,s.span-.02)}
   // ------------------------------------------------------------- underfoot
   back(x:number,n:number,limit:number){
      if(limit<court.y+8||this.roof<1||!this.king.awake)return -Infinity
      const y=roofAt(x,n)
      return y<=limit?y:-Infinity
   }
   // The melodica has just played all ten notes, one after the other.
   unlock(){
      const {r}=this
      r.trail.unlock({id:'songGate'})
      this.play('unroll');this.rung=-1
      r.speak('Ten notes, ten buds. The gate knows it by heart!',4.4)
   }
   marks(list:Mark[]){if(this.live&&!this.scene)this.king.marks(list)}
   // ----------------------------------------------------------------- hands
   prompt(o:Place){
      if(o.kind==='songGate')return this.king.inTune&&!this.open?'Play the waltz':''
      if(o.kind==='tablet')return this.has('tablet')?'Play song':'Echo Tablet'
      return ''
   }
   interact(o:Place){
      const {r}=this
      if(!this.prompt(o))return
      if(o.kind==='tablet'&&!this.has('tablet')){r.trail.unlock(o);r.cue('silverNote',o.at,74)}
      r.teaching=true
   }
   pass(o:Place,distance:number,dy:number){
      const {r}=this
      if(Math.abs(dy)>2||!this.live)return
      if(o.kind==='tablet'&&distance<4.6&&!this.has('tablet')&&r.journal.completed>4)r.trail.once('hear','An Echo Tablet! The Blossom Waltz is carved on it, all ten notes.',4.6)
      if(o.kind==='songGate'&&distance<3.4&&!this.open)r.trail.once('songGate',r.journal.completed<5?'Shut. It wants to hear something, but first the lantern.':this.has('tablet')?'Ten buds on the king’s gate. Play all ten notes for them!':'Ten buds on the king’s gate, and all of them are shut. The tablet knows why.',4.8)
   }
   // ---------------------------------------------------------------- scenes
   private watch(dt:number,orders:Orders){
      const {r,king}=this,s=this.scene!,h=r.hero
      if(orders.jump||orders.interact||orders.shoot)this.skip()
      orders.east=orders.north=0;orders.dash=orders.jump=orders.hold=orders.guard=orders.interact=orders.shoot=false;orders.bonk=false
      const was=s.age
      s.age+=dt
      const past=(t:number)=>was<t&&s.age>=t
      if(s.id==='unroll'){
         // The buds answer, note by note.
         const k=Math.floor((s.age-.25)/.245)
         if(k!==this.rung&&k>=0&&k<ring.length){this.rung=k;r.cue('silverNote',at(threshold.x,threshold.n,forecourt.y+2),ring[k].tone)}
         if(past(2.9))r.cue('gate',at(threshold.x,threshold.n,forecourt.y+1.5))
         if(past(3.4))r.cue('swing',carpet.at(2))
      }else if(s.id==='arrive'){
         this.roof=smooth(roofSpring,roofSpring+.75,s.age)
         if(past(.35))r.speak('Look! That giant has TWO heads!',2.3)
         if(past(roofSpring)){r.cue('spring',mid);r.cue('gate',mid)}
         if(past(4.9))r.speak('Oh. That is no giant at all...',2.4)
         if(past(capture.blown))r.cue('swing',king.crown.p)
         if(past(capture.leap))r.cue('jump',king.heads[1].p)
         if(past(capture.caught))r.cue('bellRing',king.crown.p)
         if(past(capture.on))r.cue('uiSelect',king.crown.p)
         this.juggle(s.age)
      }else if(s.id==='finale')this.whirl(dt,s.age,orders)
      if(s.age<s.span)return
      this.scene=undefined
      if(s.id==='unroll'){r.trail.guide=carpet.at(4);r.speak('A carpet! For us? Well then, up we go.',3.4)}
      if(s.id==='arrive'){this.roof=1;king.reset();king.phase='arrive'}
      if(s.id==='finale')this.finish(h.p)
   }
   // The wind takes his crown, he jumps for it, and puts it back on.
   private juggle(age:number){
      const {king}=this,[a,b]=king.heads,{blown,leap,caught,on}=capture,c=king.crown,yaw=king.yaw,x=Math.sin(yaw),z=Math.cos(yaw)
      const base=this.spot.copy(b.from).setY(ball.y)
      b.lift=age>leap&&age<caught+.3?.95*Math.sin(Math.PI*clamp((age-leap)/(caught+.3-leap))):0
      b.squash=.18*smooth(leap-.3,leap-.05,age)*smooth(leap+.05,leap,age)
      a.lift=age>leap+.1&&age<caught+.4?.35*Math.abs(Math.sin((age-leap)*7)):0
      b.p.copy(base)
      const head=b.lift+crownTop-.4*b.squash
      if(age<blown||age>=on){c.p.set(base.x,ball.y+head,base.z);c.on=age>=on||age<blown;return}
      c.on=false
      if(age<caught){
         const f=(age-blown)/(caught-blown),r=.9*Math.sin(Math.PI*f)
         c.p.set(base.x+x*r*.5+z*r*Math.sin(f*7),ball.y+mix(crownTop,.95+crownTop+.55,smooth(0,.7,f))+.5*Math.sin(Math.PI*f),base.z+z*r*.5-x*r*Math.sin(f*7))
         c.spin=f*9
      }else{
         // Held high in both hands, and then down onto his head.
         const f=smooth(caught+.25,on,age)
         c.p.set(base.x,ball.y+b.lift+mix(crownTop+.55,crownTop,f),base.z);c.spin=9*(1-f)
      }
   }
   // Vooo and the king go round the pole, each on his own side of it.
   private whirl(dt:number,age:number,orders:Orders){
      const {r}=this,h=r.hero,a=angleOf(h.p),far=Math.hypot(h.p.x-mid.x,h.p.z-mid.z),{keys,span}=this.scene!
      // The lens goes round with them, a little slower, and always sees one on
      // either side of the pole.
      if(age>dt*1.5)this.swept+=wrap(a-this.bearing)
      this.bearing=a
      for(const k of [0,1])keys[k].eye.copy(about(a+2.1-.4*this.swept,8,keys[k].eye.y))
      this.evenings(dt)
      const pace=.62*smooth(0,.8,age)*smooth(span,span-.8,age),pull=clamp((4.5-far)*1.1,-.7,.7)
      // Tangent, going the way the ring goes, and back onto it.
      orders.east=-Math.sin(a)*pace+Math.cos(a)*pull;orders.north=Math.cos(a)*pace+Math.sin(a)*pull
      this.bars+=dt/(180/122)
      if(Math.floor(this.bars)!==Math.floor(this.bars-dt/(180/122))&&age<span-1)orders.jump=true
      this.goal=a+Math.PI
      this.phi+=wrap(this.goal-this.phi)*(1-Math.exp(-3*dt));this.spin+=dt*TAU/3/(180/122)*1.5
      this.pair(dt,true)
   }
   private finish(p:V){
      const {r,king}=this,j=r.journal
      j.flags.add('danced').add('home')
      j.checkpoint='court';j.hearts=j.maxHearts
      r.cue('checkpoint',p);r.cue('levelComplete',p)
      const spot=about(entry,6.4,ball.y)
      r.hero.set(spot,Math.atan2(mid.x-spot.x,mid.z-spot.z))
      r.chapter=r.sayFor=0
      king.phase='friend'
      this.phi=entry+.5;this.row=ring.length
      r.checkpointTime=r.t
      r.dirty=r.showEnd=true
   }
   // --------------------------------------------------------------- dancing
   // The two of them as one couple, out on the ring at `phi`.
   private pair(dt:number,gay:boolean){
      const {king,r}=this,[a,b]=king.heads,wide=half*1.25,c=about(this.phi,3.5,ball.y),beat=this.bars%1
      for(const [k,o] of [a,b].entries()){
         const q=this.spin+k*Math.PI,x=c.x+Math.sin(q)*wide,z=c.z+Math.cos(q)*wide
         const l=1-Math.exp(-dt*9);o.p.x+=(x-o.p.x)*l;o.p.z+=(z-o.p.z)*l;o.p.y=ball.y
         o.lift=damp(o.lift,gay?.26*Math.max(0,Math.sin(((beat+k*.5)%1)*TAU)):0,20,dt);o.squash=damp(o.squash,0,8,dt);o.stride+=dt*6
         o.yaw+=clamp(wrap(gay?q+Math.PI+.5:Math.atan2(r.hero.p.x-o.p.x,r.hero.p.z-o.p.z)-o.yaw),-10*dt,10*dt)
      }
      king.p.addVectors(a.p,b.p).multiplyScalar(.5).setY(ball.y)
      king.yaw=Math.atan2(r.hero.p.x-king.p.x,r.hero.p.z-king.p.z)
   }
   private lead(dt:number){
      const {r}=this,h=r.hero
      this.bars+=dt/(180/132)
      if(this.row<ring.length){
         const o=ring[this.row]
         this.goal=o.angle+Math.PI
         if(Math.abs(h.p.y-ball.y)<1.4&&flat(h.p,o.at)<.95)this.step_(this.row)
      }
      const turn=wrap(this.goal-this.phi)
      this.phi+=clamp(turn*3.4,-2.6,2.6)*dt;this.spin+=dt*(Math.abs(turn)>.04?3.4:0)
      this.pair(dt,Math.abs(turn)>.04)
      this.evenings(dt)
   }
   // With every note the evening comes a little nearer.
   private evenings(dt:number){
      if(this.dusk<=0)return
      const s=Math.min(this.dusk,dt*Math.max(6,this.dusk*1.6))
      this.dusk-=s;this.r.journal.clock+=s
   }
   private step_(i:number){
      const {r}=this,o=ring[i],j=r.journal
      this.struck[i]=r.t;this.row++
      r.cue('silverNote',o.at,o.tone)
      if(i===0){
         // The sun is to touch the clouds when the last note sounds, however
         // late it is now.
         const hour=9+j.clock/30,gap=((17.5-hour)%24+24)%24
         this.evening=(gap<4?gap+24:gap)*30/ring.length
         r.speak('He mirrors every step! On we go, from blossom to blossom.',3.6)
      }
      this.dusk+=this.evening
      if(i===5)r.speak('Look at the sky! It is dancing along.',3)
      if(this.row<ring.length){r.trail.guide=undefined;return}
      j.flags.add('danced');r.dirty=true
      this.play('finale')
   }
   private evening=0
   private swept=0
   private bearing=0
   // How far the two of them still have to go round to be opposite Vooo.
   get turning(){return wrap(this.goal-this.phi)}
   // Whoever comes back later finds ten blossoms that still know their note.
   private idle(dt:number){
      const {r}=this,h=r.hero
      this.bars+=dt/(180/122)
      this.phi+=dt*.24;this.spin+=dt*2.1
      this.pair(dt,true)
      if(!h.grounded||Math.abs(h.p.y-ball.y)>.4)return
      ring.forEach((o,i)=>{if(flat(h.p,o.at)<.62&&r.t-this.struck[i]>1.1){this.struck[i]=r.t;r.cue('silverNote',o.at,o.tone)}})
   }
   // Which part of a bar the band is in. It counts for the last dance as well.
   hear(phase:number){
      if(this.king.battling){this.king.hear(phase);return}
      const e=phase-this.bars
      this.bars+=(e-Math.round(e))*.1
   }
   // Before the hero moves.
   step(dt:number,orders:Orders){
      if(!this.live)return
      if(this.open)this.rolled=clamp(this.scene?.id==='unroll'?smooth(3.3,7.1,this.scene.age):this.rolled+dt*.3)
      if(this.scene)this.watch(dt,orders)
   }
   // And after he has moved.
   after(dt:number){
      const {r,king}=this,h=r.hero,{x,z}=h.p,n=-z,on=onBall(x,n)&&Math.abs(h.p.y-ball.y)<1.5
      if(!this.live||this.scene||r.down>0||r.spill)return
      if(king.phase==='alone'){
         if(!this.open||!on||!h.grounded||!onBall(x,n,.5))return
         if(!king.met){r.journal.flags.add('metPitt');r.dirty=true;king.phase='arrive';this.play('arrive');return}
         king.phase='arrive'
      }
      if(king.phase==='arrive'){
         if(this.has('foughtPitt')){this.roof=1;king.begin()}else king.talk('before')
         return
      }
      if(king.phase==='dance'){this.lead(dt);return}
      if(king.phase==='friend'){
         if(!this.has('memory')){if(h.grounded&&on)king.talk('after');return}
         if(!this.has('container')){
            king.age+=dt
            if(Math.abs(h.p.y-king.gift.y)>1||flat(h.p,king.gift)>1.25)return
            const j=r.journal
            j.flags.add('container');j.hearts=j.maxHearts
            king.picked=r.t
            r.cue('heartContainer',h.p)
            r.speak(j.maxHearts+' hearts! And now he wants to dance. Ten blossoms, ten notes. Follow the light!',5)
            r.dirty=true
            king.phase='dance';this.phi=this.goal=entry+Math.PI;this.bars=0
            r.trail.guide=ring[0].at
            return
         }
         this.idle(dt)
         return
      }
      king.step(dt)
      if(king.phase==='settle'&&king.f>=1&&h.grounded&&on)king.talk('after')
   }
   // A bar of whatever is being played, for everything up here that sways.
   get swing(){return this.king.battling?this.king.beat:this.r.t/(this.has('king')?barOf(4)*1.35:60/132*3)}
   // -------------------------------------------------------------- where to
   objective():Aim{
      const {r,king}=this,{p}=r.hero,n=-p.z
      if(king.inside&&king.phase!=='arrive')return king.awake?{at:king.p,hint:'Listen to King Pitt'}:king.hint()
      if(!this.open)return this.has('tablet')?{at:at(threshold.x,threshold.n,forecourt.y+1.4),hint:'Play the waltz at the king’s gate'}:{at:at(tablet.x,tablet.n,tablet.y+1),hint:'Read the Echo Tablet'}
      if(p.y<court.y-1.2||offCarpet(p.x,n)<1.6&&!onBall(p.x,n)){
         const s=Math.abs(p.x-threshold.x)<8&&n<threshold.n?0:carpet.near(p.x,n).station
         return {at:n<threshold.n-1?at(threshold.x,threshold.n+.4,forecourt.y+.5):carpet.at(Math.min(carpet.length,s+4)),hint:king.awake?'Up to the dancing floor':'Up the king’s carpet'}
      }
      if(!king.awake)return {at:mid,hint:'Who is dancing there?'}
      if(!this.has('memory'))return {at:king.p,hint:'Talk to King Pitt'}
      if(!this.has('container'))return {at:king.gift,hint:'Pick up the Heart Container'}
      if(!this.has('danced'))return {at:ring[Math.min(this.row,ring.length-1)].at,hint:'Dance from blossom to blossom'}
      return this.beyond()
   }
   // There is one thing left that nobody sees from down here.
   beyond():Aim{
      const {r}=this,{p}=r.hero
      if(!r.journal.inventory.has('star3'))return roofOver(p.x,-p.z,p.y)?{at:r.book.get('starRoof').at,hint:'A Star Seed, on the very top!'}:{at:r.book.get('courtBud').at,hint:'Up onto the king’s parasol, with the wind'}
      return {at:mid,hint:'Explore Cherry Sky'}
   }
}
