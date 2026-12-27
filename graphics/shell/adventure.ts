import {found} from './bag'
import type {Object3D,PerspectiveCamera,Scene} from 'three'
import {Near} from '../src/camera/near'
import {V,smooth} from '../src/math'
import {chatShot} from '../src/cast/chat'
import {conversation} from '../src/cast/conversation'
import {showTime,type Discovery} from '../src/cast/discovery'
import type {Pip} from '../src/cast/pip'
import type {Vooo} from '../src/cast/vooo'
import type {Charms} from '../src/cast/charms'
import type {Company,Speaker} from '../src/gameplay/company'
import type {Chat} from '../src/gameplay/folk'
import type {Orders} from '../src/gameplay/player'
import type {Echo} from '../src/motion/echo'
import type {Gait} from '../src/motion/gait'
import {Motion,tick} from './motion'

interface Scenery{
   scene:Scene
   camera:PerspectiveCamera
   room:{hero:Vooo;spirit:Pip;group:Object3D;charms:Charms}
   shades:{dirty():void}
   state:{hour:number;focus:number;wetness:number}
   draw(clock:number):void
}
interface Lens{near?:Near;mode:string;angle:number;pitch:number;reset(pan?:boolean):void;recover():void;point(at:V,aside?:number):void;render(dt:number):void}
interface Told extends Company{
   down:number;showEnd:boolean;checkpointTime:number
   jan:Pick<Speaker,'story'>&object
   chat?:Chat
   cue(kind:'itemGet',at:V):void
   resume():void
   step(input:Orders):void
}
// The picture behind the title: where Vooo stands and which way he looks, where
// Pip hovers beside him, and from where somebody looks at the two.
export interface Overture{
   hero:V;yaw:number
   pip:{at:readonly [x:number,y:number,z:number];turn:number;lean:number}
   eye:V
   view(aspect:number):{pitch:number;yaw:number;fov:number}
}
// The picture behind the closing words.
export interface Farewell{eye:V;look:V;fov:number}
export const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches

// One island as somebody plays it: the title, setting out, every treasure held
// up, whoever talks, and the farewell. An island builds its scenery and its
// rules, and says where the two stand at the beginning and at the end.
export abstract class Adventure<R extends Told,G extends Scenery,L extends Lens>{
   abstract readonly g:G
   abstract readonly run:R
   abstract readonly discovery:Discovery
   abstract readonly gait:Gait
   abstract readonly pip:Echo
   abstract readonly lens:L
   playing=false
   clock=0
   protected readonly motion:Motion=new Motion({guideOnRides:false})
   // The first island paints its title before he is there, and needs none.
   protected abstract readonly overture?:Overture
   protected abstract hour(clock:number):number
   // How it ends, for a wide page and for a tall one. `ease` runs from 0 to 1.
   protected farewell?(ease:number,portrait:boolean,aspect:number):Farewell
   // Prizes that move while he holds them up, by the chest they come from.
   protected readonly lively:Record<string,{userData:Record<string,unknown>}>={}
   // From how close one looks at those who talk.
   protected readonly closeness?:number
   protected overlay(){}

