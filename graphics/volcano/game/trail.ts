import {V,clamp,smooth,wrap} from '../../src/math'
import type {Orders} from '../../berry/game/player'
import type {Stop} from '../../berry/game/floor'
import {asks} from '../../berry/game/stall'
import {Blade} from '../../berry/game/blade'
import {RoseCage} from '../../berry/game/roses'
import {bearing} from '../stage/mountain'
import {flight,spanOf} from './flight'
import {ventReach,swingLength,type Boulder,type Place,type Slab} from './places'
import type {Run} from './run'

export const seals=['west','east','seal1','seal2','seal3']
export const crumbleAfter=.62,crumbleBack=3.4
export class Stone{
   readonly p:V
   readonly line:V
   readonly length:number
   readonly stop:Stop
   along=0
   rolling=0
   constructor(readonly def:Boulder){
      this.line=def.to.clone().sub(def.from).setY(0)
      this.length=this.line.length()
      this.line.normalize()
      this.p=def.from.clone()
      this.stop={x:0,z:0,radius:.72,bottom:0,top:0}
      this.set(0)
   }
   set(along:number){
      this.along=clamp(along,0,this.length)
      this.p.lerpVectors(this.def.from,this.def.to,this.along/this.length)
      Object.assign(this.stop,{x:this.p.x,z:this.p.z,bottom:this.p.y-.2,top:this.p.y+1.42})
   }
}

