import * as T from 'three'
import {Room} from '../cast/room'
import {Visibility} from './visibility'
import {Lake} from './lake'
import type {LakeSight} from './lakeSight'
import {Shades,LIVE} from './shadow'
import {waterfall} from '../world/falls'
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
import {lights,setLight} from './field'
import {Film,colourTarget} from './film'
import {fresh} from '../state'
import {Meter} from './meter'
import {pose,glide,type Shot,viewFor} from '../views'

export class Gallery{
 scene=new T.Scene()
 state=fresh()
 u=lights()
 camera=new T.PerspectiveCamera(42,1,.045,1850)
 renderer:T.WebGLRenderer
 film=new Film(this.u)
 raw=colourTarget(1,1,true)
 shades=new Shades(this.u)
 lake=new Lake(this.u)
 lakeSight?:LakeSight
 room=new Room(this.u)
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
 falls=waterfall(this.u)
 focus=home.clone()
 meter:Meter
 visibility:Visibility
 view=viewFor('lake')
 time=0
 direct?: (t:number)=>void
 constructor(readonly canvas:HTMLCanvasElement,test=false){
    const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
    renderer.outputColorSpace=T.LinearSRGBColorSpace
    renderer.info.autoReset=false
    this.meter=new Meter(renderer)
    this.meter.enabled=test
    this.scene.add(this.room.group,this.sky,this.peaks,this.clouds,this.terraces,this.rocks,this.falls,this.trees,this.pond,this.grass,this.bough,this.way,this.inn)
    for(const obj of [this.terraces,this.rocks,this.trees,this.pond,this.grass,this.bough,this.way,this.inn])this.shades.register(obj)
    this.shades.register(this.room.hero.node,LIVE)
    this.shades.register(this.room.spirit.node,LIVE)
    this.visibility=new Visibility(this.trees,this.terraces,this.grass)
    this.open(this.view.name)
 }
 resize(){
   const w=Math.max(1,Math.round(innerWidth*this.state.scale)),h=Math.max(1,Math.round(innerHeight*this.state.scale))
   if(this.canvas.width!==w||this.canvas.height!==h||this.raw.width!==w||this.raw.height!==h){
     this.renderer.setSize(w,h,false)
     this.canvas.style.width='100vw'
     this.canvas.style.height='100dvh'
     this.camera.aspect=w/h
     this.camera.updateProjectionMatrix()
     this.u.pixel.value.set(1/w,1/h)
     this.film.resize(w,h)
     this.lake.resize(w,h)
     this.lake.last=-100
     this.raw.setSize(w,h)
   }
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
   this.time=t
   const {renderer,camera,scene,lake,raw,meter,u,state}=this
   renderer.info.reset()
   meter.start()
   setLight(u,state,t,this.shades.cycling)
   if(this.room.active)u.keyLight.value.set(-.54,.73,.51).normalize()
   if(this.direct)this.direct(t)
   else if(this.room.moving)this.room.study.draw(t)
   else{
      if(this.room.hero.node.visible)this.room.hero.idle(t,this.room.outdoors)
      if(this.room.spirit.node.visible)this.room.spirit.animate(t,0,this.room.outdoors?.762:0)
   }
   // Shadows, the reflected view and the colour pass share this pose.
   if(!scene.matrixWorldAutoUpdate)scene.updateMatrixWorld()
   meter.begin('shadows')
   this.shades.draw(renderer,scene,this.focus,this.visibility)
   meter.end()
   meter.begin('mirror')
   const test=this.direct&&state.reflection?this.lakeSight:undefined
   if(test&&!test.visible(camera))u.reflection.value=0
   if(!this.room.active)lake.prepare(renderer,scene,camera,this.visibility,test?.rect)
   meter.end()
   meter.begin('landscape')
   if(!this.room.active)this.visibility.select(camera)
   renderer.setRenderTarget(raw)
   renderer.render(scene,camera)
   test?.sample(camera,raw.depthTexture!)
   meter.end()
   meter.begin('water')
   const result=this.room.active?raw.texture:lake.draw(renderer,camera,raw)
   this.room.spirit.finish(renderer,camera,raw.depthTexture!)
   meter.end()
   meter.begin('film')
   this.film.draw(renderer,camera,result,raw.depthTexture!)
   meter.end()
 }
 shot(options:Shot={}){
   this.open(options.name||'lake',options)
   this.draw()
   return this.meter.report()
 }
}