   // The save may be anywhere. Stage the same title shot every time, and load
   // the actual place when the page opens into play.
   overlook(){
      if(!this.overture)return
      const {hero,yaw}=this.overture
      this.playing=false
      this.run.hero.set(hero,yaw)
      this.align(false)
      this.g.state.hour=this.firstHour
   }
   protected get firstHour(){return this.hour(0)}
   start(pan=true){
      this.g.shades.dirty()
      if(!this.playing)this.run.resume()
      this.playing=true
      this.g.state.focus=0
      this.align(pan&&this.run.journal.checkpoint==='home')
   }
   align(pan=false){
      this.discovery.close()
      this.g.state.hour=this.hour(this.run.journal.clock)
      this.pip.reset(this.run)
      this.lens.reset(pan)
      this.gait.reset(this.run.hero)
      this.pose(tick)
      this.motion.reset()
   }
   locate(at:V,bearing:number,pitch=.245){
      this.run.hero.set(at,Math.PI-bearing)
      this.align(false)
      this.lens.pitch=pitch
      this.lens.render(.81)
   }
   pose(dt:number){
      this.gait.pose(this.run.hero,this.clock,dt,this.run.down>0?1:0)
      this.overlay()
   }
   finishPrize(){
      this.discovery.close()
      this.gait.reset(this.run.hero)
      this.pose(tick)
      this.pip.reset(this.run)
      this.lens.render(tick)
   }
   private reveal(dt:number,skip=false){
      const {trail,hero}=this.run,t=trail.revealAge
      this.clock+=dt
      // Something with a use takes as long as it takes to read what it is good for. Whoever has read it presses on.
      if(t>1.2&&t<2.2&&found(trail.prize!,trail.gold(trail.prize!)).does)dt*=.34
      trail.revealAge+=dt
      if(t<.787&&trail.revealAge>=.787)this.run.cue('itemGet',hero.p)
      if(trail.revealAge>=showTime||skip&&t>.21)this.finishPrize()
   }
   private readonly clockwork=(clock:number)=>this.hour(clock)
   move(orders:Orders,elapsed=tick,paint=true){
      if(this.run.trail.prize){
         this.reveal(elapsed,orders.interact||orders.jump)
         orders.interact=orders.bonk=orders.jump=orders.shoot=false
      }else this.motion.advance(this,orders,elapsed,this.clockwork)
      if(paint)this.draw()
   }
   // Both the title and the first travelling shot share the overlook.
   protected title(){
      const {overture:o,g:{camera}}=this
      if(!o)return
      this.pose(tick)
      const {pip}=this.pip,t=still()?0:this.clock,[x,y,z]=o.pip.at
      pip.node.position.set(o.hero.x+x+.052*Math.sin(t*1.47),o.hero.y+y+.078*Math.cos(t*2.21),o.hero.z+z)
      pip.node.rotation.set(-.064,o.pip.turn+Math.sin(t*.824)*.31,o.pip.lean,'YXZ')
      pip.node.scale.setScalar(.758)
      pip.animate(t,1,0,.19)
      const view=o.view(camera.aspect)
      camera.position.copy(o.eye)
      camera.rotation.set(-view.pitch,-view.yaw,0,'YXZ')
      camera.fov=view.fov
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
   }
   draw(){
      const {run,g,lens}=this,{camera}=g,a=camera.aspect,prize=run.trail.prize
      // What there is to see is read on a thread of its own; without one, while the title is up and in the first steps.
      const {places=[],items}=run.book as Told['book']&{places?:{at:V}[]}
      ;(lens.near??=new Near(g.scene,camera,[...items,...places].map(o=>o.at),[g.room.group])).work(this.playing?1.2:5)
      if(!this.playing)this.title()
      if(run.showEnd&&this.farewell){
         const portrait=a<=1,ease=still()?1:smooth(.17,1.93,run.t-run.checkpointTime),{eye,look,fov}=this.farewell(ease,portrait,a)
         camera.position.copy(eye);camera.lookAt(look);camera.fov=fov
         // Leave room for the closing words, beside them or below.
         camera.setViewOffset(a,1,portrait?0:-.232*a*ease,portrait?.226*ease:0,a,1)
         camera.updateMatrixWorld()
      }else if(camera.view?.enabled)camera.clearViewOffset()
      this.finish()
      if(prize){
         const o=this.lively[prize.id];if(o)(o.userData.show as (age:number)=>void)(run.trail.revealAge)
         this.discovery.render(this.clock)
      }
      if(run.jan.story)this.talk()
      else if(run.chat)chatShot(g.camera,g.room.hero,g.room.spirit,run.chat,run,this.clock)
      g.room.charms.render(run as never,g.state,this.clock,camera.position)
      g.draw(this.clock)
   }
   protected finish(){}
   protected talk(){conversation(this.g.camera,this.g.room.hero,this.g.room.spirit,this.run as never,this.clock,still(),this.closeness)}
}
