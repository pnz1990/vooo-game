import {Boughs} from '../../src/gameplay/boughs'
import {Adventure,type Overture} from '../../shell/adventure'
import {Motion} from '../../shell/motion'
import {hourAt} from './sky'
import {Gait} from '../../src/motion/gait'
import {Echo} from '../../src/motion/echo'
import {Discovery} from '../../src/cast/discovery'
import {V,smooth} from '../../src/math'
import {Chase} from '../actors/chase'
import {Forge} from '../render/forge'
import {Works} from '../render/works'
import {rose} from '../../src/cast/swordplay'
import {landing,landingView,lookout} from '../stage/gardens'
import {Directory} from './places'
import {Floor} from './floor'
import type {Journal} from './journal'
import {Run} from './run'

export class Chapter extends Adventure<Run,Forge,Chase>{
   readonly book:Directory
   readonly g:Forge
   readonly run:Run
   readonly garden:Works
   readonly discovery:Discovery
   readonly gait:Gait
   readonly pip:Echo
   readonly lens:Chase
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      super()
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
   protected override readonly motion=new Motion()
   protected readonly overture:Overture={hero:landing,yaw:Math.PI-.23,pip:{at:[-.651,1.362,-.12],turn:2.51,lean:.107},eye:lookout,
      view:a=>({pitch:landingView.pitch,yaw:landingView.yaw,fov:landingView.fov+16*smooth(1.15,.495,a)})}
   protected hour(clock:number){return hourAt(clock)}
   protected override farewell(ease:number,portrait:boolean,a:number){
      const b=this.run.book.get('drum').at,reach=portrait?Math.max(8.4,4.4/a):Math.max(6.4,9/a)
      return {eye:new V(b.x-reach*.8,b.y+2.3-.3*ease,b.z+reach*.62),look:new V(b.x-1.6,b.y+1.05,b.z+.7),fov:portrait?58:47}
   }
}
