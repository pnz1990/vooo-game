import {Boughs} from '../../src/gameplay/boughs'
import {home,pipPerch} from '../../src/world/layout'
import {Adventure} from '../../shell/adventure'
import {Motion} from '../../shell/motion'
import { hourAt } from './day'
import { Horizon } from '../../src/render/horizon'
import { LakeSight } from '../../src/render/lakeSight'
import { Gallery } from '../../src/render/gallery'
import { obstructions } from '../../src/world/basin'
import { V,clamp } from '../../src/math'
import { Garden } from '../render/garden'
import { Gait } from '../../src/motion/gait'
import { Echo } from '../../src/motion/echo'
import {rose} from '../../src/cast/swordplay'
import {Discovery} from '../../src/cast/discovery'
import { Chase } from '../actors/chase'
import { Run } from './run'
import { Floor } from './floor'
import { Directory } from './places'
import { Journal } from '../../src/gameplay/journal'

export class Island extends Adventure<Run,Gallery,Chase>{
 readonly book=new Directory()
 g:Gallery
 run:Run
 garden:Garden
 discovery:Discovery
 gait:Gait
 pip:Echo
 lens:Chase
 constructor(canvas:HTMLCanvasElement,journal:Journal,qa=false){
    super()
    const g=this.g=new Gallery(canvas,qa)
    g.lakeSight=new LakeSight(g.renderer)
    g.scene.matrixWorldAutoUpdate=false
    g.visibility.horizon=new Horizon(g.terraces)
    const run=this.run=new Run(new Floor(this.book,g.solids,obstructions,new Boughs(g.scene)),journal)
    this.garden=new Garden(g,run)
    this.discovery=new Discovery(g,run,{roseGarden:{node:rose(g.u,0),wide:.09,level:.76}})
    this.gait=new Gait(g.room.hero,run)
    this.pip=new Echo(g.room.spirit,{home,pipPerch})
    this.lens=new Chase(g.camera,run)
    g.open('lake')
    g.useIslandLook()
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
 override start(pan=true){
    this.props(true)
    this.g.shades.dirty()
    this.playing=true
    const {g,run}=this
    this.align(pan&&run.journal.checkpoint==='home')
    g.state.focus=0
    g.direct=t=>{
       g.focus.copy(run.showEnd?run.book.get('keeper').at:run.jan.story?run.jan.p:run.hero.p).y+=.423
       g.room.hero.node.visible=g.room.spirit.node.visible=!run.showEnd
       g.u.followTarget.value.set(g.focus.x,g.focus.y+.416,g.focus.z,1)
       g.room.hero.case.visible=run.journal.flags.has('melodica')&&run.trail.prize?.id!=='melodica'
       this.garden.render(t)
    }
 }
 protected override readonly motion=new Motion()
 protected readonly overture=undefined
 protected hour(clock:number){return hourAt(clock)}
 // Begin on all three sprouts. Leave room on one side for the island totals or
 // below the planter on a narrow phone.
 protected override farewell(ease:number,portrait:boolean,a:number){
    const b=this.run.book.get('keeper').at,reach=portrait?Math.max(7.34,3.628/a):Math.max(5.106,8.029/a)
    return {eye:new V(b.x+.607-.38*ease,b.y+1.493,b.z-reach+.384*ease),look:new V(b.x,b.y+1.627,b.z),fov:portrait?55.2:45.5}
 }
 protected override title(){
    const lens=this.g.camera,a=lens.aspect
    if(a<1.23){
       lens.fov=41+17*(1.23-a)
       lens.rotation.y=.221*clamp((1.23-a)*1.31)
       lens.rotation.x=-.106-.122*clamp((1.017-a)*2.31)
       lens.updateProjectionMatrix();lens.updateMatrixWorld()
    }
 }
}
