import {Group} from 'three'
import {Adventure,still,type Overture} from '../../shell/adventure'
import {Gait} from '../../src/motion/gait'
import {Echo} from '../../src/motion/echo'
import {Discovery} from '../../src/cast/discovery'
import {damp} from '../../src/math'
import {Chase} from '../actors/chase'
import {overlay} from '../actors/poses'
import {Foundry} from '../render/foundry'
import {thornSword} from '../../src/cast/blade'
import {rubberDuck} from '../../src/cast/duck'
import {briarBloom,cap,cogPebbles,gripSoles,lunchbox,smallWheel,addressLabel,alarmClock,loveLetter,postPigeon,stampCard} from '../render/gifts'
import {Realm} from '../render/realm'
import {Works} from '../render/works'
import {lamps} from '../stage/lamps'
import {restLamps,roofLamps} from '../stage/roofLamps'
import {gaze,lookout,titleView} from '../stage/title'
import {wagon} from '../stage/roofs'
import {hourAt} from './sky'
import {conversation} from '../../src/cast/conversation'
import {nightHour} from './shift'
import {Directory,start} from './places'
import {Floor} from './floor'
import type {Journal} from './journal'
import {Run} from './run'

export class Chapter extends Adventure<Run,Foundry,Chase>{
   readonly book=new Directory()
   readonly g:Foundry
   readonly realm:Realm
   readonly run:Run
   readonly garden:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   protected override readonly lively
   private was=0
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      super()
      const g=this.g=new Foundry(canvas,[...lamps,...roofLamps,...restLamps(this.book.places)],qa)
      this.realm=new Realm(g)
      const run=this.run=new Run(new Floor(this.book),journal)
      this.garden=new Works(g,run,this.realm)
      const cogs=cogPebbles(g.u)
      this.lively={hallChest:cogs}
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
   protected hour(clock:number){const h=this.run.trail.roofs.shift.hour(clock);return h+Math.max(0,nightHour-h)*this.run.trail.depot.dusk}
   protected override get firstHour(){return hourAt(0)}
   private ahead=this.book.places[0].at.clone()
   protected readonly overture:Overture={hero:start(),yaw:Math.PI-.62,pip:{at:[.32,1.62,.86],turn:-.9,lean:-.107},eye:lookout,view:titleView}
   protected override overlay(){overlay(this.g.room.hero,this.run,this.clock)}
   // The two talk while the picture is directed, and not after it.
   protected override talk(){}
   protected override finish(){
      this.g.staged=!this.playing||this.lens.opening>0
      const early=this.playing?this.lens.opening:1
      if(early>0)this.g.room.hero.node.rotation.y+=gaze*early*early*(3-2*early)
   }
}
