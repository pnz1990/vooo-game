import * as T from 'three'
import {Room} from '../cast/room'
import {islandLook} from './style'
import {fresh} from '../state'
import {lights} from './field'
import {Lighting,type LightingProfile} from './lighting'
import {Film,colourTarget} from './film'
import {Meter} from './meter'
import {Afterimage} from './afterimage'
import {Aura} from './aura'
import {Beams} from './beams'
import {LIVE,Shades} from './shadow'
import {warmUp} from './warm'
import {settle} from './settle'
import {Watch} from './watch'
import {Painter} from '../gpu/painter'

/** No picture has more points than this, neither the one that is painted nor the one that is seen. */
const most=3840*2160
/** Points of the canvas for one of the window: as many as the screen has, but no more than anybody can tell apart. */
export function density(wide:number,high:number,screen:number){
   return Math.min(Math.max(1,screen||1),2,Math.max(1,Math.sqrt(most/(wide*high))))
}

// One set of textures, light uniforms and post-processing resources per
// active canvas. Islands own their scenery and any intermediate passes.
export abstract class Stage{
   readonly scene=new T.Scene()
   readonly state=fresh()
   readonly u=lights()
   readonly lighting:Lighting
   time=0
   readonly camera:T.PerspectiveCamera
   readonly renderer:Painter
   readonly film=new Film(this.u)
   /** What the scene is painted into. It has fewer points than the canvas: `afterimage` makes one sharp picture out of many. */
   readonly raw=colourTarget(1,1,true)
   readonly afterimage:Afterimage
   readonly aura:Aura
   readonly beams:Beams
   readonly shades=new Shades(this.u)
   readonly room=new Room(this.u)
   readonly meter:Meter
   private readonly watch=new Watch()

   protected constructor(readonly canvas:HTMLCanvasElement,test:boolean,fov=49,profile:LightingProfile={}){
      this.lighting=new Lighting(this.u,profile)
      this.camera=new T.PerspectiveCamera(fov,1,.045,1850)
      const renderer=this.renderer=new Painter(canvas,this.u)
      renderer.info.autoReset=false
      this.afterimage=new Afterimage(this.u,renderer);renderer.followed=this.raw
      this.aura=new Aura(this.u,renderer);this.beams=new Beams(this.u,renderer)
      this.meter=new Meter(renderer)
      this.meter.enabled=test
      // Everything stands where it stands for the whole of a picture, shadows and mirrors included: see `settled`.
      this.scene.matrixWorldAutoUpdate=false
      this.scene.add(this.room.group)
      this.shades.register(this.room.hero.node,LIVE)
      this.shades.register(this.room.spirit.node,LIVE)
   }

   useIslandLook(){
      Object.assign(this.state,islandLook)
      this.shades.cycling=true
   }

   /** Orders every paint of the next picture from the card, all at once, and is done when they are there. Nothing is painted. */
   rehearse(draw:()=>void){
      const all=this.renderer.rehearse(draw)
      this.shades.dirty();this.afterimage.forget()
      return all
   }

   /** While the title is up: everything there is on this island, so that nothing has to be made when he comes round a corner. */
   warm(idle:()=>boolean){return warmUp(this,idle)}

   protected beginFrame(t:number){
      this.renderer.info.reset()
      this.meter.start()
      this.lighting.begin(this.state,t,this.shades.cycling,t-this.time)
      this.time=t
   }

   /** Whatever moves in this picture has moved. */
   protected settled(){settle(this.scene)}

   /** From the lens to the screen, the same on every island. `paint` leaves the solid things in `raw` and answers with the
    * picture; `air` may lay something over it that has to know how far away everything is, into a canvas of its own. */
   protected expose(paint:()=>T.Texture,air?:{pass:T.Mesh<T.BufferGeometry,T.ShaderMaterial>;into:T.WebGLRenderTarget}){
      const {raw,renderer,camera,meter,afterimage,film,u,canvas}=this
      afterimage.shake(camera,raw.width,raw.height)
      // Between how far away everything is and what colour it has, the things of this picture light each other up.
      this.aura.before(afterimage.last);u.neighbourOn.value=1
      renderer.between=()=>this.aura.update(camera,raw.depthTexture!)
      let colour=paint()
      renderer.between=undefined;u.neighbourOn.value=0
      meter.begin('film')
      if(air){
         const q=air.pass.material.uniforms
         q.scene.value=colour
         q.zMap.value=raw.depthTexture
         q.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
         q.eye.value.copy(camera.position)
         renderer.setRenderTarget(air.into)
         renderer.render(air.pass,camera)
         colour=air.into.texture
      }
      if(!this.room.active&&!(afterimage.sea&&camera.position.y<this.u.tide.value))this.beams.draw(camera,raw.depthTexture!,colour)
      this.room.spirit.finish(renderer,camera,raw.depthTexture!)
      const whole=afterimage.resolve(camera,colour,raw)
      this.aura.keep(afterimage.lens)
      u.pixel.value.set(1/canvas.width,1/canvas.height)
      film.draw(renderer,camera,whole,raw.depthTexture!)
      u.pixel.value.set(1/raw.width,1/raw.height)
      meter.end();meter.finish()
      // The picture is complete: off it goes, so that whoever looks at the canvas now sees it.
      const wait=renderer.rehearsing?undefined:this.watch.look(()=>renderer.free(),renderer.shown,raw.texture,whole)
      renderer.flush();wait?.()
   }

   /** The canvas has as many points as the screen, and `state.scale` says how many of them, along each side, are painted anew every time. */
   resize(){
      const dense=density(innerWidth,innerHeight,devicePixelRatio),wide=Math.max(1,Math.round(innerWidth*dense)),high=Math.max(1,Math.round(innerHeight*dense))
      const s=Math.min(this.state.scale,Math.sqrt(most/(wide*high))),w=Math.max(1,Math.round(wide*s)),h=Math.max(1,Math.round(high*s))
      if(this.canvas.width===wide&&this.canvas.height===high&&this.raw.width===w&&this.raw.height===h)return
      if(this.canvas.width!==wide||this.canvas.height!==high){
         this.renderer.setSize(wide,high,false)
         this.canvas.style.width='100vw'
         this.canvas.style.height='100dvh'
         this.film.resize(wide,high)
         this.afterimage.resize(wide,high)
      }
      this.camera.aspect=wide/high
      this.camera.updateProjectionMatrix()
      this.u.pixel.value.set(1/w,1/h)
      this.raw.setSize(w,h);this.aura.resize(w,h);this.beams.resize(w,h)
      this.resizePasses(w,h)
   }
   protected abstract resizePasses(w:number,h:number):void
}
