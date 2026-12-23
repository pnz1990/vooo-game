import {clamp} from '../../src/math'
import {at,cradle,gantryY,tide} from '../stage/plan'
import {Hoist} from './hoist'
import type {Run} from './run'

// The basket on the north bank. A vat full of syrup hangs on the other end of
// its rope, and only a knot at the rim keeps the two apart. Once that is cut
// the vat goes down, and the basket goes up like a cork.
export class Cradle extends Hoist{
   // How long ago it was let go, and how high the vat still hangs.
   shot=9
   vat=gantryY+1.4
   private speed=0
   constructor(r:Run){super(r,{x0:cradle.x0,x1:cradle.x1,n0:cradle.n0,n1:cradle.n1,low:cradle.low,high:cradle.high,pace:4.4,near:9,awake:()=>r.journal.flags.has('basket')});this.reset()}
   override reset(){
      super.reset()
      this.shot=9;this.speed=0
      if(this.loose===false){this.y1=cradle.low;this.y0=this.y1-.2}
      this.hang()
   }
   private get loose(){return this.r?.journal.flags.has('basket')??false}
   get aboard_(){const h=this.r.hero,n=-h.p.z;return h.p.x>this.x0&&h.p.x<this.x1&&n>this.n0&&n<this.n1&&Math.abs(h.p.y-this.y1)<.5}
   private hang(){this.vat=this.loose?cradle.low+gantryY-this.y1-3.2:gantryY+1.4}
   let_go(){
      const {r}=this
      r.journal.flags.add('basket');r.dirty=true
      this.shot=0;this.speed=0
      r.cue('briar',r.hero.p);r.cue('grind',at(cradle.vat.x,cradle.vat.n,gantryY))
   }
   override step(dt:number){
      const was=this.shot
      this.shot+=dt
      // Up there. From now on it goes up and down like any other.
      if(was<=1.9&&this.shot>1.9){this.reset();this.left=false}
      if(this.shot>1.9){super.step(dt);this.hang();return}
      if(!this.loose)return
      // A breath, and then all at once.
      const h=this.r.hero,on=h.grounded&&this.aboard_,t=this.shot
      if(t<.22)return
      const top=cradle.high,left=top-this.y1
      this.speed=left>1.2?Math.min(9.4,this.speed+17*dt):Math.max(0,clamp(left*7.6,0,9.4))
      this.y1=left<.012?top:Math.min(top,this.y1+this.speed*dt);this.y0=this.y1-.2;this.vy=this.speed
      this.vat=Math.max(tide.high-1.6,gantryY+1.4-(this.y1-cradle.low)*1.55)
      if(on)h.p.y=this.y1
      if(was<.62&&t>=.62)this.r.cue('splash',at(cradle.vat.x,cradle.vat.n,0))
   }
}
