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
import {indoors,murky,type Glow} from './glow'
import {inTrunk} from './heartglow'
import {inBlossom} from '../stage/crown'
import {Mere} from './mere'
import {blossomise,petalUniforms,roofs,setDay,type Lamp} from './petal'

// The other chapters bend or mirror the picture before it goes to the film.
// Here the same step lays the morning's long shafts over the distance.
const veil=globals+/*glsl*/`
   varying vec2 tex;
   uniform sampler2D scene,zMap;
   uniform mat4 unproject;
   uniform vec3 eye;
   uniform float within;
   ${shafts}
   void main(){
      vec4 w=unproject*vec4(tex*2.-1.,2.*texture2D(zMap,tex).r-1.,1.);
      vec3 p=w.xyz/w.w-eye;
      float d=length(p);
      gl_FragColor=texture2D(scene,tex);
      float reach=smoothstep(24.,260.,d);
      if(reach>0.&&day>0.&&(within<.5||d>55.))gl_FragColor.rgb+=shafts(p/d)*reach;
   }`

export type Roof='open'|'hall'|'trunk'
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
   private dome:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
   readonly mere:Mere
   time=0
   direct?:(t:number)=>void
   // Is anything in sight that the sun shines on?
   sunny=true
   // A map nobody has drawn yet is no map: once is a must.
   private mapped=false
   constructor(readonly canvas:HTMLCanvasElement,lamps:readonly Lamp[],glows:readonly Glow[],hearts:readonly Glow[],test=false){
      this.petal=petalUniforms(lamps,glows,hearts)
      const renderer=this.renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',preserveDrawingBuffer:test})
      renderer.outputColorSpace=T.LinearSRGBColorSpace
      renderer.info.autoReset=false
      this.meter=new Meter(renderer)
      this.meter.enabled=test
      this.resolve=pass(veil,{...this.u,scene:{value:null},zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new V()},within:this.petal.within})
      this.scene.add(this.room.group,this.dome=firmament(this.u) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>)
      this.mere=new Mere(this.u,this.petal,this.dome.material.uniforms)
      this.room.open('lake')
      this.shades.mid.set(2,58,34)
      this.shades.register(this.room.hero.node,LIVE)
      this.shades.register(this.room.spirit.node,LIVE)
   }
   // Paints that are used both under the sky and under a roof, and which roof
   // they know about at the moment. Nobody pays for one out in the open.
   private common:T.ShaderMaterial[]=[]
   private below:Roof='open'
   // Call once everything is in the scene.
   bloom(open:readonly T.Object3D[],hall:readonly T.Object3D[],trunk:readonly T.Object3D[]=[]){
      this.common=blossomise(this.scene,this.petal,[this.dome,...open],hall,trunk)
      this.shades.dirty()
   }
   descend(below:Roof){
      if(below===this.below)return
      this.below=below
      for(const m of this.common){
         delete m.defines.HOLLOWS;delete m.defines.HEART
         if(below!=='open')Object.assign(m.defines,roofs[below])
         m.needsUpdate=true
      }
   }
   // Build every paint and hand over every mesh while the title is up, or
   // the first tree to come into view holds the picture until it is linked.
   // The side of the gate he wakes on comes first. Once play has begun, the
   // rest is handed over a few pieces at a time.
   async warm(idle:()=>boolean,places:Record<Roof,T.Object3D>,first:Roof='open',here:()=>void=()=>{}){
      const {renderer,scene,camera}=this,small=colourTarget(16,9,true)
      const into=<R>(draw:()=>R)=>{
         const before=renderer.getRenderTarget()
         renderer.setRenderTarget(small)
         const result=draw()
         renderer.setRenderTarget(before)
         return result
      }
      // A stand-in for a mesh in one of its paints.
      const twin=(o:T.Mesh,paint:T.Material)=>{
         if(!(o instanceof T.InstancedMesh))return new T.Mesh(o.geometry,paint)
         const q=new T.InstancedMesh(o.geometry,paint,0)
         q.instanceMatrix=o.instanceMatrix;q.instanceColor=o.instanceColor;q.count=1
         return q
      }
      for(const below of [first,...(['open','hall','trunk'] as const).filter(k=>k!==first)]){
         const elsewhere=(Object.keys(places) as Roof[]).filter(k=>k!==below).map(k=>places[k])
         const roots=scene.children.filter(o=>!elsewhere.includes(o)&&(below==='open'||o!==this.dome)),spare=new T.Group(),all:T.Mesh[]=[],seen=new Set<T.Material>()
         for(const root of roots)root.traverse(o=>{
            if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh)return
            all.push(twin(o,([o.material].flat() as T.Material[])[0]))
            for(const m of (o.userData.paints??[]) as T.Material[])if(!seen.has(m)){seen.add(m);spare.add(twin(o,m))}
         })
         for(const o of [...all,...spare.children])o.frustumCulled=false
         this.descend(below)
         await Promise.all(into(()=>[...roots,spare,this.mere.scene].map(o=>renderer.compileAsync(o,camera,scene))))
         if(idle()){
            const was:(()=>void)[]=[]
            for(const o of scene.children)if(!roots.includes(o)){const {visible}=o;was.push(()=>{o.visible=visible});o.visible=false}
            for(const root of roots)root.traverse(o=>{
               const {visible,frustumCulled}=o,{mask}=o.layers,count=o instanceof T.InstancedMesh?o.count:0
               was.push(()=>{o.visible=visible;o.frustumCulled=frustumCulled;o.layers.mask=mask;if(o instanceof T.InstancedMesh)o.count=count})
               o.visible=true;o.frustumCulled=false;o.layers.enable(0)
               if(o instanceof T.InstancedMesh)o.count=Math.max(1,count)
            })
            this.descend(below)
            into(()=>{renderer.render(scene,camera);renderer.render(spare,camera)})
            for(const undo of was)undo()
         }else for(const list=[...all,...spare.children];list.length;){
            const some=new T.Group()
            some.add(...list.splice(0,6))
            await new Promise(requestAnimationFrame)
            into(()=>renderer.render(some,camera))
         }
         // Enough to begin with. The others are seen to behind his back.
         if(below===first){here();await new Promise(r=>setTimeout(r,90))}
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
      this.raw.setSize(w,h);this.lit.setSize(w,h);this.mere.resize(w,h)
   }
   draw(t=this.time){
      this.time=t
      const {renderer,camera,scene,raw,lit,meter,u,state}=this
      renderer.info.reset()
      meter.start()
      setDay(u,state,t,this.shades.cycling)
      this.direct?.(t)
      const {within,woken,cored,bowered}=this.petal
      within.value=indoors(camera.position);cored.value=inTrunk(camera.position);bowered.value=inBlossom(camera.position)
      // Eyes open wide at night, but not in a hall that is as bright as day.
      u.exposure.value-=.44*(1-u.day.value)*within.value*woken.value
      murky(this.petal,camera.position,state.haze)
      this.dome.visible=this.sunny
      if(this.sunny||!this.mapped){
         this.mapped=true
         meter.begin('shadows')
         this.shades.draw(renderer,scene,this.focus,this.visibility)
         meter.end()
      }
      meter.begin('landscape')
      this.visibility.select(camera)
      renderer.setRenderTarget(raw)
      renderer.render(scene,camera)
      this.mere.draw(renderer,camera,raw)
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
