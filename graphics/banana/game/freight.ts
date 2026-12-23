import {clamp,damp} from '../../src/math'
import {cellarY,landingY,pit} from '../stage/plan'
import {upY} from '../stage/tower'
import type {Mover} from './floor'
import type {Run} from './run'

// The freight lift. It stops in three places, and the board decides which way
// it goes from the one in the middle: three wheels turn it down, four turn it
// up. From either end it always comes back to the landing.
export const stops=[cellarY+.24,landingY,upY] as const
export class Freight implements Mover{
   readonly look='none'
   readonly x0=pit.x0+.1;readonly x1=pit.x1-.1;readonly n0=pit.n0+.1;readonly n1=pit.n1-.1
   y0=0;y1=0;vy=0
   readonly thin=true
   private aboard=0
   private goal=1
   private left=true
   constructor(readonly r:Run){r.floor.movers.push(this);this.reset()}
   get awake(){return this.r.journal.flags.has('lift')}
   get rises(){return (this.r.trail?.mill?.board.pull??0)<0}
   // The stop he is nearest to. Asleep, it holds whoever stands on it.
   private closest(y:number){return !this.awake?1:y>(stops[1]+stops[2])/2?2:y<(stops[0]+stops[1])/2?0:1}
   reset(){this.goal=this.closest(this.r.hero.p.y);this.y1=stops[this.goal];this.y0=this.y1-.2;this.aboard=0;this.vy=0;this.left=true}
   // From the cellar, 0, to the landing, 1, and on.
   get up(){return (this.y1-stops[0])/(stops[1]-stops[0])}
   get riding(){return this.aboard>0&&Math.abs(this.vy)>.3}
   step(dt:number){
      const h=this.r.hero,p=h.p,n=-p.z,inside=p.x>this.x0&&p.x<this.x1&&n>this.n0&&n<this.n1,on=inside&&h.grounded&&Math.abs(p.y-this.y1)<.14
      if(!this.awake)return
      this.aboard=on?this.aboard+dt:0
      if(!on&&!inside)this.left=true
      if(on&&this.left&&this.aboard>.7){
         this.goal=this.goal===1?this.rises?2:0:1
         this.left=false;this.r.cue('zoomRev',p)
      }else if(!inside&&h.grounded&&Math.hypot(p.x-(this.x0+this.x1)/2,n-(this.n0+this.n1)/2)<11){
         const i=stops.findIndex(y=>p.y>y-.6&&p.y<y+3)
         if(i>=0)this.goal=i
      }
      const d=stops[this.goal]-this.y1
      this.vy=damp(this.vy,clamp(d*3.2,-4.6,4.6),6,dt)
      // Never down on somebody's head.
      if(this.vy<0&&inside&&!on&&p.y<this.y1&&p.y+1.6>this.y0)this.vy=0
      if(Math.abs(d)<.004)this.vy=0
      this.y1=Math.abs(d)<.004?stops[this.goal]:this.y1+this.vy*dt;this.y0=this.y1-.2
      if(on)p.y=this.y1
   }
}
