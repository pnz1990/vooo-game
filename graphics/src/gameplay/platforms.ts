import {clamp,damp,type V} from '../math'
import type {Support} from './player'

interface Rider{p:V;grounded:boolean}
interface LiftRun{hero:Rider;cue(kind:'zoomRev',at:V):void}
export interface Deck{x0:number;x1:number;n0:number;n1:number}
export interface LiftPlan extends Deck{
   stops:readonly number[]
   pace?:number
   near?:number
   wait?:number
   awake?:()=>boolean
   /** The next destination after the rider has stayed on board. */
   next?:(index:number)=>number
}

// y1 is both the visible deck and the height sampled by the floor. No
// independent tween is allowed to move a rider through the surface.
export class Lift<R extends LiftRun> implements Deck{
   readonly look='none'
   readonly thin=true
   readonly x0:number;readonly x1:number;readonly n0:number;readonly n1:number
   y0=0;y1=0;vy=0
   private aboard=0
   protected left=true
   protected goal=0
   constructor(readonly r:R,readonly plan:LiftPlan){
      const {x0,x1,n0,n1,stops}=plan
      if(x1<=x0||n1<=n0||stops.length<2||stops.some((y,i)=>!Number.isFinite(y)||i>0&&y<=stops[i-1]))
         throw new Error('A lift needs a deck and ascending stop heights')
      this.x0=x0;this.x1=x1;this.n0=n0;this.n1=n1
      this.park(0)
   }
   get awake(){return this.plan.awake?.()??true}
   get riding(){return this.aboard>0&&Math.abs(this.vy)>.3}
   get up(){
      const {stops}=this.plan
      return (this.y1-stops[0])/(stops[1]-stops[0])
   }
   protected park(i:number){
      this.goal=i
      this.y1=this.plan.stops[i];this.y0=this.y1-.2
      this.aboard=0;this.vy=0;this.left=true
   }
   reset(){
      const {stops}=this.plan,y=this.r.hero.p.y
      let goal=0
      for(let i=1;i<stops.length;i++)if(Math.abs(y-stops[i])<Math.abs(y-stops[goal]))goal=i
      this.park(goal)
   }
   protected waiting(y:number){return this.plan.stops.findIndex(stop=>y>stop-.6&&y<stop+3)}
   step(dt:number){
      if(!this.awake){this.vy=0;return}
      const {stops,pace=3.1,near=7,wait=.7,next}=this.plan,h=this.r.hero,p=h.p,n=-p.z
      const inside=p.x>this.x0&&p.x<this.x1&&n>this.n0&&n<this.n1
      const on=inside&&h.grounded&&Math.abs(p.y-this.y1)<.14
      this.aboard=on?this.aboard+dt:0
      if(!on&&!inside)this.left=true
      if(on&&this.left&&this.aboard>wait){
         this.goal=next?next(this.goal):(this.goal+1)%stops.length
         if(stops[this.goal]===undefined)throw new Error('Unknown lift stop')
         this.left=false
         this.r.cue('zoomRev',p)
      }else if(!inside&&h.grounded&&Math.hypot(p.x-(this.x0+this.x1)/2,n-(this.n0+this.n1)/2)<near){
         const i=this.waiting(p.y)
         if(i>=0)this.goal=i
      }
      const d=stops[this.goal]-this.y1
      this.vy=damp(this.vy,clamp(d*3.2,-pace,pace),6,dt)
      // Never come down on somebody's head.
      if(this.vy<0&&inside&&!on&&p.y<this.y1&&p.y+1.6>this.y0)this.vy=0
      if(Math.abs(d)<.004)this.vy=0
      this.y1=Math.abs(d)<.004?stops[this.goal]:this.y1+this.vy*dt
      this.y0=this.y1-.2
      if(on)p.y=this.y1
   }
}

interface Shift{y:number;dx:number;dn:number;dy:number}
/** A horizontal platform moves through the same collision solver as walking. */
export function carry(floor:Pick<Support,'move'>,p:V,platform:Shift){
   const {dx,dn,dy,y}=platform
   if(dx||dn)floor.move(p,dx,-dn)
   p.y=Math.max(y,p.y+dy)
}
