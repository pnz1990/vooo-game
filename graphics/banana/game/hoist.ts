import {clamp,damp} from '../../src/math'
import {hatch,lowY,upper} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// The basket in the hatch, and the freight lift. It goes to wherever he is
// not, takes him there, and comes to fetch him if it is on the other side.
export interface Shaft{x0:number;x1:number;n0:number;n1:number;low:number;high:number;pace?:number;near?:number;
   // Asleep, it stays above and holds whoever stands on it.
   awake?:()=>boolean
}
export const basket:Shaft={x0:hatch.x0+.2,x1:hatch.x0+2.3,n0:hatch.n0+.2,n1:hatch.n1-.2,low:lowY,high:upper}
export class Hoist implements Mover{
   readonly look='none'
   readonly x0:number;readonly x1:number;readonly n0:number;readonly n1:number
   y0=0;y1=0;vy=0
   readonly thin=true
   private aboard=0
   private goal=0
   protected left=true
   constructor(readonly r:Run,readonly s:Shaft=basket){this.x0=s.x0;this.x1=s.x1;this.n0=s.n0;this.n1=s.n1;r.floor.movers.push(this);this.reset()}
   get awake(){return this.s.awake?.()??true}
   reset(){const {low,high}=this.s,down=this.awake&&this.r.hero.p.y<high-2-(high-low)*.4*Number(!!this.s.awake);this.y1=this.goal=down?low:high;this.y0=this.y1-.2;this.aboard=0;this.vy=0;this.left=true}
   get up(){return (this.y1-this.s.low)/(this.s.high-this.s.low)}
   get riding(){return this.aboard>0&&Math.abs(this.vy)>.3}
   step(dt:number){
      const {low,high,pace=3.1,near=7}=this.s,h=this.r.hero,p=h.p,n=-p.z,inside=p.x>this.x0&&p.x<this.x1&&n>this.n0&&n<this.n1,on=inside&&h.grounded&&Math.abs(p.y-this.y1)<.14
      if(!this.awake)return
      this.aboard=on?this.aboard+dt:0
      if(!on&&!inside)this.left=true
      if(on&&this.left&&this.aboard>.7){this.goal=this.goal>(low+high)/2?low:high;this.left=false;this.r.cue('zoomRev',p)}
      else if(!inside&&h.grounded&&Math.hypot(p.x-(this.x0+this.x1)/2,n-(this.n0+this.n1)/2)<near){
         const side=p.y>high-.6&&p.y<high+3?high:p.y<low+.6?low:undefined
         if(side!==undefined)this.goal=side
      }
      const d=this.goal-this.y1
      this.vy=damp(this.vy,clamp(d*3.2,-pace,pace),6,dt)
      // Never down on somebody's head.
      if(this.vy<0&&inside&&!on&&p.y<this.y1&&p.y+1.6>this.y0)this.vy=0
      if(Math.abs(d)<.004)this.vy=0
      this.y1=Math.abs(d)<.004?this.goal:this.y1+this.vy*dt;this.y0=this.y1-.2
      if(on)p.y=this.y1
   }
}
