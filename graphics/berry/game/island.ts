import { hourAt,islandLook } from './day'
import { LakeSight } from '../../src/render/lakeSight'
import { Gallery } from '../../src/render/gallery'
import { obstructions } from '../../src/world/basin'
import { V,clamp,smooth } from '../../src/math'
import { Garden } from '../render/garden'
import { Gait } from '../actors/gait'
import { Echo } from '../actors/echo'
import { Chase } from '../actors/chase'
import { Run,tick } from './run'
import { Floor } from './floor'
import { Directory } from './places'
import { Journal } from './journal'
import type { Orders } from './player'

export class Island {
 readonly book=new Directory()
 g:Gallery
 run:Run
 garden:Garden
 gait:Gait
 pip:Echo
 lens:Chase
 playing=false
 clock=0
 private remainder=0
 constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
    const g=this.g=new Gallery(canvas,qa)
    g.lakeSight=new LakeSight(g.renderer)
    const run=this.run=new Run(new Floor(this.book,g.solids,obstructions),journal)
    this.garden=new Garden(g,run)
    this.gait=new Gait(g.room.hero)
    this.pip=new Echo(g.room.spirit)
    this.lens=new Chase(g.camera,run)
    g.open('lake')
    Object.assign(g.state,islandLook)
    g.shades.cycling=true
    this.props(false)
 }
 private props(shown:boolean){
    this.garden.root.visible=shown
    this.garden.treasure.root.visible=shown
    this.garden.creatures.root.visible=shown
    this.garden.pods.root.visible=shown
    this.garden.jan.root.visible=shown
    this.garden.court.root.visible=shown
 }
 start(pan=true){
    this.props(true)
    this.g.shades.dirty()
    this.playing=true
    const {g,run}=this
    this.align(pan&&run.journal.checkpoint==='home')
    g.state.focus=0
    g.direct=t=>{
       g.focus.copy(run.showEnd?run.book.get('keeper').at:run.jan.story?run.jan.p:run.hero.p).y+=.423
       g.room.hero.node.visible=g.room.spirit.node.visible=!run.jan.story&&!run.showEnd
       g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
       g.room.hero.case.visible=run.journal.flags.has('melodica')
       this.garden.render(t)
    }
 }
 align(pan=false){
    const h=this.run.hero
    this.g.state.hour=hourAt(this.run.journal.clock)
    this.pip.reset(this.run)
    this.lens.reset(pan)
    this.gait.reset(h)
    this.gait.pose(h,this.clock,tick)
    this.remainder=0
 }
 locate(at:V,bearing:number,pitch=.245){
    const h=this.run.hero
    h.set(at,Math.PI-bearing)
    this.align(false)
    this.lens.pitch=pitch
    this.lens.render(.81)
 }
 move(orders:Orders,elapsed=tick,paint=true){
    const {run}=this
    this.remainder+=elapsed
    const steps=Math.floor(this.remainder/tick+1e-8)
    this.remainder-=steps*tick
    for(let k=0;k<steps;k++){
       run.step(orders)
       if(run.trail.guide){
          if(this.lens.mode==='auto')this.lens.point(run.trail.guide)
          this.pip.show(run.trail.guide)
          run.trail.guide=undefined
       }
       orders.jump=orders.interact=false
       this.clock+=tick
       this.gait.pose(run.hero,this.clock,tick,run.down>0?1:0)
       this.pip.follow(run,this.lens.angle,this.clock,tick)
    }
    if(steps>0){
       this.g.state.hour=hourAt(run.journal.clock)
       this.lens.render(steps*tick)
    }
    if(paint)this.draw()
 }
 draw(){
    if(!this.playing){
        const lens=this.g.camera,a=lens.aspect
        if(a<1.23){
           lens.fov=41+17*(1.23-a)
           lens.rotation.y=.221*clamp((1.23-a)*1.31)
           lens.rotation.x=-.106-.122*clamp((1.017-a)*2.31)
           lens.updateProjectionMatrix();lens.updateMatrixWorld()
        }
    }
    const {run}=this,{jan}=run,camera=this.g.camera
    if(run.showEnd){
       // Begin on all three sprouts. Leave room on one side for the
       // island totals or below the planter on a narrow phone.
       const b=run.book.get('keeper').at
       const a=camera.aspect,portrait=a<=1
       const age=run.t-run.checkpointTime
       const ease=matchMedia('(prefers-reduced-motion:reduce)').matches?1:smooth(.17,1.93,age)
       const reach=portrait?Math.max(7.34,3.628/a):Math.max(5.106,8.029/a)
       camera.position.set(b.x+.607-.38*ease,b.y+1.493,b.z-reach+.384*ease)
       camera.lookAt(b.x,b.y+1.627,b.z)
       camera.fov=portrait?55.2:45.5
       camera.setViewOffset(a,1,portrait?0:-.232*a*ease,portrait?.226*ease:0,a,1)
       camera.updateMatrixWorld()
    }else if(camera.view?.enabled)camera.clearViewOffset()
    if(jan.story){
       const lens=this.g.camera,a=lens.aspect
       // Dialogue leaves room for a second and third line on small
       // screens. Keep the close-up on Jan even if he lands behind Vooo.
       const heading=jan.yaw+(jan.story==='before'?.139:-.188)
       const reach=a<1?6.54:a>1.93?7.26:6.528
       lens.position.set(jan.p.x+reach*Math.sin(heading),jan.p.y+1.721,jan.p.z+reach*Math.cos(heading))
       lens.lookAt(jan.p.x,jan.p.y+(a<1?.781:.664),jan.p.z)
       lens.fov=a<1?61.1:49.7
       lens.updateProjectionMatrix()
       lens.updateMatrixWorld()
    }
    this.g.draw(this.clock)
 }
}
