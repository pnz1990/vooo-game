import {WaterStage} from './waterStage'
import {Visibility} from './visibility'
import type {LakeSight} from './lakeSight'
import {berryLake,silverThreads} from '../world/falls'
import {basin} from '../world/basin'
import {lodge} from '../world/lodge'
import {trail} from '../world/trail'
import {elder} from '../world/elder'
import {pasture} from '../world/field'
import {littoral} from '../world/lilies'
import {grove} from '../world/grove'
import {Solids} from '../world/solids'
import {earth} from '../world/land'
import {soil,material} from './surface'
import {home} from '../world/layout'
import {valleyClouds} from '../world/mist'
import {alpine} from '../world/alpine'
import {makeSky} from './sky'
import {fresh} from '../state'
import {pose,glide,type Shot,viewFor} from '../views'

export class Gallery extends WaterStage{
 lakeSight?:LakeSight
 sky=makeSky(this.u)
 peaks=alpine(this.u)
 clouds=valleyClouds(this.u)
 terraces=earth(material(this.u,soil))
 rocks=basin(this.u)
 solids=new Solids(this.rocks)
 trees=grove(this.u,this.solids)
 pond=littoral(this.u,this.solids)
 grass=pasture(this.u,this.solids)
 bough=elder(this.u)
 way=trail(this.u,this.solids)
 inn=lodge(this.u)
 falls=silverThreads.build(this.u)
 focus=home.clone()
 visibility:Visibility
 view=viewFor('lake')
 direct?: (t:number)=>void
 constructor(canvas:HTMLCanvasElement,test=false){
    super(canvas,test,42,berryLake)
    this.scene.add(this.sky,this.peaks,this.clouds,this.terraces,this.rocks,this.falls,this.trees,this.pond,this.grass,this.bough,this.way,this.inn)
    for(const obj of [this.terraces,this.rocks,this.trees,this.pond,this.grass,this.bough,this.way,this.inn])this.shades.register(obj)
    this.visibility=new Visibility(this.trees,this.terraces,this.grass)
    this.open(this.view.name)
 }
 open(name:string,options:Shot={}){
   const preset=viewFor(name)
   this.view=preset
   Object.assign(this.state,fresh(),preset.settings,options.settings)
   this.time=options.time??0
   this.resize()
   pose(this.camera,{...preset,...options})
   if(preset.name==='flight')glide(this.camera,this.time)
   const {camera,focus}=this
   if(preset.name==='lake')focus.copy(home)
   else camera.getWorldDirection(focus).multiplyScalar(7).add(camera.position)
   this.room.open(preset.name)
   if(this.room.active)focus.copy(this.room.target)
   this.sky.visible=this.peaks.visible=this.clouds.visible=!this.room.active
   this.inn.visible=this.way.visible=this.bough.visible=this.grass.visible=this.pond.visible=this.trees.visible=!this.room.active&&preset.name!=='terrain'&&preset.name!=='sky'
   this.terraces.visible=this.rocks.visible=this.falls.visible=!this.room.active&&preset.name!=='sky'
   this.lake.pulses.forEach(v=>v.set(0,0,0,0))
   this.lake.end=0
   this.shades.dirty()
   this.lake.last=-100
 }
 draw(t=this.time){
   this.beginFrame(t)
   const {u}=this
   if(this.room.active)u.keyLight.value.set(-.54,.73,.51).normalize()
   if(this.direct)this.direct(t)
   else if(this.room.moving)this.room.study.draw(t)
   else{
      if(this.room.hero.node.visible)this.room.hero.idle(t,this.room.outdoors)
      if(this.room.spirit.node.visible)this.room.spirit.animate(t,0,this.room.outdoors?.762:0)
   }
   this.drawWater(this.focus,this.visibility,this.direct?this.lakeSight:undefined)
 }
 shot(options:Shot={}){
   this.open(options.name||'lake',options)
   this.draw()
   return this.meter.report()
 }
}
