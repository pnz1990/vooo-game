import type {PerspectiveCamera} from 'three'
import {CameraRoutes} from '../../src/camera/routes'
import {FollowCamera,spot,type Stand} from '../../src/camera/follow'
import {V,smooth,wrap} from '../../src/math'
import type {Run} from '../game/run'
import {balcony} from '../stage/hearths'
import {climb,crest,standing} from '../stage/hill'
import {press} from '../stage/crossing'
import {ground,roads,start,terraces} from '../stage/land'

// Behind him, on the island's roads a little ahead of him. The first look is
// from the ledge over the lake, with the hill in its middle.
export const lookout=new V(start.x+1.35,start.y+2.0,start.z+4.9)
export const overlook={at:start,eye:lookout,pitch:.055,yaw:-.115,fov:(a:number)=>47+15*smooth(1.15,.495,a)}
// From the terrace one sees the whole floor of the Turning Court.
// And in the vat one has to see the ring he treads in. Between the rows of the
// vineyard it looks over the vines, not through them.
const rows=(p:V)=>{const out=Math.hypot(p.x,p.z),{from,deep,count,mid,wide}=terraces,side=Math.abs(Math.atan2(p.x,-p.z)*180/Math.PI-mid);return smooth(from-3.5,from-1.5,out)*smooth(from+deep*count+3,from+deep*count+1,out)*smooth(wide-2,wide-5,side)*Number(p.y>.9&&p.y<10.8)}
// Round the temple, while she walks, it stays outside and looks down from higher up: clear of the walls and of the
// roots on them, and with the thread and whatever comes along in the picture.
const round=(p:V)=>{const d=Math.max(Math.abs(p.x),Math.abs(p.z+.5));return Number(standing.up&&Math.abs(p.y-crest.y)<2.6)*smooth(5.4,6.3,d)*smooth(11.5,9.6,d)},middle=new V(0,crest.y,-.5)
// And over the edge of her back it looks down after him, on his way to her tail.
const edge=(p:V)=>Number(standing.up&&Math.abs(p.z)<4.5)*smooth(-9.6,-11.4,p.x)*smooth(-25,-22,p.x)
const stands:Stand[]=[{share:spot(new V(balcony.x,balcony.y,-balcony.n),6.4),turn:0,pitch:.62,wide:2.6},{share:p=>1.01*spot(new V(press.x,ground(press.x,press.n)+.3,-press.n),1.75)(p),turn:press.bearing,pitch:.80,wide:.6},{share:rows,pitch:.88,wide:.9}]
export class Chase extends FollowCamera<Run>{
   constructor(lens:PerspectiveCamera,run:Run){
      super(lens,run,{routes:new CameraRoutes([...Object.values(roads),climb]),prelude:overlook,stands:[...stands,{share:round,round:{at:middle,inwards:.55},pitch:.60,wide:1.4},{share:edge,when:()=>Math.sin(run.hero.yaw)<.2,pitch:.92,wide:.7}]})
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
