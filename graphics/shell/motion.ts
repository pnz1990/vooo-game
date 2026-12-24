import type {Party} from '../src/gameplay/party'
import type {Orders} from '../src/gameplay/player'
import type {Gait} from '../src/motion/gait'
import type {Echo} from '../src/motion/echo'
import type {V} from '../src/math'

export const tick=1/120

interface Travellers extends Party{
   spill?:unknown
   down:number
   jan?:{story?:unknown}
   gifts?:{call?:V}
   tips?:{call?:V}
   trail:Party['trail']&{guide?:V;aside?:number;prize?:unknown}
   step(input:Orders):void
}
interface Chapter{
   run:Travellers
   clock:number
   gait:Gait
   pip:Echo
   lens:{mode:string;angle:number;recover():void;point(at:V,aside?:number):void;render(dt:number):void}
   g:{state:{hour:number}}
   discovery?:{begin():void}
   pose(dt:number):void
}

// One accumulator per adventure. Camera geometry and pose overlays belong
// to the island. Input edges, recovery and animation timing are universal.
export class Motion{
   constructor(private readonly policy={guideOnRides:true}){}
   private remainder=0
   reset(){this.remainder=0}
   advance(game:Chapter,orders:Orders,elapsed:number,hourAt:(seconds:number)=>number){
      const {run,lens,pip,gait}=game
      this.remainder+=elapsed
      const steps=Math.floor(this.remainder/tick+1e-8)
      this.remainder-=steps*tick
      for(let k=0;k<steps;k++){
         const {spill,down}=run
         run.step(orders)
         if((spill&&!run.spill&&!run.down)||(down>0&&run.down<=0)){
            pip.reset(run)
            gait.reset(run.hero)
            lens.recover()
         }
         const {trail,gifts,tips}=run
         if(trail.guide){
            if(lens.mode==='auto'&&(this.policy.guideOnRides||!trail.ride))lens.point(trail.guide,trail.aside)
            pip.show(trail.guide)
            trail.guide=undefined
            if(trail.aside!==undefined)trail.aside=0
         }
         if(gifts?.call){pip.show(gifts.call);gifts.call=undefined}
         if(tips?.call){pip.show(tips.call);tips.call=undefined}
         orders.bonk=orders.jump=orders.interact=orders.shoot=false
         game.clock+=tick
         game.pose(tick)
         pip.follow(run,lens.angle,game.clock,tick)
         if(run.jan?.story||trail.prize)break
      }
      if(steps>0){
         game.g.state.hour=hourAt(run.journal.clock)
         lens.render(steps*tick)
         if(run.trail.prize)game.discovery?.begin()
      }
   }
}
