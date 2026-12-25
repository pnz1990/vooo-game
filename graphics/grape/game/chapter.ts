import {Adventure,type Overture} from '../../shell/adventure'
import {Motion} from '../../shell/motion'
import {windBoots} from '../../src/cast/boots'
import {Discovery} from '../../src/cast/discovery'
import {Boughs} from '../../src/gameplay/boughs'
import {V} from '../../src/math'
import {Echo} from '../../src/motion/echo'
import {Gait} from '../../src/motion/gait'
import {Chase,overlook} from '../actors/chase'
import {Jungle} from '../render/jungle'
import {hourAt} from '../render/light'
import {Works} from '../render/works'
import {skull} from '../stage/hill'
import {start} from '../stage/land'
import type {Journal} from './journal'
import {Run} from './run'

export class Chapter extends Adventure<Run,Jungle,Chase>{
   readonly g:Jungle
   readonly run:Run
   readonly works:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      super()
      const g=this.g=new Jungle(canvas,qa),run=this.run=new Run(g.isle,journal)
      for(const o of g.site.book.places)if(o.kind==='chest')g.isle.floor.chest(o,()=>run.trail.unlocked(o))
      this.works=new Works(g,run)
      g.isle.floor.lensOnly(new Boughs(g.scene))
      this.discovery=new Discovery(g,run,{bootsChest:{node:windBoots(g.u),wide:.15,level:.80}})
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      g.run=run;run.hollow.play.cast(g.room.hero.node)
      this.lens=new Chase(g.camera,run)
      g.useIslandLook()
      g.settle()
      g.direct=t=>{
         g.focus.copy(run.hero.p).y+=.423
         g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
         g.room.hero.case.visible=true
         this.works.render(t)
      }
      this.overlook()
   }
   protected override readonly motion=new Motion()
   protected readonly overture:Overture={hero:start,yaw:Math.PI+.10,pip:{at:[-.78,1.42,-.10],turn:2.4,lean:.10},eye:overlook.eye,view:a=>({pitch:overlook.pitch,yaw:overlook.yaw,fov:overlook.fov(a)})}
   protected hour(clock:number){return hourAt(clock)}
   protected override overlay(){this.run.vine.overlay(this.g.room.hero,this.clock)}
   protected override farewell(ease:number,portrait:boolean){const d=portrait?17:12.6;return {eye:new V(skull.x-4.4,5.1-.3*ease,-skull.n-d),look:new V(skull.x+(portrait?0:-2.2),4.3,-skull.n-1.2),fov:portrait?52:43}}
}
