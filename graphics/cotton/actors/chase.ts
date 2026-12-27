import type {PerspectiveCamera} from 'three'
import {CameraRoutes} from '../../src/camera/routes'
import {FollowCamera,type Stand} from '../../src/camera/follow'
import {V,damp,smooth,wrap} from '../../src/math'
import type {Run} from '../game/run'
import {comb,roads,roll,start} from '../stage/land'

// The first look: from the way in, over the whole of the cave.
export const lookout=new V(start.x+1.5,start.y+2.1,start.z+4.6)
export const overlook={at:start,eye:lookout,pitch:.115,yaw:-.085,fov:(a:number)=>50+15*smooth(1.15,.495,a)}
// Over the big keys it looks down on all of them, low notes on the left. On top of the hill it looks where that ends.
const over=(p:V)=>smooth(comb.x-1.4,comb.x+.8,p.x)*smooth(comb.x+comb.wide*8+1.4,comb.x+comb.wide*8-.4,p.x)*smooth(-43,-41.6,-p.z)*smooth(-30.4,-33,-p.z)*smooth(comb.y-1.4,comb.y-.6,p.y)
const along=(p:V)=>smooth(5,3.6,Math.abs(p.x-roll.x))*smooth(roll.from-4,roll.from+.5,-p.z)*smooth(roll.to+3,roll.to-1,-p.z)*smooth(4.4,5.6,p.y)
const stands:Stand[]=[{share:over,turn:0,pitch:.80,wide:3.4},{share:along,turn:0,pitch:.50,wide:1.2}]
export class Chase extends FollowCamera<Run>{
   constructor(lens:PerspectiveCamera,run:Run){super(lens,run,{routes:new CameraRoutes(Object.values(roads)),prelude:overlook,stands});this.reset()}
   protected override get showing(){return this.run.trail.scene}
   /** Down the slide it stays behind him, and looks ahead round the bend. */
   override steer(dt:number,forward:number,side:number){
      const {coil,hero}=this.run
      if(coil.sliding>=0){const to=Math.atan2(Math.sin(hero.yaw),-Math.cos(hero.yaw));this.heading+=wrap(to+.18-this.heading)*(1-Math.exp(-4.2*dt));this.pitch=damp(this.pitch,.30,3,dt)}
      super.steer(dt,forward,side)
   }
   protected override get directed(){return !!this.run.trail.ride||!!this.run.trail.scene}
}
