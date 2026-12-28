import {Adventure,type Overture} from '../../shell/adventure'
import {Motion} from '../../shell/motion'
import {Discovery} from '../../src/cast/discovery'
import {Boughs} from '../../src/gameplay/boughs'
import {Echo} from '../../src/motion/echo'
import {Gait} from '../../src/motion/gait'
import {Chase,overlook} from '../actors/chase'
import {hourAt} from '../render/light'
import {Scene} from '../render/scene'
import {Works} from '../render/works'
import {start} from '../stage/land'
import type {Journal} from './journal'
import {Run} from './run'

export class Chapter extends Adventure<Run,Scene,Chase>{
   readonly g:Scene
   readonly run:Run
   readonly works:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      super()
      const g=this.g=new Scene(canvas,qa),run=this.run=new Run(g.isle,journal)
      for(const o of g.site.book.places)if(o.kind==='chest')g.isle.floor.chest(o,()=>run.trail.unlocked(o))
      this.works=new Works(g,run)
      g.isle.floor.lensOnly(new Boughs(g.scene))
      this.discovery=new Discovery(g,run,{})
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      g.run=run
      this.lens=new Chase(g.camera,run)
      g.useIslandLook()
      g.settle()
      g.direct=t=>{
         g.focus.copy(run.hero.p).y+=.423
         g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
         this.works.render(t)
      }
      this.overlook()
   }
   protected override readonly motion=new Motion()
   protected readonly overture:Overture={hero:start,yaw:Math.PI+.10,pip:{at:[-.78,1.42,-.10],turn:2.4,lean:.10},eye:overlook.eye,view:a=>({pitch:overlook.pitch,yaw:overlook.yaw,fov:overlook.fov(a)})}
   protected hour(clock:number){return hourAt(clock)}
}
