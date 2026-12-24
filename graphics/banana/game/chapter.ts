import {Group} from 'three'
import {Motion} from '../../shell/motion'
import {Gait} from '../../src/motion/gait'
import {Echo} from '../../src/motion/echo'
import {Discovery,showTime} from '../../berry/actors/discovery'
import type {Orders} from '../../src/gameplay/player'
import {damp,type V} from '../../src/math'
import {Chase} from '../actors/chase'
import {overlay} from '../actors/poses'
import {Foundry} from '../render/foundry'
import {thornSword} from '../../berry/actors/blade'
import {rubberDuck} from '../../berry/render/duck'
import {briarBloom,cap,cogPebbles,gripSoles,lunchbox,smallWheel,addressLabel,alarmClock,loveLetter,postPigeon,stampCard} from '../render/gifts'
import {Realm} from '../render/realm'
import {Works} from '../render/works'
import {lamps} from '../stage/lamps'
import {restLamps,roofLamps} from '../stage/roofLamps'
import {gaze,lookout,titleView} from '../stage/title'
import {wagon} from '../stage/roofs'
import {hourAt} from './sky'
import {conversation} from '../../berry/actors/conversation'
import {nightHour} from './shift'
import {Directory,start} from './places'
import {Floor} from './floor'
import type {Journal} from './journal'
import {Run,tick} from './run'

const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches

