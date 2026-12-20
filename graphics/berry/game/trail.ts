import {V,clamp,smooth,wrap} from '../../src/math'
import type {Run} from './run'
import type {Place} from './places'
import type {Orders} from './player'
import {Pea} from './seeds'

export class Trail {
  readonly peas:Pea[]=[]
  ember=0
  ride?:{from:V;flower:V;to:V;age:number;span:number}
  guide?:V
  hot=-8
  opened=new Map<string,number>()
  private seen=new Set<string>()
  constructor(readonly r:Run){
    for(const e of r.enemies)if(e.def.kind==='pod')this.peas.push(new Pea(e))
    for(const o of r.book.places){
       if(this.unlocked(o))this.opened.set(o.id,-8)
       const {x,y,z}=o.at
       if(o.kind==='chest'||o.kind==='brazier'){
          r.floor.add({x,z,bottom:y-.18,top:y+.61,radius:.28})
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
  unlocked(o:Place){return this.r.journal.flags.has(o.id==='vault'?'cloud':o.id)}
  unlock(o:Place){
     const r=this.r
     this.opened.set(o.id,r.t)
     r.journal.flags.add(o.id);r.dirty=true
  }
  reset(){
     this.ride=undefined
     this.ember=0
     for(const p of this.peas){p.alive=false;p.wind=0;p.time=.691}
  }
  once(key:string,message:string,time=4.11){
     if(this.seen.has(key))return
     this.seen.add(key)
     this.r.speak(message,time,key)
  }
  pass(o:Place,dist:number,dy:number){
    const r=this.r,h=r.hero
    if(o.kind==='tablet'&&dist<3.74&&r.journal.completed>=3&&!r.journal.flags.has('sprout')){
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
    }else if(o.kind==='gate'&&!this.unlocked(o)&&dy<2.7&&dist<2.47){
        this.once(o.id,o.text)
    }else if(o.kind==='switch'&&!this.unlocked(o)&&h.grounded&&dy<.33&&dy>-.231&&dist<.856){
        this.unlock(o);r.cue('gate',o.at)
        r.speak(o.text,5.73)
    }else if(o.kind==='updraft'&&o.target&&this.canRide(o)){
       if(dist<3.36&&Math.abs(dy)<1.17)this.once(o.id,o.text)
       if(dist<.94&&dy<.86&&dy>-.31&&h.v.y<=.07&&!this.ride&&r.t-this.hot>1.4&&!r.journal.flags.has(this.rideKey(o))){
          this.lift(o)
       }
    }
  }
  private rideKey(o:Place){return o.id==='wind1'?'cloud':o.id}
  canRide(o:Place){
     if(this.r.journal.completed<o.area)return false
     if(o.id==='wind2')return this.r.journal.flags.has('sprout')
     return true
  }
  lift(o:Place){
     const {hero:h}=this.r
     if(o.id!=='wind1')this.unlock(o)
     const to=o.target!
     const up=to.y-h.p.y
     const span=Math.max(1.42,.87+up*.14)
     this.ride={from:h.p.clone(),flower:o.at,to:to.clone(),age:0,span}
     this.hot=this.r.t
     this.r.cue('spring',o.at)
     this.guide=to
     h.guard=false
     h.leap('boing',11.76)
  }
  float(dt:number){
     const lift=this.ride!
     const h=this.r.hero
     lift.age+=dt
     const f=clamp(lift.age/lift.span)
     const {from,flower,to}=lift
     h.last.copy(h.p)
     // Draw in to the column of air before sweeping out over the lip.
     // Starting at its eastern edge otherwise clips the overhanging rock.
     h.p.lerpVectors(from,flower,smooth(0,.288,f)).lerp(to,smooth(.325,.983,f))
     const rise=to.y-from.y
     h.p.y=from.y+rise*(1-(1-f)**3)+1.343*Math.sin(Math.PI*f)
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
    if(this.ride)this.float(dt)
    else r.hero.step(dt,input,r.journal.flags.has('shield'))
    for(const pea of this.peas)pea.step(r,dt)
  }
  interact(o:Place){
    const r=this.r
    if(o.kind==='sign')r.speak(o.text,4.4,o.id)
    if(o.kind==='tablet'&&r.journal.completed>=3&&r.journal.flags.has('melodica')){
       this.unlock(o)
       r.teaching=true
    }
    if(o.kind==='updraft'&&o.target&&this.canRide(o)&&r.hero.grounded&&!this.ride)this.lift(o)
    if(o.kind==='chest'&&r.journal.completed>=o.area&&!this.unlocked(o)){
       this.unlock(o)
       r.cue('chestOpen',o.at)
       const gold=this.gold(o)
       if(gold){
          r.coins+=gold
          r.speak('Treasure! '+gold+' gems tucked away in the chest.')
       }
       if(o.id==='melodica')r.speak('Bramble’s blue melodica! Play a few notes.',5.18,'melodica')
       if(o.id==='shield')r.speak('Bramble’s Acorn Shield! Face a pod and hold the shield up.',5.55,'shield')
    }
  }
  prompt(o?:Place){
     if(!o)return ''
     if(o.kind==='tablet'&&this.r.journal.completed>=3)return this.r.journal.flags.has('sprout')?'Play song':'Echo Tablet'
     if(o.kind==='updraft'&&this.canRide(o)&&this.r.hero.grounded&&this.r.journal.flags.has(this.rideKey(o)))return 'Ride flower'
     if(o.kind==='sign'&&this.r.sayFor===0)return 'Read'
     if(o.kind==='chest'&&this.r.journal.completed>=o.area&&!this.unlocked(o))return 'Open chest'
     return ''
  }
}
