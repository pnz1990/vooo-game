import {skyArc} from '../game/sky'
import {Stage} from '../../src/render/stage'
import * as T from 'three'
import {V} from '../../src/math'
import {Solids} from '../../src/gameplay/solids'
import {colourTarget,pass} from '../../src/render/film'
import {globals,type Fields} from '../../src/render/field'
import {warmUp} from '../../src/render/warm'
import {Visibility} from '../../src/render/visibility'
import {firmament,shafts} from '../../src/render/firmament'
import {indoors,murky,type Glow} from './glow'
import {inTrunk} from './heartglow'
import {inBlossom} from '../stage/crown'
import {Mere} from './mere'
import {blossomise,petalUniforms,roofs,type Lamp} from './petal'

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
export class Heaven extends Stage{
   readonly petal:Fields
   readonly lit=colourTarget(1,1)
   readonly solids=new Solids(new T.Group())
   readonly focus=new V()
   readonly visibility=new Visibility(new T.Group(),new T.Group())
   private resolve:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
   private dome:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
   readonly mere:Mere
   direct?:(t:number)=>void
   // Is anything in sight that the sun shines on?
   sunny=true
   // A map nobody has drawn yet is no map: once is a must.
   private mapped=false
   constructor(canvas:HTMLCanvasElement,lamps:readonly Lamp[],glows:readonly Glow[],hearts:readonly Glow[],test=false){
      super(canvas,test,49,{sky:skyArc})
      this.petal=petalUniforms(lamps,glows,hearts)
      this.resolve=pass(veil,{...this.u,scene:{value:null},zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new V()},within:this.petal.within})
      this.scene.add(this.dome=firmament(this.u) as T.Mesh<T.BufferGeometry,T.ShaderMaterial>)
      this.beams.dress({PETAL:1},this.petal)
      this.mere=new Mere(this.u,this.petal,this.dome.material.uniforms)
      this.room.open('lake')
      this.shades.mid.set(2,58,34)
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
   // The paints are others under every roof. Those of the side of the gate he wakes on come first: with them one can
   // begin (`here`), and the rest is seen to behind his back.
   async warmAll(idle:()=>boolean,places:Record<Roof,T.Object3D>,first:Roof='open',here:()=>void=()=>{}){
      for(const below of [first,...(['open','hall','trunk'] as const).filter(k=>k!==first)]){
         const elsewhere=(Object.keys(places) as Roof[]).filter(k=>k!==below).map(k=>places[k])
         this.descend(below)
         await warmUp(this,idle,[...this.scene.children.filter(o=>!elsewhere.includes(o)&&(below==='open'||o!==this.dome)),this.mere.scene])
         if(below===first){here();await new Promise(r=>setTimeout(r,90))}
      }
   }
   protected resizePasses(w:number,h:number){this.lit.setSize(w,h);this.mere.resize(w,h)}
   draw(t=this.time){
      this.beginFrame(t)
      const {renderer,camera,scene,raw,meter,state}=this
      this.direct?.(t)
      const {within,woken,cored,bowered}=this.petal
      within.value=indoors(camera.position);cored.value=inTrunk(camera.position);bowered.value=inBlossom(camera.position)
      // Eyes open wide at night, but not in a hall that is as bright as day.
      this.lighting.layer('underground',within.value*woken.value)
      murky(this.petal,camera.position,state.haze)
      this.dome.visible=this.sunny
      this.settled()
      if(this.sunny||!this.mapped){
         this.mapped=true
         meter.begin('shadows')
         this.shades.draw(renderer,scene,this.focus,this.visibility)
         meter.end()
      }
      meter.begin('landscape')
      this.visibility.select(camera)
      this.expose(()=>{
         this.mere.draw(renderer,scene,camera,raw)
         meter.end()
         return raw.texture
      },{pass:this.resolve,into:this.lit})
   }
}