export class Chapter{
   readonly book=new Directory()
   readonly g:Foundry
   readonly realm:Realm
   readonly run:Run
   readonly garden:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   private cogs:ReturnType<typeof cogPebbles>
   playing=false
   clock=0
   private readonly motion=new Motion({guideOnRides:false})
   private was=0
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      const g=this.g=new Foundry(canvas,[...lamps,...roofLamps,...restLamps(this.book.places)],qa)
      this.realm=new Realm(g)
      const run=this.run=new Run(new Floor(this.book),journal)
      this.garden=new Works(g,run,this.realm)
      const cogs=this.cogs=cogPebbles(g.u)
      const duck=rubberDuck(g.u);duck.scale.setScalar(.42)
      const blade=thornSword(g.u);blade.scale.setScalar(.62);blade.rotation.z=-.5;blade.position.set(-.13,-.16,0)
      const thorn=new Group();thorn.add(blade)
      const nest=new Group();nest.add(duck)
      this.discovery=new Discovery(g,run,{yardChest:{node:gripSoles(g.u),wide:.13,level:.72},dockChest:{node:lunchbox(g.u),wide:.15,level:.72},hallChest:{node:cogs,wide:.13,level:.75},balconyChest:{node:cap(g.u),wide:.17,level:.72},wheelS:{node:smallWheel(this.realm.paint.iron,'S'),wide:.15,level:.75},wheelM:{node:smallWheel(this.realm.paint.iron,'M'),wide:.16,level:.75},wheelF:{node:smallWheel(this.realm.paint.iron,'F'),wide:.155,level:.75},sword:{node:thorn,wide:.16,level:.78},cageChest:{node:briarBloom(g.u),wide:.15,level:.76},ledgeChest:{node:nest,wide:.14,level:.74},cardChest:{node:stampCard(g.u),wide:.16,level:.74},letterChest:{node:loveLetter(g.u),wide:.16,level:.74},doveChest:{node:postPigeon(g.u),wide:.16,level:.74},wagonChest:{node:alarmClock(g.u),wide:.16,level:.74},logeChest:{node:addressLabel(g.u),wide:.17,level:.74}})
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      this.lens=new Chase(g.camera,run)
      g.useIslandLook()
      g.ready([this.realm.inner],[this.realm.outer],[this.realm.deep],[this.realm.shaft],[this.realm.tower],[this.realm.depot],[this.realm.doors])
      g.leaves=()=>[run.trail.tower.doors[0].open,run.trail.tower.doors[1].open,run.trail.roofs.doors.clock.open,run.trail.roofs.wings,run.trail.depot.open]
      g.direct=t=>{
         g.focus.copy(run.hero.p).y+=.423
         if(run.trail.scene||run.trail.manned)g.focus.lerp(this.ahead.set(0,0,-9).applyQuaternion(g.camera.quaternion).add(g.camera.position),.6)
         g.u.followTarget.value.set(run.hero.p.x,run.hero.p.y+.84,run.hero.p.z,1)
         g.room.hero.case.visible=true
         const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
         g.gate=run.trail.docks.gate
         const jan=run.jan;if(jan.story)conversation(g.camera,g.room.hero,g.room.spirit,run,this.clock,still(),2.1)
         g.awake=run.trail.docks.belts.speed.main/4.4*.7
         this.realm.fittings.step(t,dt,run.trail.docks.belts.speed.main/4.4)
         // In the watchman's wagon the front makes way as long as the lens is outside.
         {
            const {stageLow:{value:low},stageHigh:{value:high}}=g.u,h=run.hero.p,n=-h.z,o=wagon,q=g.camera.position,inside=h.x>o.x0&&h.x<o.x1&&n>o.n0+.25&&n<o.n1&&h.y>o.y-.3&&h.y<o.wall
            low.set(o.x0-.5,o.y+.03,-(o.n0+.30),damp(low.w,Number(inside&&-q.z<o.n0+.5),6,dt));high.set(o.x1+.5,o.top+.9,-(o.n0-.9),0);if(low.w<.004)low.w=0
         }
         // Whoever paints the title stands behind a wall that is not there.
         const west=g.camera.position.x>.6||this.playing&&this.lens.opening<=0
         this.realm.house.behind.visible=this.realm.house.front.visible=west
         this.garden.render(t)
      }
      this.overlook()
   }
   // Once the big clock goes, the shifts say what time it is.
   // And in the Shipping Hall somebody may switch to the night shift by himself.
   private readonly hour=(clock:number)=>{const h=this.run.trail.roofs.shift.hour(clock);return h+Math.max(0,nightHour-h)*this.run.trail.depot.dusk}
   private ahead=this.book.places[0].at.clone()
   // The save may be anywhere in the factory. Stage the same title shot every
   // time, and load the actual place when the page opens into play.
   overlook(){
      this.playing=false
      this.run.hero.set(start(),Math.PI-.62)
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
      this.g.state.hour=this.hour(this.run.journal.clock)
      this.pip.reset(this.run)
      this.lens.reset(pan)
      this.gait.reset(h)
      this.pose(tick)
      this.motion.reset()
   }
   pose(dt:number){
      const {run}=this
      this.gait.pose(run.hero,this.clock,dt,run.down>0?1:0)
      overlay(this.g.room.hero,run,this.clock)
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
      this.pose(tick)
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
   move(orders:Orders,elapsed=tick,paint=true){
      const {run}=this
      if(run.trail.prize){
         this.reveal(elapsed,orders.interact||orders.jump)
         orders.interact=orders.bonk=orders.jump=orders.shoot=false
         if(paint)this.draw()
         return
      }
      this.motion.advance(this,orders,elapsed,this.hour)
      if(paint)this.draw()
   }
   draw(){
      const {run}=this,camera=this.g.camera
      this.g.staged=!this.playing||this.lens.opening>0
      if(!this.playing){
         // Both the title and the first travelling shot share the overlook.
         this.pose(tick)
         const p=run.hero.p,pip=this.pip.pip,t=still()?0:this.clock
         pip.node.position.set(p.x+.32+.052*Math.sin(t*1.47),p.y+1.62+.078*Math.cos(t*2.21),p.z+.86)
         pip.node.rotation.set(-.064,-.9+Math.sin(t*.824)*.31,-.107,'YXZ')
         pip.node.scale.setScalar(.758)
         pip.animate(t,1,0,.19)
         const view=titleView(camera.aspect)
         camera.position.copy(lookout)
         camera.rotation.set(-view.pitch,-view.yaw,0,'YXZ')
         camera.fov=view.fov
         camera.updateProjectionMatrix();camera.updateMatrixWorld()
      }
      const early=this.playing?this.lens.opening:1
      if(early>0)this.g.room.hero.node.rotation.y+=gaze*early*early*(3-2*early)
      if(run.trail.prize){
         if(run.trail.prize.id==='hallChest')this.cogs.userData.show(run.trail.revealAge)
         this.discovery.render(this.clock)
      }
      this.g.draw(this.clock)
   }
}
