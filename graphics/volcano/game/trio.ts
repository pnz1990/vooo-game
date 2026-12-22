import {V,TAU,clamp,mix,wrap} from '../../src/math'
import {ring} from '../stage/mountain'
import type {Aim,Run} from './run'

type Phase='watch'|'before'|'pace'|'warn'|'leap'|'bow'|'recall'|'settle'|'after'|'friend'
const centre=new V(ring.x,ring.y,-ring.n)
const flat=(a:V,b:V)=>Math.hypot(a.x-b.x,a.z-b.z)
const toward=(a:V,b:V)=>Math.atan2(a.x-b.x,a.z-b.z)
export const dangerRadius=1.78
export const headHeight=.78
// Inside this the moat burns man-high until the gate has heard the song.
export const fence=14.3
export interface Sprinter {p:V;yaw:number;stride:number;speed:number}
export interface Pip {p:V;v:V;age:number;alive:boolean;back:boolean}

// Three berries run rings round the crater because they are afraid to stop.
// Only the one carrying the ember glows, and only that one leaps. The ring
// it aims at is fixed the moment it is drawn, exactly like Jan's.
export class Trio{
   readonly runners:Sprinter[]=[0,1,2].map(()=>({p:centre.clone(),yaw:0,stride:0,speed:0}))
   readonly target=centre.clone()
   readonly from=centre.clone()
   readonly gift=centre.clone().add(new V(-1.7,0,1.9))
   readonly seeds:Pip[]=[0,1,2].map(()=>({p:new V(),v:new V(),age:0,alive:false,back:false}))
   lit=0
   phase:Phase='watch'
   age=0
   span=1
   hp=3
   lap=0
   impact=-9
   bloom=-9
   phraseAt=-9
   picked=-9
   wave=-9
   lines=0
   saying=0
   sentence=0
   story?:'before'|'after'
   private spit=1
   private out=new V()
   private taught=false
   constructor(readonly r:Run){this.reset()}
   get p(){return this.runners[this.lit].p}
   get yaw(){return this.runners[this.lit].yaw}
   set yaw(a:number){this.runners[this.lit].yaw=a}
   get song(){return this.r.journal.flags.has('songGate')}
   get awake(){return this.r.journal.flags.has('trio')}
   get inside(){return this.phase!=='watch'&&this.phase!=='friend'}
   get battling(){return this.inside&&this.phase!=='before'&&this.phase!=='after'&&!this.awake}
   get f(){return clamp(this.age/this.span)}
   get inTune(){
      const {journal,hero,book}=this.r,gate=book.get('songGate').at
      return journal.completed>=5&&Math.abs(hero.p.y-gate.y)<2&&flat(hero.p,gate)<4.4
   }
   // How far past the wall of fire a point lies. A running double jump would
   // clear the lava anywhere on the rim, and leave the gate for decoration.
   past(x:number,n:number){return this.song?-1:fence-Math.hypot(x-ring.x,n-ring.n)}
   private scorch(){
      const {r}=this,h=r.hero
      if(Math.abs(this.past(h.p.x,-h.p.z))>.03||Math.abs(h.p.y-ring.y)>4||h.immune>0)return
      r.hurt(centre)
      r.cue('fizzle',h.p)
      r.trail.once('fence','Too hot and too high to jump! The gate must know how to calm it.',4.6)
   }
   // Where a runner belongs in the formation: evenly spread, then in single
   // file, then shoulder to shoulder.
   private slot(i:number,out:V){
      const spread=[TAU/3,.62,.13][3-this.hp]??TAU/3
      const a=this.lap+i*spread,r=[6.1,5.5,5][3-this.hp]??6.1
      const lane=r+(this.hp===1?(i-1)*1.12:0)
      return out.set(ring.x+Math.sin(a)*lane,ring.y,-ring.n+Math.cos(a)*lane)
   }
   private rest(i:number,out:V){
      const a=2.35+i*.36
      return out.set(ring.x+Math.sin(a)*3.4,ring.y,-ring.n+Math.cos(a)*3.4)
   }
   reset(){
      this.story=undefined
      this.hp=this.awake?0:3
      this.age=0;this.lit=this.awake?1:0
      this.lap=.4
      this.impact=this.bloom=this.phraseAt=this.picked=this.wave=-9
      this.phase=this.awake?'friend':'watch'
      this.spit=1
      this.seeds.forEach(s=>s.alive=false)
      this.runners.forEach((m,i)=>{
         if(this.awake)this.rest(i,m.p);else this.slot(i,m.p)
         m.yaw=this.awake?-Math.PI/2:0
      })
   }
   private change(phase:Phase,seconds=1){this.phase=phase;this.age=0;this.span=seconds}
   private bound(p:V,limit=ring.r-dangerRadius+.24){
      const dx=p.x-ring.x,dz=p.z+ring.n,d=Math.hypot(dx,dz)
      if(d>limit){p.x=ring.x+dx*limit/d;p.z=-ring.n+dz*limit/d}
      p.y=ring.y
   }
   private talk(key:'before'|'after'){
      const {r}=this,h=r.hero
      this.change(key)
      this.lines=this.saying=this.sentence=0
      this.story=key
      this.yaw=toward(h.p,this.p)
      this.seeds.forEach(s=>s.alive=false)
      r.chapter=r.sayFor=0
      h.pace=h.spin=h.stride=0;h.guard=false
      h.yaw=this.yaw+Math.PI
      h.v.setScalar(0);h.push.setScalar(0)
      r.trail.guide=this.p
   }
   // Also used by Skip. A skipped line is never a skipped encounter.
   proceed(){
      const {r}=this
      this.story=undefined
      if(this.phase==='before'){
         this.change('pace',3.1)
         this.spit=1.9
         r.cue('bossWake',this.p)
         r.speak('Watch the glowing one! Dodge its leap, then jump on it.',3.6)
      }else if(this.phase==='after'){
         r.journal.flags.add('memory');r.dirty=true
         this.change('friend')
         r.speak('A Heart Container! The Triplets kept it warm for you.',4)
         r.trail.guide=this.gift
      }
   }
   private volley(dt:number){
      const {r}=this,h=r.hero
      this.spit-=dt
      if(this.phase==='pace'&&this.spit<=0&&this.age<this.span-.5){
         const s=this.seeds.find(s=>!s.alive)
         if(s){
            const from=this.p
            s.p.copy(from).setY(ring.y+.46)
            s.v.subVectors(h.p,from).setY(0).normalize().multiplyScalar(5.6)
            s.p.addScaledVector(s.v,.09)
            s.age=0;s.alive=true;s.back=false
            r.cue('spit',s.p)
         }
         this.spit=this.hp===3?1.7:1.25
      }
      for(const s of this.seeds){
         if(!s.alive)continue
         s.age+=dt
         s.p.addScaledVector(s.v,dt)
         if(s.age>2.8||Math.hypot(s.p.x-ring.x,s.p.z+ring.n)>ring.r+.6){s.alive=false;continue}
         if(s.back){
            // Its own seed trips the runner up, wherever it has got to.
            s.v.subVectors(this.p,s.p).setY(0).normalize().multiplyScalar(10.5)
            if(flat(s.p,this.p)<.6){
               s.alive=false
               if(this.phase==='pace'||this.phase==='warn'){
                  this.change('bow',2.9)
                  r.cue('bossLand',this.p)
                  r.speak('Tripped! Jump on it now!',1.8)
               }
            }
         }else if(flat(s.p,h.p)<(h.guard?.8:.4)&&h.p.y<ring.y+.62&&h.p.y>ring.y-.4){
            const facing=-(s.v.x*Math.sin(h.yaw)+s.v.z*Math.cos(h.yaw))
            if(h.guard&&facing>-.4){s.back=true;s.age=0;r.cue('block',s.p)}
            else{s.alive=false;r.hurt(s.p)}
         }
      }
   }
   private land(){
      const {r}=this,h=r.hero
      this.p.copy(this.target)
      this.impact=r.t
      this.change('bow',2.8-.15*(3-this.hp))
      r.cue('bossLand',this.p)
      if(this.hp<3){this.wave=r.t;r.cue('shockwave',this.p)}
      const hit=flat(h.p,this.p)<dangerRadius&&h.p.y<ring.y+.72
      if(hit&&h.guard){
         r.cue('block',h.p);h.immune=.48
         r.speak('The shield held! Jump on it!',1.6)
      }else if(hit)r.hurt(this.p)
      if(!this.taught&&!hit)r.speak('It’s out of breath. Jump on it!',1.7)
      this.taught=true
   }
   private ripple(){
      const {r}=this,h=r.hero,age=r.t-this.wave
      if(age<.06||age>1.02||!h.grounded||h.immune>0)return
      if(Math.abs(flat(h.p,this.target)-(.6+5.2*age))<.27&&h.p.y<ring.y+.3){
         if(h.guard){r.cue('block',h.p);h.immune=.5}
         else r.hurt(this.target)
      }
   }
   private remember(){
      const {r}=this,h=r.hero
      this.hp--
      this.phraseAt=r.t
      r.cue('bossHit',this.p,undefined,2-this.hp)
      h.leap('stomp',9.16)
      h.immune=1.25
      const out=this.out.subVectors(h.p,centre).setY(0)
      if(out.lengthSq()<.01)out.set(1,0,0)
      h.push.copy(out.normalize()).multiplyScalar(-4.6)
      this.from.copy(this.p)
      if(this.hp){
         this.change('recall',1.3)
         r.speak(this.hp===2?'It remembers! Two phrases to go.':'Just the last three notes!',2)
      }else{
         r.journal.flags.add('trio');r.dirty=true
         this.bloom=r.t
         this.change('settle',2.5)
         r.cue('bossDefeat',this.p)
         r.speak('They’re slowing down. They can hear the beat!',2.4)
      }
   }
   private separate(p:V,radius:number){
      const h=this.r.hero,delta=this.out.subVectors(h.p,p).setY(0),d=delta.length()
      if(d>=radius)return
      if(d<.001)delta.set(1,0,0)
      delta.normalize().multiplyScalar(Math.min(.094,radius-d))
      this.r.floor.move(h.p,delta.x,delta.z)
   }
   private jog(dt:number,rate:number,skip=-1){
      this.lap+=rate*dt
      this.runners.forEach((m,i)=>{
         if(i===skip)return
         const goal=this.slot(i,this.out),d=flat(goal,m.p),s=Math.min(d,dt*Math.max(4.4,rate*8.4))
         m.speed=s/dt
         m.stride+=s*3.1
         if(d<.0001)return
         const a=toward(goal,m.p)
         m.p.x+=Math.sin(a)*s;m.p.z+=Math.cos(a)*s;m.p.y=ring.y
         m.yaw+=clamp(wrap(a-m.yaw),-dt*11,dt*11)
      })
   }
   private friend(dt:number){
      const {r}=this,{journal:j,hero:h}=r
      if(!j.flags.has('memory')){
         if(h.grounded&&flat(h.p,centre)<ring.r)this.talk('after')
         return
      }
      for(const m of this.runners){
         m.yaw+=clamp(wrap(toward(h.p,m.p)-m.yaw),-dt*2.4,dt*2.4)
         if(Math.abs(h.p.y-ring.y)<1)this.separate(m.p,.62)
      }
      const drum=r.book.get('drum').at
      if(!j.flags.has('container')){
         if(Math.abs(h.p.y-this.gift.y)>.95||flat(h.p,this.gift)>1.25)return
         j.flags.add('container')
         j.hearts=j.maxHearts
         this.picked=r.t
         r.cue('heartContainer',h.p)
         r.speak(j.maxHearts+' hearts! Now let’s start the mountain’s drum.',4.1)
         r.dirty=true
         r.trail.guide=drum
      }else if(!j.flags.has('home')&&h.grounded&&drum.distanceTo(h.p)<1.9){
         j.flags.add('home')
         j.checkpoint='drum'
         j.hearts=j.maxHearts
         r.cue('checkpoint',drum);r.cue('levelComplete',h.p)
         h.set(h.p,h.yaw)
         r.chapter=r.sayFor=0
         r.checkpointTime=r.t
         r.dirty=r.showEnd=true
      }
   }
   step(dt:number){
      const {r}=this,h=r.hero,hero=h.p
      if(!this.song)this.scorch()
      if(r.journal.completed<5)return
      this.age+=dt
      if(this.phase==='friend'){this.friend(dt);return}
      if(this.phase==='watch'){
         this.jog(dt,.8)
         if(this.song&&h.grounded&&flat(hero,centre)<ring.r-.5&&Math.abs(hero.y-ring.y)<.5)this.talk('before')
         return
      }
      if(this.phase==='before'||this.phase==='after')return
      const f=this.f,fury=3-this.hp,lead=this.runners[this.lit]
      this.volley(dt)
      this.ripple()
      if(this.phase==='pace'){
         this.jog(dt,.83+.17*fury)
         if(f>=1){
            this.from.copy(this.p)
            this.target.copy(hero);this.bound(this.target)
            lead.speed=0
            r.cue('bossAttack',this.p);r.cue('zoomRev',this.p)
            this.change('warn',1-.09*fury)
         }
      }else if(this.phase==='warn'){
         this.jog(dt,.5,this.lit)
         lead.yaw+=clamp(wrap(toward(this.target,lead.p)-lead.yaw),-dt*8,dt*8)
         lead.stride+=dt*21
         if(f>=1){r.cue('zoomGo',this.p);this.change('leap',.95-.05*fury)}
      }else if(this.phase==='leap'){
         this.jog(dt,.5,this.lit)
         lead.p.lerpVectors(this.from,this.target,f)
         lead.p.y=ring.y+2.9*4*f*(1-f)
         if(f>=1)this.land()
      }else if(this.phase==='bow'){
         this.jog(dt,.42,this.lit)
         const top=ring.y+headHeight
         if(!h.grounded&&h.v.y<=0&&h.last.y>=top-.13&&hero.y<top+.06&&flat(hero,lead.p)<1.02){this.remember();return}
         if(hero.y<top-.13)this.separate(lead.p,.74)
         if(f>=1&&hero.y<top-.14){this.change('pace',2.5-.3*fury);this.spit=.8}
      }else if(this.phase==='recall'){
         this.jog(dt,.9,this.lit)
         lead.stride+=dt*8
         if(f>=1){
            // The ember is passed on. A different berry glows each time.
            this.lit=(this.lit+1)%3
            this.change('pace',2.7-.25*fury);this.spit=1.1
         }
      }else if(this.phase==='settle'){
         this.runners.forEach((m,i)=>{
            const goal=this.rest(i,this.out),d=flat(goal,m.p),s=Math.min(d,dt*mix(4.6,1.4,f))
            if(d>.02){
               const a=toward(goal,m.p)
               m.p.x+=Math.sin(a)*s;m.p.z+=Math.cos(a)*s
               m.stride+=s*3.1
               m.yaw+=clamp(wrap(a-m.yaw),-dt*9,dt*9)
            }else m.yaw+=clamp(wrap(toward(hero,m.p)-m.yaw),-dt*5,dt*5)
         })
         if(f>=1&&h.grounded){this.lit=1;this.talk('after')}
         return
      }
      // The runners are hot. Touching one costs a heart unless the shield
      // or a good jump is in the way.
      for(const [i,m] of this.runners.entries()){
         if(i===this.lit&&(this.phase==='bow'||this.phase==='recall'))continue
         if(m.p.y>ring.y+.5||hero.y>m.p.y+.62||flat(hero,m.p)>.6)continue
         // Still winded: harmless until it is back in the ring with the others.
         if(flat(this.slot(i,this.out),m.p)>1.2)continue
         const front=(m.p.x-hero.x)*Math.sin(h.yaw)+(m.p.z-hero.z)*Math.cos(h.yaw)
         if(h.guard&&front>0){
            if(!h.immune){h.push.subVectors(hero,m.p).setY(0).normalize().multiplyScalar(4.4);h.immune=.5;r.cue('block',hero)}
         }else r.hurt(m.p)
      }
   }
   glow(t:number){return this.awake?.35:this.phase==='warn'?1+.5*Math.sin(t*31):this.phase==='bow'?.6+.2*Math.sin(t*9):.9}
   objective():Aim{
      const {r}=this,j=r.journal,goal=(id:string,hint:string)=>({at:r.book.get(id).at,hint})
      if(this.inside){
         if(this.phase==='bow')return {at:this.p,hint:'Jump on the glowing Triplet!'}
         if(this.phase==='warn'||this.phase==='leap')return {at:this.p,hint:'Move out of the circle or shield!'}
         if(this.hp===0)return {at:this.p,hint:'Listen to the Triplets'}
         return {at:this.p,hint:'Watch the one that glows'}
      }
      if(!this.song)return goal('songGate',this.inTune?'Play the Ember Call':'Find the singing gate')
      if(!j.flags.has('memory'))return {at:centre,hint:'Meet the Triplets in the crater'}
      if(!j.flags.has('container'))return {at:this.gift,hint:'Pick up the Heart Container'}
      if(!j.flags.has('home'))return goal('drum','Start the mountain’s drum')
      if(!j.inventory.has('star3'))return goal('down5','A Star Seed is hidden on the crater rim')
      return goal('down5','Explore Strawblaze Volcano')
   }
}
