import {V,clamp} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Mover} from './matter'
import type {Part} from './parts'

// A door, a slab, a bridge: something solid that goes from one place to
// another once a thing is true, and takes along whoever stands on it.
export interface Slide{
   shut:V;open:V
   when():boolean
   seconds?:number
   sound?:Sfx
   /** Turned by this much as well, about the vertical. */
   turn?:number
   /** First it sinks by so much, and then it goes: for a slab that slips under a floor. */
   sink?:number
}
export class Slider<P extends Placed=Placed> implements Part<P>{
   f:number
   private last=-9
   constructor(readonly r:{t:number;cue(kind:Sfx,at:V):void},readonly mover:Mover,readonly o:Slide){this.f=o.when()?1:0;this.place()}
   get moving(){return this.f>0&&this.f<1}
   reset(){this.f=this.o.when()?1:0;this.place()}
   before(dt:number){
      const {o,r}=this,goal=o.when()?1:0
      if(this.f===goal)return
      this.f=clamp(this.f+Math.sign(goal-this.f)*dt/(o.seconds??2.6));this.place()
      if(r.t-this.last>.42){this.last=r.t;r.cue(o.sound??'grind',this.mover.root.position)}
      if(this.f===goal)r.cue('thud',this.mover.root.position)
   }
   private place(){
      const {o,mover:{root}}=this,k=this.f*this.f*(3-2*this.f)
      const dip=o.sink?.16:0,go=clamp((this.f-dip)/(1-dip))
      root.position.lerpVectors(o.shut,o.open,dip?go*go*(3-2*go):k);if(dip)root.position.y-=o.sink!*clamp(this.f/dip);if(o.turn)root.rotation.y=o.turn*k
   }
}
