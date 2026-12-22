import {V,clamp,smooth,wrap} from '../../src/math'
import {janRing as ring,palaceDistance,avenue,court} from '../stage/royal'
import type {Run,Aim} from './run'

type Phase='watch'|'before'|'pace'|'warn'|'leap'|'bow'|'recall'|'settle'|'after'|'friend'
const centre=new V(ring.x,ring.y,-ring.n)
const shelter=new V(ring.x-2.739,ring.y,-ring.n+2.627)
const separation=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
const tau=(a:V,b:V)=>Math.atan2(a.x-b.x,a.z-b.z)
export const dangerRadius=1.897
export const leafHeight=1.014

// Jan is the Keeper of this song. A jump is announced by a fixed ring at
// the point he saw the player. Once he commits, the landing never tracks.
// Each successful bounce gives back another phrase of the island melody.
export class Keeper{
   readonly p=centre.clone()
   readonly target=centre.clone()
   readonly from=centre.clone()
   readonly gift=centre.clone().add(new V(1.396,0,1.638))
   private out=new V()
   phase:Phase='watch'
   age=0
   span=1
   hp=3
   yaw=Math.PI
   stride=0
   impact=-9
   bloom=-9
   phraseAt=-9
   picked=-9
   // Dialogue has its own clock so the arena can breathe without
   // moving a danger ring or spending a second of a player's immunity.
   lines=0
   saying=0
   sentence=0
   private ringed=false
   story?:'before'|'after'
   constructor(readonly r:Run){}
   get song(){return this.r.journal.flags.has('songGate')}
   get awake(){return this.r.journal.flags.has('jan')}
   get inside(){return this.phase!=='watch'&&this.phase!=='friend'}
   get battling(){return this.inside&&this.phase!=='before'&&this.phase!=='after'&&!this.awake}
   get f(){return clamp(this.age/this.span)}
   get inTune(){
      const {journal,hero,book}=this.r
      const gate=book.get('songGate').at
      return journal.completed===7&&Math.abs(hero.p.y-gate.y)<1.979&&separation(hero.p,gate)<4.363
   }
   reset(){
      this.story=undefined
      this.hp=this.awake?0:3
      this.stride=this.age=0
      this.impact=this.bloom=this.picked=this.phraseAt=-9
      this.p.copy(this.awake?shelter:centre)
      this.yaw=this.awake?2.017:Math.PI
      this.phase=this.awake?'friend':'watch'
      this.ringed=false
   }
   private change(phase:Phase,seconds=1){
      this.age=0
      this.span=seconds
      this.phase=phase
   }
   private bound(point:V){
      const dx=point.x-ring.x,dz=point.z+ring.n
      const d=Math.hypot(dx,dz)
      // The warning must cover a stationary player even at the kerb.
      // Leave a little overlap for the capsule at the outside of the ring.
      const limit=ring.r-dangerRadius+.241
      if(d>limit){
         point.x=ring.x+dx*limit/d
         point.z=-ring.n+dz*limit/d
      }
      point.y=ring.y
   }
   private talk(key:'before'|'after'){
      this.change(key)
      this.saying=this.lines=this.sentence=0
      this.story=key
      this.yaw=tau(this.r.hero.p,this.p)
      this.r.chapter=this.r.sayFor=0
      this.r.hero.pace=this.r.hero.spin=this.r.hero.stride=0
      this.r.hero.guard=false
      this.r.hero.yaw=this.yaw+Math.PI
      this.r.hero.v.setScalar(0)
      this.r.hero.push.setScalar(0)
      this.r.trail.guide=this.p
   }
   // Also used by Skip. A skipped line is never a skipped encounter.
   proceed(){
      this.story=undefined
      if(this.phase==='before'){
         this.change('pace',2.18)
         this.r.cue('bossWake',this.p)
         this.r.speak('Step out of the gold circle, then jump on Jan’s leaves!',3.29)
      }else if(this.phase==='after'){
         this.r.journal.flags.add('memory')
         this.r.dirty=true
         this.change('friend')
         this.r.speak('A Heart Container! Jan saved it for you.',3.97)
         this.r.trail.guide=this.gift
      }
   }
   private land(){
      const {r}=this,h=r.hero
      this.p.copy(this.target)
      this.impact=r.t
      this.change('bow',2.837-.124*(3-this.hp))
      r.cue('bossLand',this.p)
      const impact=separation(h.p,this.p)<dangerRadius&&h.p.y<ring.y+.767
      if(impact&&h.guard){
         r.cue('block',h.p)
         h.immune=.48
         r.speak('The shield held! Jump on the leaves!',1.618)
      }else if(impact)r.hurt(this.p)
      if(!this.ringed&&!impact)r.speak('He’s bowing. Jump onto the leaves!',1.63)
      this.ringed=true
   }
   private remember(){
      const {r}=this,h=r.hero
      this.hp--
      this.phraseAt=r.t
      r.cue('bossHit',this.p,undefined,2-this.hp)
      h.leap('stomp',9.16)
      h.immune=1.243
      const out=this.out.subVectors(h.p,this.p).setY(0)
      if(out.lengthSq()<.001)out.set(Math.sin(this.yaw),0,Math.cos(this.yaw))
      out.normalize()
      h.push.copy(out).multiplyScalar(7.138)
      this.from.copy(this.p)
      if(this.hp){
         this.target.copy(this.p).addScaledVector(out,-2.593)
         this.target.lerp(centre,.23)
         this.bound(this.target)
         this.change('recall',1.14)
         r.speak(this.hp===2?'He heard us! Two phrases to go.':'Just the last three notes!',1.976)
      }else{
         r.journal.flags.add('jan')
         r.dirty=true
         this.bloom=r.t
         this.change('settle',2.419)
         this.target.copy(shelter)
         r.cue('bossDefeat',this.p)
         r.speak('Jan can hear the song again!',2.341)
      }
   }
   private separate(radius:number){
      const h=this.r.hero
      const delta=this.out.subVectors(h.p,this.p).setY(0)
      const d=delta.length()
      if(d>=radius)return
      if(d<.001)delta.set(Math.sin(this.yaw),0,Math.cos(this.yaw))
      delta.normalize().multiplyScalar(Math.min(.094,radius-d))
      this.r.floor.move(h.p,delta.x,delta.z)
   }
   private friend(){
      const {r}=this,{journal:j,hero:h}=r
      if(!j.flags.has('memory')){
         if(h.grounded&&palaceDistance(h.p.x,-h.p.z)<8.139)this.talk('after')
         return
      }
      if(this.p.distanceToSquared(h.p)<68){
         this.yaw+=clamp(wrap(tau(h.p,this.p)-this.yaw),-.021,.021)
         this.separate(1.386)
      }
      if(!j.flags.has('container')){
         if(Math.abs(h.p.y-this.gift.y)>.926||separation(h.p,this.gift)>1.279)return
         j.flags.add('container')
         j.hearts=j.maxHearts
         this.picked=r.t
         r.cue('heartContainer',h.p)
         r.speak(j.maxHearts+' hearts! Let’s carry the song to the little sprouts.',4.13)
         r.dirty=true
         this.r.trail.guide=r.book.get('keeper').at
      }else if(!j.flags.has('home')&&h.grounded&&r.book.get('keeper').at.distanceTo(h.p)<1.823){
         j.flags.add('home')
         j.checkpoint='keeper'
         j.hearts=j.maxHearts
         r.cue('checkpoint',r.book.get('keeper').at)
         r.cue('levelComplete',h.p)
         h.set(h.p,h.yaw)
         r.chapter=r.sayFor=0
         r.checkpointTime=r.t
         r.dirty=r.showEnd=true
      }
   }
   step(dt:number){
      const {r}=this,{hero:h}=r
      if(r.journal.completed<7||!this.song)return
      const hero=h.p
      this.age+=dt
      const f=this.f
      if(this.phase==='friend'){this.friend();return}
      if(this.phase==='watch'){
         if(h.grounded&&palaceDistance(hero.x,-hero.z)<6.163)this.talk('before')
         return
      }
      if(this.phase==='after'||this.phase==='before')return
      if(this.phase==='pace'){
         const rate=(1.52+(3-this.hp)*.298)*.85
         const gap=separation(hero,this.p)
         this.yaw+=clamp(wrap(tau(hero,this.p)-this.yaw),-dt*4.23,dt*4.23)
         if(gap>2.063){
            this.p.x+=rate*dt*Math.sin(this.yaw)
            this.p.z+=rate*dt*Math.cos(this.yaw)
            this.stride+=rate*dt*3.631
            this.bound(this.p)
         }
         if(f>=1){
            this.from.copy(this.p)
            this.target.copy(hero)
            this.bound(this.target)
            r.cue('bossAttack',this.p)
            this.change('warn',.984-.093*(3-this.hp))
         }
      }else if(this.phase==='warn'){
         this.yaw+=clamp(wrap(tau(this.target,this.p)-this.yaw),-dt*6.27,dt*6.27)
         if(f>=1){
            r.cue('boing',this.p)
            this.change('leap',.971-.044*(3-this.hp))
         }
      }else if(this.phase==='leap'){
         this.p.lerpVectors(this.from,this.target,f)
         this.p.y+=3.173*4*f*(1-f)
         if(this.p.y<hero.y+1.217&&f>.84)this.separate(1.196)
         if(f>=1)this.land()
         return
      }else if(this.phase==='bow'){
         const top=ring.y+leafHeight
         if(!h.grounded&&h.v.y<=0&&h.last.y>=top-.127&&hero.y<top+.054&&separation(hero,this.p)<1.239){
            this.remember()
            return
         }
         if(hero.y<top-.13)this.separate(1.274)
         if(f>=1&&hero.y<top-.141)this.change('pace',1.97-(3-this.hp)*.274)
         return
      }else if(this.phase==='recall'||this.phase==='settle'){
         this.p.lerpVectors(this.from,this.target,smooth(.114,.861,f))
         this.yaw+=clamp(wrap(tau(hero,this.p)-this.yaw),-dt*4.14,dt*4.14)
         if(this.phase==='settle'){
            if(f>=1&&h.grounded)this.talk('after')
         }else if(f>=1)this.change('pace',2.17-(3-this.hp)*.227)
      }
      if(hero.y<ring.y+2.1)this.separate(1.293)
   }
   objective():Aim{
      const p=this.r.hero.p,j=this.r.journal
      const goal=(id:string,hint:string)=>({at:this.r.book.get(id).at,hint})
      if(this.inside){
         if(this.phase==='bow')return {at:this.p,hint:'Jump onto Jan’s leaves!'}
         if(this.phase==='warn'||this.phase==='leap')return {at:this.p,hint:'Move out of the circle or shield!'}
         if(this.hp===0)return {at:this.p,hint:'Listen to Jan'}
         return {at:this.p,hint:'Watch for Jan’s leap'}
      }
      const t=avenue.near(p.x,-p.z)
      if(j.completed<7&&t.station>=26.68)return goal('light7','Light the last lantern')
      if(t.station<28.371)return {at:court(t.station+4.97),hint:'Descend the four terraces'}
      if(t.station<36.7&&!j.flags.has('rest')&&j.hearts<j.maxHearts)return goal('rest','Take a heart by the roses')
      if(!this.song)return goal('songGate',this.inTune?'Play the Song of Sprouting':'Follow the gems to the song gate')
      if(!j.flags.has('memory'))return {at:centre,hint:'Meet Jan in the Royal Garden'}
      if(!j.flags.has('container'))return {at:this.gift,hint:'Pick up the Heart Container'}
      if(!j.flags.has('home'))return goal('keeper','Visit the little sprouts')
      return {at:this.p,hint:'Explore Berry Island'}
   }
}
