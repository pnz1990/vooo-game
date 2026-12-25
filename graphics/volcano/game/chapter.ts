import {Boughs} from '../../src/gameplay/boughs'
import {Motion} from '../../shell/motion'
import {hourAt} from './sky'
import {Gait} from '../../src/motion/gait'
import {Echo} from '../../src/motion/echo'
import {Discovery,showTime} from '../../berry/actors/discovery'
import {conversation} from '../../berry/actors/conversation'
import type {Orders} from '../../src/gameplay/player'
import {V,smooth} from '../../src/math'
import {Chase} from '../actors/chase'
import {Forge} from '../render/forge'
import {Works} from '../render/works'
import {rose} from '../../berry/render/swordplay'
import {landing,landingView,lookout} from '../stage/gardens'
import {Directory} from './places'
import {Floor} from './floor'
import type {Journal} from './journal'
import {Run,tick} from './run'

const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches

export class Chapter{
   readonly book:Directory
   readonly g:Forge
   readonly run:Run
   readonly garden:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   playing=false
   clock=0
   private readonly motion=new Motion()
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      const g=this.g=new Forge(canvas,qa)
      this.book=new Directory()
      const run=this.run=new Run(new Floor(this.book,g.solids),journal)
      this.garden=new Works(g,run)
      run.floor.lensOnly(new Boughs(g.scene))
      this.discovery=new Discovery(g,run,{roseEmber:{node:rose(g.u,1),wide:.09,level:.76}})
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      this.lens=new Chase(g.camera,run)
      g.useIslandLook()
      g.kindle()
      g.direct=t=>{
         g.focus.copy(run.showEnd?run.book.get('drum').at:run.jan.story?run.jan.p:run.hero.p).y+=.423
         g.room.hero.node.visible=g.room.spirit.node.visible=!run.showEnd
         g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
         g.room.hero.case.visible=true
         this.garden.render(t)
      }
      this.overlook()
   }
   // The save may be anywhere on the mountain. Stage the same title shot
   // every time, and load the actual campsite when the page opens into play.
   overlook(){
      this.playing=false
      this.run.hero.set(landing,Math.PI-.23)
      this.align(false)
      this.g.state.hour=hourAt(0)
   }
   start(pan=true){
      this.g.shades.dirty()
      if(!this.playing)this.run.resume()
      this.playing=true
      this.g.state.focus=0
      this.align(pan&&this.run.journal.checkpoint==='home')
   }
   align(pan=false){
      const h=this.run.hero
      this.discovery.close()
      this.g.state.hour=hourAt(this.run.journal.clock)
      this.pip.reset(this.run)
      this.lens.reset(pan)
      this.gait.reset(h)
      this.gait.pose(h,this.clock,tick)
      this.motion.reset()
   }
   locate(at:V,bearing:number,pitch=.245){
      this.run.hero.set(at,Math.PI-bearing)
      this.align(false)
      this.lens.pitch=pitch
      this.lens.render(.81)
   }
   finishPrize(){
      this.discovery.close()
      this.gait.reset(this.run.hero)
      this.gait.pose(this.run.hero,this.clock,tick)
      this.pip.reset(this.run)
      this.lens.render(tick)
   }
   private reveal(dt:number,skip=false){
      const {trail,hero}=this.run,t=trail.revealAge
      this.clock+=dt
      trail.revealAge+=dt
      if(t<.787&&trail.revealAge>=.787)this.run.cue('itemGet',hero.p)
      if(trail.revealAge>=showTime||skip&&t>.21)this.finishPrize()
   }
   pose(dt:number){this.gait.pose(this.run.hero,this.clock,dt,this.run.down>0?1:0)}
   move(orders:Orders,elapsed=tick,paint=true){
      const {run}=this
      if(run.trail.prize){
         this.reveal(elapsed,orders.interact||orders.jump)
         orders.interact=orders.bonk=orders.jump=false
         if(paint)this.draw()
         return
      }
      this.motion.advance(this,orders,elapsed,hourAt)
      if(paint)this.draw()
   }
   draw(){
      const {run}=this,{jan}=run,camera=this.g.camera,a=camera.aspect
      if(!this.playing){
         // Both the title and the first travelling shot share the overlook.
         this.gait.pose(run.hero,this.clock,tick)
         const pip=this.pip.pip,t=still()?0:this.clock
         pip.node.position.set(landing.x-.651+.052*Math.sin(t*1.47),landing.y+1.362+.078*Math.cos(t*2.21),landing.z-.12)
         pip.node.rotation.set(-.064,2.51+Math.sin(t*.824)*.31,.107,'YXZ')
         pip.node.scale.setScalar(.758)
         pip.animate(t,1,0,.19)
         camera.position.copy(lookout)
         camera.rotation.set(-landingView.pitch,-landingView.yaw,0,'YXZ')
         camera.fov=landingView.fov+16*smooth(1.15,.495,a)
         camera.updateProjectionMatrix();camera.updateMatrixWorld()
      }
      if(run.showEnd){
         const b=run.book.get('drum').at,portrait=a<=1
         const ease=still()?1:smooth(.17,1.93,run.t-run.checkpointTime)
         const reach=portrait?Math.max(8.4,4.4/a):Math.max(6.4,9/a)
         camera.position.set(b.x-reach*.8,b.y+2.3-.3*ease,b.z+reach*.62)
         camera.lookAt(b.x-1.6,b.y+1.05,b.z+.7)
         camera.fov=portrait?58:47
         camera.setViewOffset(a,1,portrait?0:-.232*a*ease,portrait?.226*ease:0,a,1)
         camera.updateMatrixWorld()
      }else if(camera.view?.enabled)camera.clearViewOffset()
      if(run.trail.prize)this.discovery.render(this.clock)
      if(jan.story)conversation(camera,this.g.room.hero,this.g.room.spirit,run,this.clock,still())
      this.g.draw(this.clock)
   }
}
