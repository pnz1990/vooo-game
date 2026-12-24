import {Lift} from '../../src/gameplay/platforms'
import {cellarY,landingY,pit} from '../stage/plan'
import {upY} from '../stage/tower'
import type {Mover} from './floor'
import type {Run} from './run'

// The freight lift. It stops in three places, and the board decides which way
// it goes from the one in the middle: three wheels turn it down, four turn it
// up. From either end it always comes back to the landing.
export const stops=[cellarY+.24,landingY,upY] as const
export class Freight extends Lift<Run> implements Mover{
   constructor(r:Run){
      super(r,{
         x0:pit.x0+.1,x1:pit.x1-.1,n0:pit.n0+.1,n1:pit.n1-.1,stops,near:11,pace:4.6,
         awake:()=>r.journal.flags.has('lift'),
         next:i=>i===1?this.rises?2:0:1
      })
      r.floor.movers.push(this)
      this.reset()
   }
   get rises(){return (this.r.trail?.mill?.board.pull??0)<0}
   override reset(){
      const y=this.r.hero.p.y
      this.park(!this.awake?1:y>(stops[1]+stops[2])/2?2:y<(stops[0]+stops[1])/2?0:1)
   }
}
