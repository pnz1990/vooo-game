import type {PerspectiveCamera} from 'three'
import {CameraRoutes} from '../../src/camera/routes'
import {FollowCamera} from '../../src/camera/follow'
import {V,smooth,wrap} from '../../src/math'
import type {Run} from '../game/run'
import {balcony} from '../stage/hearths'
import {climb,standing} from '../stage/hill'
import {press} from '../stage/crossing'
import {ground,roads,start} from '../stage/land'

// Behind him, on the island's roads a little ahead of him. The first look is
// from the ledge over the lake, with the hill in its middle.
export const lookout=new V(start.x+1.35,start.y+2.0,start.z+4.9)
export const overlook={at:start,eye:lookout,pitch:.055,yaw:-.115,fov:(a:number)=>47+15*smooth(1.15,.495,a)}
// From the terrace one sees the whole floor of the Turning Court.
// And in the vat one has to see the ring he treads in.
const stands=[{at:new V(balcony.x,balcony.y,-balcony.n),radius:6.4,turn:0,pitch:.62,wide:2.6},{at:new V(press.x,ground(press.x,press.n)+.3,-press.n),radius:1.75,turn:press.bearing,pitch:.80,wide:.6}]
export class Chase extends FollowCamera<Run>{
   constructor(lens:PerspectiveCamera,run:Run){
      super(lens,run,{routes:new CameraRoutes([...Object.values(roads),climb]),prelude:overlook,stands})
      this.reset()
   }
   /** Her steps go through the picture, too, but only just. */
   protected override compose(dt:number){
      // On the round with Zip it looks where the line goes, and he only has to steer.
      const f=this.run.zip.flight
      if(f.flying&&!this.run.trail.scene){const w=f.point(f.along+9).sub(this.run.hero.p);this.heading+=wrap(Math.atan2(w.x,-w.z)-this.heading)*(1-Math.exp(-2.1*dt));this.slope+=(.30-this.slope)*(1-Math.exp(-1.4*dt))}
      const view=super.compose(dt),{lens,run:{colossus:c,trail}}=this
      if(standing.up&&!trail.scene){lens.rotation.z+=.009*Math.sin(c.stride);lens.position.y-=.05*c.thump}
      return view
   }
   protected override get showing(){return this.run.trail.scene}
   protected override get directed(){return !!this.run.trail.ride||!!this.run.trail.scene}
}
