import {islandLook} from '../../berry/game/day'
import {hourAt} from './sky'
import {Gait} from '../../berry/actors/gait'
import {Echo} from '../../berry/actors/echo'
import {Discovery,showTime} from '../../berry/actors/discovery'
import {conversation} from '../../berry/actors/conversation'
import type {Orders} from '../../berry/game/player'
import {V,smooth} from '../../src/math'
import {Chase} from '../actors/chase'
import {Forge} from '../render/forge'
import {Works} from '../render/works'
import {Directory} from './places'
import {Floor} from './floor'
import type {Journal} from './journal'
import {Run,tick} from './run'

const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
// Late light through smoke. The mountain begins a little earlier in the
// evening than Berry Island ended.
export const volcanoLook={...islandLook,glow:.8,cloud:.3,wind:.3,exposure:.1,haze:1} as const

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
   private remainder=0
   constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
      const g=this.g=new Forge(canvas,qa)
      this.book=new Directory()
      const run=this.run=new Run(new Floor(this.book,g.solids),journal)
      this.garden=new Works(g,run)
      this.discovery=new Discovery(g,run)
      this.gait=new Gait(g.room.hero,run)
      this.pip=new Echo(g.room.spirit)
      this.lens=new Chase(g.camera,run)
      Object.assign(g.state,volcanoLook)
      g.shades.cycling=true
      g.kindle()
      g.direct=t=>{
         g.focus.copy(run.showEnd?run.book.get('drum').at:run.jan.story?run.jan.p:run.hero.p).y+=.423
         g.room.hero.node.visible=g.room.spirit.node.visible=!run.showEnd
         g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
         g.room.hero.case.visible=true
         this.garden.render(t)
      }
      this.align(false)
   }
   start(pan=true){
      this.g.shades.dirty()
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
      this.remainder=0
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
   move(orders:Orders,elapsed=tick,paint=true){
      const {run}=this
      if(run.trail.prize){
         this.reveal(elapsed,orders.interact||orders.jump)
         orders.interact=orders.bonk=orders.jump=false
         if(paint)this.draw()
         return
      }
      this.remainder+=elapsed
      const steps=Math.floor(this.remainder/tick+1e-8)
      this.remainder-=steps*tick
      for(let k=0;k<steps;k++){
         const spill=run.spill,down=run.down
         run.step(orders)
         if((spill&&!run.spill&&!run.down)||(down>0&&run.down<=0)){
            this.pip.reset(run)
            this.gait.reset(run.hero)
            this.lens.recover()
         }
         if(run.trail.guide){
            if(this.lens.mode==='auto')this.lens.point(run.trail.guide)
            this.pip.show(run.trail.guide)
            run.trail.guide=undefined
         }
         orders.bonk=orders.jump=orders.interact=false
         this.clock+=tick
         this.gait.pose(run.hero,this.clock,tick,run.down>0?1:0)
         this.pip.follow(run,this.lens.angle,this.clock,tick)
         if(run.jan.story||run.trail.prize)break
      }
      if(steps>0){
         this.g.state.hour=hourAt(run.journal.clock)
         this.lens.render(steps*tick)
         if(run.trail.prize)this.discovery.begin()
      }
      if(paint)this.draw()
   }
   draw(){
      const {run}=this,{jan}=run,camera=this.g.camera,a=camera.aspect
      if(!this.playing){
         // The title looks up the ash road at the whole mountain.
         camera.position.set(-9.5+.4*Math.sin(this.clock*.11),10.6,17)
         camera.rotation.set(.105,-.2,0,'YXZ')
         camera.fov=a<1.23?52+17*(1.23-a):50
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
