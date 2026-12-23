import * as T from 'three'
import {V} from '../../src/math'
import {Room} from '../../src/cast/room'
import {Film,colourTarget} from '../../src/render/film'
import {lights,setLight} from '../../src/render/field'
import {Lake} from '../../src/render/lake'
import {Shades,LIVE} from '../../src/render/shadow'
import {makeSky} from '../../src/render/sky'
import {Visibility} from '../../src/render/visibility'
import {Meter} from '../../src/render/meter'
import {fresh} from '../../src/state'

// The little sea. The same light, water, sky and film as on the islands,
// around models of them.
export class Vista{
   readonly scene=new T.Scene()
   readonly state=fresh()
   readonly u=lights()
   readonly camera=new T.PerspectiveCamera(36,1,.1,1850)
   readonly renderer:T.WebGLRenderer
   readonly film=new Film(this.u)
   readonly raw=colourTarget(1,1,true)
   readonly shades=new Shades(this.u)
   readonly lake=new Lake(this.u)
   readonly room=new Room(this.u)
   readonly sky=makeSky(this.u)
   readonly focus=new V()
   readonly meter:Meter
   private visibility=new Visibility(new T.Group(),new T.Group())
   time=0
   constructor(readonly canvas:HTMLCanvasElement,test=false){
      const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
      renderer.outputColorSpace=T.LinearSRGBColorSpace
      renderer.info.autoReset=false
      this.meter=new Meter(renderer)
      this.meter.enabled=test
      this.u.viewNear.value=this.camera.near
      // No fall runs into this sea.
      this.lake.surface.material.defines={...this.lake.surface.material.defines,CALM:1}
      this.scene.add(this.room.group,this.sky)
      this.room.open('lake')
      this.shades.register(this.room.hero.node,LIVE)
      this.shades.register(this.room.spirit.node,LIVE)
      Object.assign(this.state,{hour:16.7,wind:.2,glow:.6,waves:.5,haze:.8})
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
      this.film.resize(w,h);this.lake.resize(w,h);this.lake.last=-100
      this.raw.setSize(w,h)
   }
   draw(t:number){
      this.time=t
      const {renderer,camera,scene,lake,raw,meter,u,state}=this
      renderer.info.reset()
      meter.start()
      setLight(u,state,t)
      meter.begin('shadows')
      this.shades.draw(renderer,scene,this.focus,this.visibility)
      meter.end()
      meter.begin('mirror')
      lake.prepare(renderer,scene,camera,this.visibility)
      meter.end()
      meter.begin('landscape')
      this.visibility.select(camera)
      renderer.setRenderTarget(raw)
      renderer.render(scene,camera)
      meter.end()
      meter.begin('water')
      const result=lake.draw(renderer,camera,raw)
      this.room.spirit.finish(renderer,camera,raw.depthTexture!)
      meter.end()
      meter.begin('film')
      this.film.draw(renderer,camera,result,raw.depthTexture!)
      meter.end()
   }
}
