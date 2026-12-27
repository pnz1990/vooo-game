import type {Object3D} from 'three'
import {V} from '../math'
import {CameraRoutes} from '../camera/routes'
import {FollowCamera} from '../camera/follow'
import {clockFrom} from '../day'
import {Bites} from '../cast/fruit'
import {Waterfall} from '../environment/waterfall'
import {shield} from '../environment/keepsakes'
import {Splash} from '../render/splash'
import {WaterStage} from '../render/waterStage'
import {LIVE} from '../render/shadow'
import {makeSky} from '../render/sky'
import {Visibility} from '../render/visibility'
import {LakeSight} from '../render/lakeSight'
import {alpine} from '../world/alpine'
import {valleyClouds} from '../world/mist'
import {wearShield} from '../motion/arms'
import {Echo} from '../motion/echo'
import {Gait} from '../motion/gait'
import type {Orders} from '../gameplay/player'
import {Motion,tick} from '../../shell/motion'
import {landscape} from './garden'
import type {Journey} from './journey'

/** The chapter attaches its own mechanisms and cast. It need not know the
 * pass order, render targets, shadow layers, or the simulation frequency. */
export type Decorate<R extends Journey>=(g:Seaside,r:R)=>(seconds:number)=>void

export class Seaside extends WaterStage{
   private focus=new V()
   private visibility:Visibility
   private sight:LakeSight
   private splash=new Splash(this.u)
   private previous?:object
   private buckler=shield(this.u)
   private actors:Bites
   constructor(canvas:HTMLCanvasElement,readonly run:Journey,test:boolean){
      const {map,floor}=run
      const falls=map.waterfall&&new Waterfall(map.waterfall)
      super(canvas,test,49,{...map.sea,runout:falls?.runout??map.sea?.runout},map.light)
      this.useIslandLook()
      const {u,room,scene}=this
      room.open('lake')
      room.hero.node.add(this.buckler)
      room.hero.case.visible=true
      this.shades.register(this.buckler,LIVE)
      const {land,garden}=landscape(u,floor,falls)
      this.visibility=new Visibility(garden,land)
      this.visibility.subdivide(land)
      this.sight=new LakeSight(this.renderer)
      this.shades.mid.copy(floor.path.at(floor.path.length*.5))
      scene.add(makeSky(u),alpine(u),valleyClouds(u),this.splash.root)
      if(falls)scene.add(falls.build(u))
      this.add(land)
      this.add(garden)
      this.actors=new Bites(u,run.enemies)
      this.add(this.actors.root,true)
   }
   add(node:Object3D,moving=false){
      this.scene.add(node)
      this.shades.register(node,moving?LIVE:undefined)
   }
   draw(t:number,render:(t:number)=>void){
      const {run,room}=this,h=run.hero
      this.beginFrame(t)
      this.focus.copy(h.p).y+=.43
      this.u.followTarget.value.set(h.p.x,h.p.y+.84,h.p.z,1)
      this.buckler.visible=run.journal.flags.has('shield')
      if(this.buckler.visible)wearShield(this.buckler,room.hero.rig,h)
      this.actors.update(t,this.camera.position)
      if(run.spill&&run.spill!==this.previous)this.lake.impulse(h.p.x,h.p.z,t,.7)
      this.previous=run.spill
      room.hero.node.visible=!run.spill||run.spill.age<.32
      this.splash.draw(run.spill)
      render(t)
      this.drawWater(this.focus,this.visibility,this.sight)
   }
}

export class Chapter<R extends Journey>{
   readonly g:Seaside
   readonly gait:Gait
   readonly lens:FollowCamera<R>
   readonly pip:Echo
   readonly hourAt:(seconds:number)=>number
   private motion=new Motion({guideOnRides:false})
   private drawObjects:(t:number)=>void
   clock=0
   constructor(canvas:HTMLCanvasElement,readonly run:R,decorate:Decorate<R>,test=false){
      const g=this.g=new Seaside(canvas,run,test)
      this.hourAt=clockFrom(run.map.hour)
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      const routes=new CameraRoutes([run.floor.path,...run.floor.spans.map(span=>span.road)])
      this.lens=new FollowCamera(g.camera,run,{routes,...run.map.camera})
      this.drawObjects=decorate(g,run)
      this.align()
   }
   align(){
      const {run}=this
      this.motion.reset()
      this.g.state.hour=this.hourAt(run.journal.clock)
      this.pip.reset(run)
      this.lens.reset()
      this.gait.reset(run.hero)
      this.pose(tick)
      this.pip.follow(run,this.lens.angle,this.clock,tick)
   }
   pose(dt:number){
      this.gait.pose(this.run.hero,this.clock,dt,this.run.down>0?1:0)
      const {spill}=this.run
      if(spill)this.g.room.hero.node.position.y-=spill.age*4.84
   }
   move(orders:Orders,dt:number){this.motion.advance(this,orders,dt,this.hourAt)}
   draw(){this.g.draw(this.clock,this.drawObjects)}
}