// Everything on the mountain that answers to Vooo's feet.
export class Trail{
   prize?:Place
   revealAge=0
   readonly ember=0
   ride?:{vent:Place;from:V;age:number;span:number}
   guide?:V
   opened=new Map<string,number>()
   readonly stones:Stone[]
   private hot=-8
   private left=true
   private seen=new Set<string>()
   // The thorn from the Banana Factory, for whoever has been there already,
   // and what only it can cut on this island.
   readonly blade:Blade
   readonly rose:RoseCage
   constructor(readonly r:Run){
      const {book,floor,journal}=r
      this.rose=new RoseCage(r,book.get('roseEmber'))
      this.blade=new Blade(r,{armed:()=>journal.carries('sword'),busy:()=>!!(this.ride||this.prize||r.jan?.story),marks:()=>r.sling.foes(),cuts:()=>this.rose.cuts(),slash:(m,at)=>r.sling.fell(m,at)})
      this.stones=book.stones.map(s=>new Stone(s))
      for(const s of this.stones){
         floor.loose.push(s.stop)
         if(journal.flags.has(s.def.plate))s.set(s.length)
      }
      for(const key of book.slabs)if(key.note){
         if(journal.flags.has(key.id))this.opened.set(key.id,-8)
         this.drift(key,0)
         floor.add({x:key.x,z:-key.n,radius:key.w-.16,bottom:11,get top(){return key.y-.048}})
      }
      for(const o of book.places){
         // Whoever has lit the lantern beyond a gate must be able to go back.
         if(o.kind==='gate'&&o.needs&&journal.completed>o.area)journal.flags.add(o.id)
         if(this.unlocked(o))this.opened.set(o.id,-8)
         const {x,y,z}=o.at
         if(o.kind==='chest'){
            floor.add({x,z,bottom:y-.18,top:y+.61,radius:.28})
            if(this.unlocked(o))r.coins+=this.gold(o)
         }
         if(o.kind==='bell')floor.add({x,z,bottom:y-.2,top:y+(o.id==='lowDrum'?1.06:2.54),radius:o.id==='lowDrum'?.65:.468})
         if(o.kind==='tablet')floor.add({x,z,bottom:y-.15,top:y+2.27,radius:.596})
         if(o.kind==='home')floor.add({x,z,bottom:y-.15,top:y+1.1,radius:.95})
         if(o.kind==='gate'){
            const a=o.angle??0
            for(let i=-13;i<=13;i++)floor.add({x:x+Math.cos(a)*i*.234,z:z-Math.sin(a)*i*.234,
               bottom:y-.6,top:y+5,radius:.148,when:()=>!this.unlocked(o)})
         }
      }
   }
   gold(o:{id:string}){return ({jam:30,cellar:15,coffer:10,hoard:25,drift:20} as Record<string,number>)[o.id]??0}
   unlocked(o:Place){return this.r.journal.flags.has(o.id)}
   ready(o:Place){return (o.needs??[]).every(id=>this.r.journal.flags.has(id))}
   unlock(o:Place){
      this.opened.set(o.id,this.r.t)
      this.r.journal.flags.add(o.id);this.r.dirty=true
   }
   reset(){
      this.ride=undefined;this.prize=undefined;this.revealAge=0
      this.left=true
      this.blade.reset()
      for(const s of this.stones)if(!this.r.journal.flags.has(s.def.plate))s.set(0)
      for(const s of this.r.book.slabs){s.touched=-1;s.gone=false}
   }
   once(key:string,message:string,time=4.1){
      if(this.seen.has(key))return
      this.seen.add(key)
      this.r.speak(message,time,key)
   }
   nextKey(){
      return this.r.book.slabs.find(s=>s.note&&!this.r.journal.flags.has(s.id))
   }
   private playKey(key:Slab){
      const r=this.r
      if(r.journal.flags.has(key.id))return
      const next=this.nextKey()
      if(next!==key){
         this.once(key.id+'wait','Listen for the bright key first. It will lift you up!')
         return
      }
      this.opened.set(key.id,r.t)
      r.journal.flags.add(key.id);r.dirty=true
      const i=key.note!.rank
      r.cue(i===3?'thud':'bellRing',key.home,[69,72,45][i-1])
      r.cue('ignite',key.home)
      if(i===3)r.cue('silverNote',key.home,undefined,2)
      const after=this.nextKey()
      r.speak(['One! Let it lift you to the next key.','Two! One big note left…','RUMBLE! The high vent is blowing. Hop down by the heart.'][i-1],i===3?5.1:2.83)
      this.guide=after?.home??r.book.slabs.find(s=>s.id==='bellStep')!.home
   }
   // Rafts and hooks follow the clock. A crumbling slab answers a footstep.
   private drift(s:Slab,t:number){
      const {x,n,y}=s
      if(s.note){
         const at=this.opened.get(s.id)
         const age=at===undefined?-1:t-at
         const lift=smooth(.13,.98,age)
         s.y=s.home.y+s.note.rise*lift-.114*Math.sin(Math.PI*smooth(0,.31,age))
      }
      if(s.sway){
         const k=Math.sin(t*s.rate+s.phase)
         s.x=s.home.x+s.sway[0]*k;s.n=-s.home.z+s.sway[1]*k
         if(s.kind==='swing'){
            const reach=Math.hypot(...s.sway)*k
            s.y=s.home.y+swingLength-Math.sqrt(swingLength**2-reach*reach)
         }else s.y=s.home.y+.035*Math.sin(t*1.7+s.phase)
      }
      if(s.kind==='crumble'&&s.touched>=0){
         const age=t-s.touched
         if(!s.gone&&age>crumbleAfter){s.gone=true;this.r.cue('crumble',new V(s.x,s.y,-s.n))}
         if(age>crumbleBack){s.gone=false;s.touched=-1}
      }
      s.dx=s.x-x;s.dn=s.n-n;s.dy=s.y-y
   }
   private carry(){
      const r=this.r,h=r.hero
      const under=h.grounded&&!this.ride?r.floor.under(h.p.x,h.p.z,h.p.y,.09):undefined
      const riding=under&&Math.abs(under.y-h.p.y)<.12?under:undefined
      for(const s of r.book.slabs)this.drift(s,r.t)
      if(!riding)return
      if(riding.note)this.playKey(riding)
      if(riding.kind==='crumble'&&riding.touched<0){riding.touched=r.t;r.cue('tick',h.p)}
      if(riding.gone)return
      if(riding.dx||riding.dn||riding.dy){
         if(riding.dx||riding.dn)r.floor.move(h.p,riding.dx,-riding.dn)
         h.p.y=Math.max(riding.y,h.p.y+riding.dy)
      }
   }
   private push(dt:number,orders:Orders){
      const r=this.r,h=r.hero
      for(const s of this.stones){
         s.rolling=Math.max(0,s.rolling-dt)
         const plate=r.book.get(s.def.plate)
         if(this.unlocked(plate)||!h.grounded||h.guard)continue
         const dx=s.p.x-h.p.x,dz=s.p.z-h.p.z,d=Math.hypot(dx,dz)
         if(d>1.02||Math.abs(h.p.y-s.p.y)>.5||Math.hypot(orders.east,orders.north)<.4)continue
         const face=(dx*Math.sin(h.yaw)+dz*Math.cos(h.yaw))/Math.max(.01,d)
         if(face<.6)continue
         const go=Math.sin(h.yaw)*s.line.x+Math.cos(h.yaw)*s.line.z
         if(Math.abs(go)<.42){this.once('groove','It only rolls along the groove.',2.6);continue}
         const before=s.along
         s.set(s.along+Math.sign(go)*1.25*dt)
         if(s.along!==before){
            // Settle square behind the stone instead of slipping off its side.
            const way=Math.sign(go),side=dx*s.line.z-dz*s.line.x
            const ease=side*(1-Math.exp(-dt*7))
            r.floor.move(h.p,s.line.z*ease+s.line.x*way*.002,-s.line.x*ease+s.line.z*way*.002)
            if(!s.rolling)r.cue('grind',s.p)
            s.rolling=Math.max(s.rolling,.34)
         }
         if(s.along>=s.length-.02){s.set(s.length);r.cue('thud',s.p);this.press(plate)}
      }
   }
   private press(o:Place){
      const r=this.r
      this.unlock(o)
      r.cue(seals.includes(o.id)?'bellRing':'gate',o.at,undefined,seals.includes(o.id)?[0,1,0,1,2][seals.indexOf(o.id)]:undefined)
      const gate=r.book.places.find(g=>g.kind==='gate'&&g.needs?.includes(o.id))
      if(gate?.needs){
         const left=gate.needs.filter(id=>!r.journal.flags.has(id)).length
         if(!left&&!this.unlocked(gate)){
            this.unlock(gate);r.cue('gate',gate.at)
            r.speak(gate.id==='smelter'?'Both seals! The Smelter Gate is rising.':'All three! The Crucible Gate is open.',5)
         }else if(left)r.speak(gate.needs.length===2?o.text:left===1?'Two of three. One seal to go!':'One of three. Two tunnels left.',4.4)
      }else r.speak(o.text,4.6)
      if(o.id==='valve1')this.guide=r.book.get('steam2').at
      if(o.id==='bellows')this.guide=r.book.get('flue').at
   }
   ring(o:Place){
      if(this.unlocked(o))return
      const r=this.r
      if(!this.ready(o)){
         r.cue('thud',o.at)
         r.speak('Hear that little sound? Both bells need to ring before the drum can call the ferry.')
         return
      }
      this.unlock(o)
      const drum=o.id==='lowDrum',a=o.id==='sunBell'
      r.cue(drum?'thud':'bellRing',o.at,drum?45:a?69:72)
      if(drum)r.cue('silverNote',o.at,undefined,2)
      r.speak(o.text,4.36)
      this.guide=r.book.get(drum?'basket':a?'updraft':'tailwind').at
   }
   pass(o:Place,distance:number,dy:number){
      const r=this.r,h=r.hero
      if(o.kind==='stall')r.stall.notice(distance)
      if(o.kind==='bell'&&!this.unlocked(o)&&Math.abs(dy)<1.1){
         const face=(o.at.x-h.p.x)*Math.sin(h.yaw)+(o.at.z-h.p.z)*Math.cos(h.yaw)
         if(h.striking&&distance<1.79&&face>.22*distance)this.ring(o)
         else if(distance<3.69&&this.ready(o))this.once(o.id+'knock',o.id==='lowDrum'?'Give the drum one good bonk!':'Try a shield bonk on the bell. You can also ring it by hand.',3.4)
      }
      if(o.kind==='tablet'&&distance<3.7&&!r.journal.flags.has('ember'))this.once('hear','An Echo Tablet! The mountain wrote its beat down.',4.4)
      else if(o.kind==='gate'&&!this.unlocked(o)&&distance<2.6&&dy<2.7)this.once(o.id,o.text)
      else if(o.kind==='switch'&&!this.unlocked(o)&&h.grounded&&dy<.33&&dy>-.231&&distance<.86){
         if(this.stones.some(s=>s.def.plate===o.id)){this.once('light','Vooo is too light for this one. It needs the stone.',3.4);return}
         this.press(o)
      }else if(o.kind==='vent'&&!o.asks){
         if(!this.ready(o)){
            if(distance<2.6)this.once(o.id+'asleep',o.id==='steam3'?'Hear the knocking? Find the three brass keys in the side tunnel.':o.id==='updraft'?'Knock on the Sun Bell to start this vent.':o.id==='flue'?'The great flue is asleep. Work the bellows plate!':'No steam. There must be a valve near here.')
            return
         }
         if(distance<3.4&&Math.abs(dy)<1.2)this.once(o.id,o.text)
         if(distance<ventReach&&dy<.86&&dy>-.31&&h.v.y<=.07&&!this.ride&&this.left&&r.t-this.hot>.9)this.lift(o)
      }
   }
   canRide(o:Place){return o.kind==='vent'&&this.r.journal.completed>=o.area&&this.ready(o)}
   lift(o:Place){
      const h=this.r.hero
      this.ride={vent:o,from:h.p.clone(),age:0,span:spanOf(o)}
      this.hot=this.r.t
      this.left=false
      this.guide=o.target
      if(o.ferry){
         this.r.cue('bellRing',o.at,57)
         h.v.setScalar(0)
         h.guard=false;h.grounded=true;h.pace=h.stride=0
         return
      }
      this.r.cue('ignite',o.at)
      h.guard=false
      h.leap('spring',11.8)
   }
   private float(dt:number){
      const lift=this.ride!,h=this.r.hero,to=lift.vent.target!
      lift.age+=dt
      const f=clamp(lift.age/lift.span)
      h.last.copy(h.p)
      flight(h.p,lift.from,lift.vent,f)
      h.v.subVectors(h.p,h.last).multiplyScalar(1/dt)
      h.immune=.68;h.air+=dt;h.liftAge+=dt;h.stride=0;h.pace*=.907
      if(lift.vent.ferry){h.air=0;h.grounded=true;h.v.setScalar(0)}
      h.yaw+=wrap(Math.atan2(to.x-lift.from.x,to.z-lift.from.z)-h.yaw)*(1-Math.exp(-dt*9.4))
      if(f>=1){
         if(lift.vent.ferry){
            h.set(to,h.yaw)
            h.immune=.82
            this.r.cue('bellRing',to,64)
         }else h.v.set(0,-2.07,0)
         h.safe.copy(to)
         this.hot=this.r.t
         this.ride=undefined
      }
   }
   stepOrders(dt:number,orders:Orders){
      this.carry()
      this.blade.step(dt,orders);this.rose.step(dt)
      this.r.sling.step(dt,orders)
      this.r.glide.step(dt,orders)
      if(this.ride)this.float(dt)
      else{
         this.push(dt,orders)
         this.r.hero.step(dt,orders,true)
         if(!this.left)this.left=!this.r.book.places.some(o=>o.kind==='vent'&&!o.asks&&Math.hypot(o.at.x-this.r.hero.p.x,o.at.z-this.r.hero.p.z)<ventReach+.3)
      }
   }
   interact(o:Place){
      const r=this.r
      if(o.kind==='bell')this.ring(o)
      if(o.kind==='sign')r.speak(o.text,4.6,o.id)
      if(o.kind==='stall')r.trading=true
      if(o.id==='songGate'&&r.jan.inTune&&!r.jan.song)r.teaching=true
      if(o.kind==='tablet'){this.unlock(o);r.teaching=true}
      if(o.kind==='vent'&&o.asks&&this.canRide(o)&&r.hero.grounded&&!this.ride)this.lift(o)
      if(o.kind==='chest'&&!this.unlocked(o)&&!this.rose.keeps(o)){
         this.unlock(o)
         this.prize=o;this.revealAge=0
         r.cue('chestOpen',o.at)
         const gold=this.gold(o)
         if(this.rose.open(o))return
         if(gold){r.coins+=gold;r.speak('Treasure! '+gold+' gems tucked away in the chest.')}
         else{
            const j=r.journal
            j.hearts=Math.min(j.maxHearts,j.hearts+1)
            r.cue('heart',o.at)
            r.speak(j.hearts===j.maxHearts?'Every heart is full!':'One heart back!')
         }
      }
   }
   prompt(o?:Place){
      if(!o||this.ride)return ''
      if(o.kind==='stall')return asks
      if(o.kind==='bell'&&!this.unlocked(o))return o.id==='lowDrum'?'Beat drum':'Ring bell'
      if(o.id==='songGate'&&this.r.jan.inTune&&!this.r.jan.song)return 'Play song'
      if(o.kind==='tablet')return this.r.journal.flags.has('ember')?'Play song':'Echo Tablet'
      if(o.kind==='vent'&&o.asks&&this.canRide(o)&&this.r.hero.grounded)return o.text
      if(o.kind==='sign'&&this.r.sayFor===0)return 'Read'
      if(o.kind==='chest'&&!this.unlocked(o)&&!this.rose.keeps(o))return 'Open chest'
      return ''
   }
   // Used by the camera and the hints: how far round the halls Vooo is.
   turn(){return bearing(this.r.hero.p.x,-this.r.hero.p.z)}
}
