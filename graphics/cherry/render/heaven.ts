import * as T from 'three'
import {V} from '../../src/math'
import {Room} from '../../src/cast/room'
import {Solids} from '../../src/world/solids'
import {Film,colourTarget,pass} from '../../src/render/film'
import {globals,lights,type Fields} from '../../src/render/field'
import {Shades,LIVE} from '../../src/render/shadow'
import {Visibility} from '../../src/render/visibility'
import {Meter} from '../../src/render/meter'
import {fresh} from '../../src/state'
import {firmament,shafts} from './firmament'
import {blossomise,petalUniforms,setDay,type Lamp} from './petal'

// The other chapters bend or mirror the picture before it goes to the film.
// Here the same step lays the morning's long shafts over the distance.
const veil=globals+/*glsl*/`
   varying vec2 tex;
   uniform sampler2D scene,zMap;
   uniform mat4 unproject;
   uniform vec3 eye;
   ${shafts}
   void main(){
      vec4 w=unproject*vec4(tex*2.-1.,2.*texture2D(zMap,tex).r-1.,1.);
      vec3 p=w.xyz/w.w-eye;
      float d=length(p);
      gl_FragColor=texture2D(scene,tex);
      float reach=smoothstep(24.,260.,d);
      if(reach>0.&&day>0.)gl_FragColor.rgb+=shafts(p/d)*reach;
   }`

export class Heaven{
   readonly scene=new T.Scene()
   readonly state=fresh()
   readonly u=lights()
   readonly petal:Fields
   readonly camera=new T.PerspectiveCamera(49,1,.045,1850)
   readonly renderer:T.WebGLRenderer
   readonly film=new Film(this.u)
   readonly raw=colourTarget(1,1,true)
   readonly lit=colourTarget(1,1)
   readonly shades=new Shades(this.u)
   readonly room=new Room(this.u)
   readonly solids=new Solids(new T.Group())
   readonly focus=new V()
   readonly meter:Meter
   readonly visibility=new Visibility(new T.Group(),new T.Group())
   private resolve:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
   time=0
   direct?:(t:number)=>void
   constructor(readonly canvas:HTMLCanvasElement,lamps:readonly Lamp[],test=false){
      this.petal=petalUniforms(lamps)
      const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
      renderer.outputColorSpace=T.LinearSRGBColorSpace
      renderer.info.autoReset=false
      this.meter=new Meter(renderer)
      this.meter.enabled=test
      this.resolve=pass(veil,{...this.u,scene:{value:null},zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new V()}})
      this.scene.add(this.room.group,firmament(this.u))
      this.room.open('lake')
      this.shades.mid.set(2,58,34)
      this.shades.register(this.room.hero.node,LIVE)
      this.shades.register(this.room.spirit.node,LIVE)
   }
   // Call once everything is in the scene.
   bloom(){blossomise(this.scene,this.petal);this.shades.dirty()}
   // Build every paint and hand over every mesh while the title is up, or
   // the first tree to come into view holds the picture until it is linked.
   async warm(idle:()=>boolean){
      const {renderer,scene,camera}=this,small=colourTarget(16,9,true),spare=new T.Group(),seen=new Set<T.Material>()
      scene.traverse(o=>{
         if(o instanceof T.Mesh)for(const m of (o.userData.paints??[]) as T.Material[])if(!seen.has(m)){
            seen.add(m)
            const twin=new T.Mesh(o.geometry,m)
            twin.frustumCulled=false
            spare.add(twin)
         }
      })
      const into=<R>(draw:()=>R)=>{
         const before=renderer.getRenderTarget()
         renderer.setRenderTarget(small)
         const result=draw()
         renderer.setRenderTarget(before)
         return result
      }
      await Promise.all(into(()=>[renderer.compileAsync(scene,camera),renderer.compileAsync(spare,camera,scene)]))
      if(idle()){
         const was:(()=>void)[]=[]
         scene.traverse(o=>{
            const {visible,frustumCulled}=o,count=o instanceof T.InstancedMesh?o.count:0
            was.push(()=>{o.visible=visible;o.frustumCulled=frustumCulled;if(o instanceof T.InstancedMesh)o.count=count})
            o.visible=true;o.frustumCulled=false
            if(o instanceof T.InstancedMesh)o.count=Math.max(1,count)
         })
         into(()=>{renderer.render(scene,camera);renderer.render(spare,camera)})
         for(const undo of was)undo()
      }
      small.dispose()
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
      this.raw.setSize(w,h);this.lit.setSize(w,h)
   }
   draw(t=this.time){
      this.time=t
      const {renderer,camera,scene,raw,lit,meter,u,state}=this
      renderer.info.reset()
      meter.start()
      setDay(u,state,t,this.shades.cycling)
      this.direct?.(t)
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
      q.eye.value.copy(camera.position)
      renderer.setRenderTarget(lit)
      renderer.render(this.resolve,camera)
      this.room.spirit.finish(renderer,camera,raw.depthTexture!)
      this.film.draw(renderer,camera,lit.texture,raw.depthTexture!)
      meter.end()
   }
}
