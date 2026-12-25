import {roundsOf} from '../../src/gameplay/girth'
import {Switchboard} from '../../src/gameplay/switches'
import {flight} from './flight'
import {V,clamp,smooth,wrap} from '../../src/math'
import type {Run} from './run'
import type {Place} from './places'
import type {Orders} from '../../src/gameplay/player'
import {Pea} from './seeds'
import {asks} from '../../src/gameplay/stall'
import {Blade} from '../../src/gameplay/blade'
import {RoseCage} from '../../src/gameplay/roses'

export class Trail extends Switchboard<Run>{
  readonly peas:Pea[]=[]
  prize?:Place
  revealAge=0
  ember=0
  ride?:{id:string;reverse:boolean;from:V;flower:V;to:V;age:number;span:number}
  guide?:V
  hot=-8
  gateTime=Infinity
  // The thorn from the Banana Factory, for whoever has been there already,
  // and what only it can cut on this island.
  readonly blade:Blade
  readonly rose:RoseCage
  constructor(r:Run){
    super(r,4.11)
    this.rose=new RoseCage(r,r.book.get('roseGarden'))
    this.blade=new Blade(r,{armed:()=>r.journal.carries('sword'),busy:()=>!!(this.ride||this.prize||r.jan?.story),marks:()=>r.sling.foes(),cuts:()=>this.rose.cuts(),slash:(m,at)=>r.sling.fell(m,at)})
    if(r.journal.completed>=6)this.gateTime=-8
    for(const e of r.enemies)if(e.def.kind==='pod')this.peas.push(new Pea(e))
    for(const o of r.book.places){
       this.restore(o)
       const {x,y,z}=o.at
       if(o.kind==='chest'||o.kind==='brazier'){
          // Nobody stands in a fire: up there it goes on as far as he can jump.
          if(o.kind==='brazier')r.floor.add({x,z,bottom:y-.18,top:y+2.9,radius:.28,smallProp:true})
          for(const b of roundsOf(o))r.floor.add(b.opened?{...b,when:()=>this.unlocked(o)}:b)
          if(o.kind==='chest'&&r.journal.flags.has(o.id))r.coins+=this.gold(o)
       }
       if(o.kind==='tablet')r.floor.add({x,z,bottom:y-.15,top:y+2.27,radius:.596})
       if(o.kind==='web'||o.kind==='gate'||o.kind==='brambles'){
          for(let i=-12;i<=12;i++)r.floor.add({x:x+i*.234,z,bottom:y-.51,top:y+4.12,
             radius:.148,when:()=>!this.unlocked(o)})
       }
    }
  }
  gold(o:Place){return o.id==='treasury'?20:o.id==='bounty'?15:0}
  override unlocked(o:{id:string}){return this.r.journal.flags.has(o.id==='vault'?'cloud':o.id)}
  reset(){
     this.ride=undefined
     this.prize=undefined
     this.revealAge=0
     this.ember=0
     this.blade.reset()
     for(const p of this.peas){p.alive=false;p.wind=0;p.time=.691}
  }
  pass(o:Place,dist:number,dy:number){
    const r=this.r,h=r.hero
    if(o.kind==='stall')r.stall.notice(dist)
    else if(o.kind==='tablet'&&dist<3.74&&r.journal.completed>=3&&!r.journal.flags.has('sprout')){
       this.once('hear','An Echo Tablet! Let’s listen for the island’s song.',4.4)
    }else if(o.kind==='brambles'&&!this.unlocked(o)&&dist<1.87){
       this.once('thorns',o.text,4.65)
    }else if(o.kind==='web'&&Math.abs(h.p.x-o.at.x)<2.91&&Math.abs(h.p.z-o.at.z)<.792&&dy<3.67&&!this.unlocked(o)){
       if(this.ember>0){
          this.unlock(o);r.cue('webBurn',o.at)
       }else this.once(o.id,'Brush the brazier outside to carry an ember.')
    }else if(o.kind==='brazier'){
        if(r.journal.flags.has('veil1')&&r.journal.flags.has('veil2'))return
        if(dist<1.261&&Math.abs(dy)<1.24){
           if(this.ember<=0){
              r.cue('ignite',o.at)
              r.speak('An ember! Run through both webs while it burns.',3.811)
           }
           this.ember=12
        }else if(dist<2.58&&this.ember<=0&&r.hintId!=='shield')this.once(o.id,o.text)
    }else if(o.id==='garden'&&this.unlocked(o)&&dist<4.89&&this.gateTime>r.t){
        // Let a returning player see both lights before the doors part.
        this.gateTime=r.t
        r.cue('gate',o.at)
    }else if(o.kind==='gate'&&!this.unlocked(o)&&dy<2.7&&dist<2.47){
        this.once(o.id,o.text)
    }else if(o.kind==='switch'&&r.journal.completed>=o.area&&!this.unlocked(o)&&h.grounded&&dy<.33&&dy>-.231&&dist<.856){
        if(o.id==='sun'||o.id==='moon'){
           if(!r.journal.flags.has('wind4'))return
           this.unlock(o)
           const both=this.remaining(['sun','moon'])===0
           r.cue('bellRing',o.at,undefined,both?2:o.id==='sun'?0:1)
           if(both){
              const gate=r.book.get('garden')
              this.unlock(gate)
              r.speak('Listen! Sun and moon, together. Let’s go to the Garden Gate!',5.64)
           }else r.speak(o.text,5.43)
           return
        }
        this.unlock(o);r.cue('gate',o.at)
        r.speak(o.text,5.73)
        if(o.id==='valve')this.guide=r.book.get('wind3').at
    }else if(o.id==='wind3'&&!this.canRide(o)&&dist<3.82){
        this.once('asleep','This flower is asleep. Find the seed switch on the shelf above the mushroom.')
    }else if(o.kind==='updraft'&&o.target&&!o.returnOf&&this.canRide(o)){
       if(dist<3.36&&Math.abs(dy)<1.17)this.once(o.id,o.text)
       if(dist<.94&&dy<.86&&dy>-.31&&h.v.y<=.07&&!this.ride&&r.t-this.hot>1.4&&(o.id==='wind4'||!r.journal.flags.has(this.rideKey(o)))){
          this.lift(o)
       }
    }
  }
  private rideKey(o:Place){return o.id==='wind1'?'cloud':o.id}
  canRide(o:Place){
     if(this.r.journal.completed<o.area)return false
     if(o.returnOf)return this.r.journal.flags.has(o.returnOf)
     if(o.id==='wind3')return this.r.journal.flags.has('valve')
     if(o.id==='wind2')return this.r.journal.flags.has('sprout')
     return true
  }
  lift(o:Place){
     const {hero:h}=this.r
     if(!o.returnOf&&o.id!=='wind1')this.unlock(o)
     const to=o.target!
     const up=to.y-h.p.y
     const span=o.id==='wind4'?2.24:o.id==='back4'?2.79:Math.max(1.42,.87+Math.abs(up)*.14)
     this.ride={id:o.id,reverse:!!o.returnOf,from:h.p.clone(),flower:o.at,to:to.clone(),age:0,span}
     this.hot=this.r.t
     this.guide=to
     h.guard=false
     h.leap('spring',11.76)
  }
  float(dt:number){
     const lift=this.ride!
     const h=this.r.hero
     lift.age+=dt
     const f=clamp(lift.age/lift.span)
     const {from,flower,to}=lift
     h.last.copy(h.p)
     if(lift.reverse){
        // Trace the same corridor in reverse. Ease the descent so the
        // final few metres slow to a stop above the flower's centre.
        flight(h.p,to,to,flower,1-smooth(0,1,f),lift.id==='back4'?3.641:undefined)
        h.p.lerp(from,1-smooth(0,.246,f))
     }else flight(h.p,from,flower,to,f,lift.id==='wind4'?3.641:undefined)
     this.r.floor.resolve(h.p,h.last)
     h.v.subVectors(h.p,h.last).multiplyScalar(1/dt)
     h.immune=.68;h.air+=dt;h.liftAge+=dt;h.stride=0;h.pace*=.907
     const turn=wrap(Math.atan2(to.x-from.x,to.z-from.z)-h.yaw)
     h.yaw+=turn*(1-Math.exp(-dt*9.4))
     if(f>=1){
        h.v.set(0,-2.07,0)
        this.ride=undefined
     }
  }
  stepOrders(dt:number,input:Orders){
    const r=this.r
    if(this.ember>0){
      this.ember=Math.max(0,this.ember-dt)
      if(!this.ember&&!r.journal.flags.has('veil2')){
         r.cue('fizzle',r.hero.p);r.speak('The ember cooled. The brazier is still alight.')
      }
    }
    this.blade.step(dt,input);this.rose.step(dt)
    r.sling.step(dt,input)
    r.glide.step(dt,input)
    if(this.ride)this.float(dt)
    else r.hero.step(dt,input,r.journal.flags.has('shield'))
    for(const pea of this.peas)pea.step(r,dt)
  }
  interact(o:Place){
    const r=this.r
    if(o.kind==='sign')r.speak(o.text,4.4,o.id)
    if(o.kind==='stall')r.trading=true
    if(o.id==='songGate'&&r.jan.inTune&&!r.jan.song)r.teaching=true
    if(o.kind==='tablet'&&r.journal.completed>=3&&r.journal.flags.has('melodica')){
       this.unlock(o)
       r.teaching=true
    }
    if(o.kind==='updraft'&&o.target&&this.canRide(o)&&r.hero.grounded&&!this.ride)this.lift(o)
    if(o.kind==='chest'&&r.journal.completed>=o.area&&!this.unlocked(o)&&!this.rose.keeps(o)){
       this.unlock(o)
       this.prize=o
       this.revealAge=0
       r.cue('chestOpen',o.at)
       this.rose.open(o)
       const gold=this.gold(o)
       if(gold){
          r.coins+=gold
          r.speak('Treasure! '+gold+' gems tucked away in the chest.')
       }
       if(o.id==='rest'){
          const j=r.journal
          j.hearts=Math.min(j.maxHearts,j.hearts+1)
          r.cue('heart',o.at)
          r.speak(j.hearts===j.maxHearts?'Every heart is full!':'One heart back for the last gate!')
       }
       if(o.id==='melodica')r.speak('Bramble’s blue melodica! Play a few notes.',5.18,'melodica')
       if(o.id==='shield')r.speak('Acorn Shield! Tap [shield] to bonk. Hold to block or reflect peas.',5.55,'shield')
    }
  }
  prompt(o?:Place){
     if(!o)return ''
     if(o.kind==='stall')return asks
     if(o.id==='songGate'&&this.r.jan.inTune&&!this.r.jan.song)return 'Play song'
     if(o.kind==='tablet'&&this.r.journal.completed>=3)return this.r.journal.flags.has('sprout')?'Play song':'Echo Tablet'
     if(o.kind==='updraft'&&this.canRide(o)&&this.r.hero.grounded){
        if(o.returnOf)return o.text
        if(this.r.journal.flags.has(this.rideKey(o)))return 'Ride flower'
     }
     if(o.kind==='sign'&&this.r.sayFor===0)return 'Read'
     if(o.kind==='chest'&&this.r.journal.completed>=o.area&&!this.unlocked(o)&&!this.rose.keeps(o))return 'Open chest'
     return ''
  }
}
