import type {PerspectiveCamera} from 'three'
import {CameraRoutes} from '../../src/camera/routes'
import {FollowCamera,type Stand} from '../../src/camera/follow'
import {V,damp,smooth,wrap} from '../../src/math'
import type {Run} from '../game/run'
import {roads,start} from '../stage/land'

export const lookout=new V(start.x+1.5,start.y+2.1,start.z+4.6)
export const overlook={at:start,eye:lookout,pitch:.115,yaw:-.085,fov:(a:number)=>50+15*smooth(1.15,.495,a)}
const stands:Stand[]=[]
export class Chase extends FollowCamera<Run>{
   constructor(lens:PerspectiveCamera,run:Run){super(lens,run,{routes:new CameraRoutes(Object.values(roads)),prelude:overlook,stands});this.reset()}
   protected override get showing(){return this.run.trail.scene}
   override steer(dt:number,forward:number,side:number){
      const {hero}=this.run
      // On the sled it stays behind him and looks down the slope.
      if(hero.sled&&this.mode==='auto'){const to=Math.PI-hero.yaw;this.heading+=wrap(to-this.heading)*(1-Math.exp(-3.4*dt));this.pitch=damp(this.pitch,.30,2.4,dt)}
      super.steer(dt,forward,side)
   }
   protected override get directed(){return !!this.run.trail.ride||!!this.run.trail.scene||this.run.hero.sled>0}
}
