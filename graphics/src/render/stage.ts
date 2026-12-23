import * as T from 'three'
import {Room} from '../cast/room'
import {islandLook} from './style'
import {fresh} from '../state'
import {lights} from './field'
import {Film,colourTarget} from './film'
import {Meter} from './meter'
import {LIVE,Shades} from './shadow'

// One set of textures, light uniforms and post-processing resources per
// active canvas. Islands own their scenery and any intermediate passes.
export abstract class Stage{
   readonly scene=new T.Scene()
   readonly state=fresh()
   readonly u=lights()
   readonly camera:T.PerspectiveCamera
   readonly renderer:T.WebGLRenderer
   readonly film=new Film(this.u)
   readonly raw=colourTarget(1,1,true)
   readonly shades=new Shades(this.u)
   readonly room=new Room(this.u)
   readonly meter:Meter

   protected constructor(readonly canvas:HTMLCanvasElement,test:boolean,fov=49){
      this.camera=new T.PerspectiveCamera(fov,1,.045,1850)
      const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
      renderer.outputColorSpace=T.LinearSRGBColorSpace
      renderer.info.autoReset=false
      this.meter=new Meter(renderer)
      this.meter.enabled=test
      this.scene.add(this.room.group)
      this.shades.register(this.room.hero.node,LIVE)
      this.shades.register(this.room.spirit.node,LIVE)
   }

   useIslandLook(){
      Object.assign(this.state,islandLook)
      this.shades.cycling=true
   }

   resize(){
      const w=Math.max(1,Math.round(innerWidth*this.state.scale)),h=Math.max(1,Math.round(innerHeight*this.state.scale))
      if(this.canvas.width===w&&this.canvas.height===h&&this.raw.width===w&&this.raw.height===h)return
      this.renderer.setSize(w,h,false)
      this.canvas.style.width='100vw'
      this.canvas.style.height='100dvh'
      this.camera.aspect=w/h
      this.camera.updateProjectionMatrix()
      this.u.pixel.value.set(1/w,1/h)
      this.film.resize(w,h)
      this.raw.setSize(w,h)
      this.resizePasses(w,h)
   }
   protected abstract resizePasses(w:number,h:number):void
}
