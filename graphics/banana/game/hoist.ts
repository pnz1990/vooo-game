import {Lift} from '../../src/gameplay/platforms'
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
export class Hoist extends Lift<Run> implements Mover{
   constructor(r:Run,readonly s:Shaft=basket){
      super(r,{...s,stops:[s.low,s.high]})
      r.floor.movers.push(this)
      this.reset()
   }
   override reset(){
      const {low,high}=this.s
      const down=this.awake&&this.r.hero.p.y<high-2-(high-low)*.4*Number(!!this.s.awake)
      this.park(down?0:1)
   }
   protected override waiting(y:number){
      const {low,high}=this.s
      return y>high-.6&&y<high+3?1:y<low+.6?0:-1
   }
}
