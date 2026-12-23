import {clamp,damp} from '../../src/math'
import {hatch,lowY,upper} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// The basket in the hatch. It goes to wherever he is not, takes him there, and
// comes to fetch him if it is on the other side.
export class Hoist implements Mover{
   readonly look='none'
   readonly x0=hatch.x0+.2;readonly x1=hatch.x0+2.3;readonly n0=hatch.n0+.2;readonly n1=hatch.n1-.2
   y0=0;y1=upper;vy=0
   readonly thin=true
   private aboard=0
   private goal=upper
   private left=true
   constructor(readonly r:Run){r.floor.movers.push(this);this.reset()}
   reset(){const low=this.r.hero.p.y<upper-2;this.y1=this.goal=low?lowY:upper;this.y0=this.y1-.2;this.aboard=0;this.vy=0;this.left=true}
   get up(){return (this.y1-lowY)/(upper-lowY)}
   step(dt:number){
      const h=this.r.hero,p=h.p,n=-p.z,inside=p.x>this.x0&&p.x<this.x1&&n>this.n0&&n<this.n1,on=inside&&h.grounded&&Math.abs(p.y-this.y1)<.14
      this.aboard=on?this.aboard+dt:0
      if(!on&&!inside)this.left=true
      if(on&&this.left&&this.aboard>.7){this.goal=this.goal>upper-1?lowY:upper;this.left=false;this.r.cue('zoomRev',p)}
      else if(!inside&&h.grounded&&Math.hypot(p.x-(this.x0+this.x1)/2,n-(this.n0+this.n1)/2)<7){
         const side=p.y>upper-.6?upper:p.y<lowY+.6?lowY:undefined
         if(side!==undefined)this.goal=side
      }
      const d=this.goal-this.y1
      this.vy=damp(this.vy,clamp(d*3.2,-3.1,3.1),6,dt)
      // Never down on somebody's head.
      if(this.vy<0&&inside&&!on&&p.y<this.y1&&p.y+1.6>this.y0)this.vy=0
      if(Math.abs(d)<.004)this.vy=0
      this.y1=Math.abs(d)<.004?this.goal:this.y1+this.vy*dt;this.y0=this.y1-.2
      if(on)p.y=this.y1
   }
}
