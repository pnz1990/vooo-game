import {Stage} from '../../src/render/stage'
import * as T from 'three'
import {V} from '../../src/math'
import {earth} from '../../src/world/land'
import {Solids} from '../../src/world/solids'
import {colourTarget,pass} from '../../src/render/film'
import {globals,setLight,type Fields} from '../../src/render/field'
import {makeSky} from '../../src/render/sky'
import {Sight} from './sight'
import {raise} from '../stage/mountain'
import {ashUniforms,crust,kindle} from './ash'
import {drifting} from './embers'
import {fumaroles} from './mist'
import {plume} from './plume'

// Berry's gallery without a lake. The water passes are replaced by a single
// resolve that bends the picture where hot air stands over the lava.
const shimmer=globals+/*glsl*/`
   varying vec2 tex;
   uniform sampler2D scene,zMap;
   uniform mat4 unproject;
   uniform vec3 eye;
   float far(float z){float n=2.*z-1.;return 2.*viewNear*viewFar/(viewFar+viewNear-n*(viewFar-viewNear));}
   void main(){
      vec2 q=tex;
      vec4 w=unproject*vec4(q*2.-1.,2.*texture2D(zMap,q).r-1.,1.);
      vec3 p=w.xyz/w.w;
      vec4 plan=forge(p);
      float d=distance(p,eye);
      float air=plan.r*exp(-max(0.,p.y-plan.g*50.)*.5)*smoothstep(3.,14.,d)*(1.-smoothstep(70.,120.,d));
      vec2 bend=texture2D(randomField,vec2(p.x*.11+p.z*.07,p.y*.19-t*.21)).gb-.5;
      q+=bend*air*vec2(.0055,.008);
      gl_FragColor=texture2D(scene,clamp(q,.001,.999));
   }`

export class Forge extends Stage{
   readonly ash:Fields=ashUniforms()
   readonly bent=colourTarget(1,1)
   readonly sky=makeSky(this.u)
   readonly terraces:T.Group
   readonly solids=new Solids(new T.Group())
   readonly embers:ReturnType<typeof drifting>
   readonly focus=new V()
   readonly visibility:Sight
   private resolve:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
   time=0
   direct?:(t:number)=>void
   constructor(canvas:HTMLCanvasElement,test=false){
      super(canvas,test)
      raise()
      this.terraces=earth(crust(this.u))
      this.embers=drifting(this.u)
      this.resolve=pass(shimmer,{...this.u,...this.ash,scene:{value:null},zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new V()}})
      this.resolve.material.defines={ASH:1}
      this.scene.add(this.sky,this.terraces,plume(this.u),fumaroles(this.u),this.embers.mesh)
      this.room.open('lake')
      this.shades.mid.set(4,14,-66)
      this.shades.register(this.terraces)
      this.visibility=new Sight(this.terraces)
   }
   // Call once everything is in the scene.
   kindle(){kindle(this.scene,this.ash);this.shades.dirty()}
   // Build every paint and hand over every mesh while the title is up. The
   // first strawberry or geyser to come into view would otherwise hold the
   // picture until its program is linked.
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
   protected resizePasses(w:number,h:number){this.bent.setSize(w,h)}
   draw(t=this.time){
      this.time=t
      const {renderer,camera,scene,raw,bent,meter,u,state}=this
      renderer.info.reset()
      meter.start()
      setLight(u,state,t,this.shades.cycling)
      this.direct?.(t)
      this.embers.drift(camera.position,t)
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
      renderer.setRenderTarget(bent)
      renderer.render(this.resolve,camera)
      this.room.spirit.finish(renderer,camera,raw.depthTexture!)
      this.film.draw(renderer,camera,bent.texture,raw.depthTexture!)
      meter.end()
   }
}
