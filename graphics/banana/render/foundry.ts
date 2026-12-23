import * as T from 'three'
import {V,damp,smooth} from '../../src/math'
import {Room} from '../../src/cast/room'
import {Film,colourTarget,pass} from '../../src/render/film'
import {globals,lights,type Fields} from '../../src/render/field'
import {Shades,LIVE} from '../../src/render/shadow'
import {Visibility} from '../../src/render/visibility'
import {Meter} from '../../src/render/meter'
import {makeSky} from '../../src/render/sky'
import {fresh} from '../../src/state'
import {beams,ochre,ochred,panesOf,setDay} from './ochre'
import type {Lamp} from '../stage/lamps'
import {door,indoors,mouth} from '../stage/plan'

// Between the picture and the film the beams are laid over it. What a beam
// adds between the eye and whatever is behind it is one sum per window.
const veil=globals+/*glsl*/`
   varying vec2 tex;
   uniform sampler2D scene,zMap;
   uniform mat4 unproject;
   uniform vec3 eye;
   uniform float inhall,lamped;
   ${beams}
   void main(){
      vec4 w=unproject*vec4(tex*2.-1.,2.*texture2D(zMap,tex).r-1.,1.);
      vec3 p=w.xyz/w.w-eye;
      float d=length(p);
      gl_FragColor=texture2D(scene,tex);
      gl_FragColor.rgb+=beams(p/d,d);
   }`

