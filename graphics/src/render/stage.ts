import * as T from 'three'
import {Room} from '../cast/room'
import {islandLook} from './style'
import {fresh} from '../state'
import {lights} from './field'
import {Lighting,type LightingProfile} from './lighting'
import {Film,colourTarget} from './film'
import {Meter} from './meter'
import {LIVE,Shades} from './shadow'

// One set of textures, light uniforms and post-processing resources per
// active canvas. Islands own their scenery and any intermediate passes.
export abstract class Stage{
   readonly scene=new T.Scene()
   readonly state=fresh()
   readonly u=lights()
   readonly lighting:Lighting
   time=0
   readonly camera:T.PerspectiveCamera
   readonly renderer:T.WebGLRenderer
   readonly film=new Film(this.u)
   readonly raw=colourTarget(1,1,true)
   readonly shades=new Shades(this.u)
   readonly room=new Room(this.u)
   readonly meter:Meter

   protected constructor(readonly canvas:HTMLCanvasElement,test:boolean,fov=49,profile:LightingProfile={}){
      this.lighting=new Lighting(this.u,profile)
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

   protected beginFrame(t:number){
      this.renderer.info.reset()
      this.meter.start()
      this.lighting.begin(this.state,t,this.shades.cycling,t-this.time)
      this.time=t
   }

   /** Combine a depth-aware atmospheric pass, Pip's halo and the common film. */
   protected resolveFrame(pass:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,target:T.WebGLRenderTarget,colour:T.Texture=this.raw.texture){
      const {raw,renderer,camera,meter}=this,q=pass.material.uniforms
      meter.begin('film')
      q.scene.value=colour
      q.zMap.value=raw.depthTexture
      q.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
      q.eye.value.copy(camera.position)
      renderer.setRenderTarget(target)
      renderer.render(pass,camera)
      this.room.spirit.finish(renderer,camera,raw.depthTexture!)
      this.film.draw(renderer,camera,target.texture,raw.depthTexture!)
      meter.end()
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