export class Foundry{
   readonly scene=new T.Scene()
   readonly state=fresh()
   readonly u=lights()
   readonly bank:Fields
   readonly camera=new T.PerspectiveCamera(49,1,.045,1850)
   readonly renderer:T.WebGLRenderer
   readonly film=new Film(this.u)
   readonly raw=colourTarget(1,1,true)
   readonly lit=colourTarget(1,1)
   readonly shades=new Shades(this.u)
   readonly room=new Room(this.u)
   readonly focus=new V()
   readonly meter:Meter
   readonly visibility=new Visibility(new T.Group(),new T.Group())
   readonly sky=makeSky(this.u)
   private resolve:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
   // What is only seen from inside, and what is only seen from outside.
   // Nobody sees both, except through a door.
   private inner:T.Mesh[]=[];private outer:T.Mesh[]=[]
   private seen={inner:true,outer:true}
   get sees():Readonly<{inner:boolean;outer:boolean}>{return this.seen}
   private frustum=new T.Frustum();private matrix=new T.Matrix4()
   private gaps:{box:T.Box3;open:()=>boolean}[]
   gate=0
   // The title is painted from a place where there is a wall in the story.
   staged=false
   // How much of the factory is awake. At night every lamp is lit, by day
   // only those of a machine that runs.
   awake=0
   time=0
   direct?:(t:number)=>void
   constructor(readonly canvas:HTMLCanvasElement,lamps:readonly Lamp[],test=false){
      this.bank=ochre(lamps)
      const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
      renderer.outputColorSpace=T.LinearSRGBColorSpace
      renderer.info.autoReset=false
      this.meter=new Meter(renderer)
      this.meter.enabled=test
      this.resolve=pass(veil,{...this.u,scene:{value:null},zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new V()},inhall:this.bank.inhall,lamped:this.bank.lamped,pane:{value:panesOf()},ajar:{value:0}})
      this.scene.add(this.room.group,this.sky)
      this.room.open('lake')
      this.shades.mid.set(50,14,-22)
      this.shades.register(this.room.hero.node,LIVE)
      this.shades.register(this.room.spirit.node,LIVE)
      const gap=(o:typeof door)=>new T.Box3(new V(o.x0,o.y0,-31.4),new V(o.x1,o.y1,-29.8))
      this.gaps=[{box:gap(door),open:()=>true},{box:gap(mouth),open:()=>this.gate>.02}]
   }
   // Call once everything is in the scene.
   ready(inner:readonly T.Object3D[],outer:readonly T.Object3D[]){
      const list=(roots:readonly T.Object3D[])=>{const l:T.Mesh[]=[];for(const r of roots)r.traverse(o=>{if(o instanceof T.Mesh)l.push(o)});return l}
      this.inner=list(inner);this.outer=[...list(outer),this.sky]
      ochred(this.scene,this.bank)
      this.shades.dirty()
   }
   // Half the world is behind a wall. Its shadows are still wanted, so only
   // the eye is told to pass over it.
   private look(){
      const {camera}=this,home=this.staged||indoors(camera.position.x,-camera.position.z,camera.position.y)
      camera.updateMatrixWorld()
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const through=this.gaps.some(g=>g.open()&&this.frustum.intersectsBox(g.box)&&g.box.distanceToPoint(camera.position)<140),inner=home||through,outer=!home||through
      this.bank.inhall.value=home?1:0
      const set=(l:T.Mesh[],on:boolean)=>{for(const m of l)on?m.layers.enable(0):m.layers.disable(0)}
      if(inner!==this.seen.inner){this.seen.inner=inner;set(this.inner,inner)}
      if(outer!==this.seen.outer){this.seen.outer=outer;set(this.outer,outer)}
   }
   async warm(idle:()=>boolean){
      const {renderer,scene,camera}=this,small=colourTarget(16,9,true)
      const into=<R>(draw:()=>R)=>{const before=renderer.getRenderTarget();renderer.setRenderTarget(small);const r=draw();renderer.setRenderTarget(before);return r}
      const every:T.Mesh[]=[...this.inner,...this.outer]
      for(const m of every)m.layers.enable(0)
      this.seen={inner:true,outer:true}
      await into(()=>renderer.compileAsync(scene,camera))
      if(idle()){
         const undo:(()=>void)[]=[]
         scene.traverse(o=>{if(!(o instanceof T.Mesh))return;const {frustumCulled,visible}=o,n=o instanceof T.InstancedMesh?o.count:0;undo.push(()=>{o.frustumCulled=frustumCulled;o.visible=visible;if(o instanceof T.InstancedMesh)o.count=n});o.frustumCulled=false;o.visible=true;if(o instanceof T.InstancedMesh)o.count=Math.max(1,n)})
         into(()=>renderer.render(scene,camera))
         for(const f of undo)f()
      }
      small.dispose()
   }
   resize(){
      const w=Math.max(1,Math.round(innerWidth*this.state.scale)),h=Math.max(1,Math.round(innerHeight*this.state.scale))
      if(this.canvas.width===w&&this.canvas.height===h&&this.raw.width===w&&this.raw.height===h)return
      this.renderer.setSize(w,h,false)
      this.canvas.style.width='100vw';this.canvas.style.height='100dvh'
      this.camera.aspect=w/h
      this.camera.updateProjectionMatrix()
      this.u.pixel.value.set(1/w,1/h)
      this.film.resize(w,h);this.raw.setSize(w,h);this.lit.setSize(w,h)
   }
   // How bright it is where the eye is. Whoever comes in from the quay sees
   // nothing at first, and then more and more.
   private pupil=0
   draw(t=this.time){
      const dt=Math.min(.1,Math.max(0,t-this.time))
      this.time=t
      const {renderer,camera,scene,raw,lit,meter,u,state}=this
      renderer.info.reset()
      meter.start()
      setDay(u,state,t,this.shades.cycling)
      this.look()
      this.direct?.(t)
      this.bank.lamped.value=Math.max(this.awake,smooth(.72,.18,u.day.value))
      this.pupil=dt>0?damp(this.pupil,this.bank.inhall.value,2.2,dt):this.bank.inhall.value
      u.exposure.value+=.14*this.pupil
      meter.begin('shadows')
      this.shades.draw(renderer,scene,this.focus,this.visibility)
      meter.end()
      meter.begin('landscape')
      this.visibility.select(camera)
      renderer.setRenderTarget(raw)
      renderer.render(scene,camera)
      meter.end()
      meter.begin('film')
      const q=this.resolve.material.uniforms
      q.scene.value=raw.texture;q.zMap.value=raw.depthTexture
      q.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
      q.eye.value.copy(camera.position);q.ajar.value=this.gate
      renderer.setRenderTarget(lit)
      renderer.render(this.resolve,camera)
      this.room.spirit.finish(renderer,camera,raw.depthTexture!)
      this.film.draw(renderer,camera,lit.texture,raw.depthTexture!)
      meter.end()
   }
}
