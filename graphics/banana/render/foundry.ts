import {behindHouse} from './ridge'
import {skyArc} from '../game/sky'
import {Stage} from '../../src/render/stage'
import * as T from 'three'
import {V,mix,smooth} from '../../src/math'
import {colourTarget,pass} from '../../src/render/film'
import {globals,type Fields} from '../../src/render/field'
import {Visibility} from '../../src/render/visibility'
import {makeSky} from '../../src/render/sky'
import {Lake} from '../../src/render/lake'
import {beams,houses,ochre,ochred,type House} from './ochre'
import type {Lamp} from '../stage/lamps'
import {chamber,doorway,skylight} from '../stage/roofs'
import {arch,cellarY,deepIn,door,floorY,indoors,mouth,pit} from '../stage/plan'
import {inTower,tower,upDoor} from '../stage/tower'
import {gate as gateway} from '../stage/gate'
import {inDepot} from '../stage/depot'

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

export class Foundry extends Stage{
   readonly bank:Fields
   // The harbour is filled with the same water as the lake on the first island.
   readonly water=new Lake(this.u,{openSea:true})
   readonly lit=colourTarget(1,1)
   readonly focus=new V()
   readonly visibility=new Visibility(new T.Group(),new T.Group())
   readonly sky=makeSky(this.u,{fair:true})
   private resolve:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
   // What is only seen from inside, and what is only seen from outside.
   // Nobody sees both, except through a door.
   private inner:T.Mesh[]=[];private outer:T.Mesh[]=[]
   // The cellar, and the shaft of the lift that belongs to both.
   private deep:T.Mesh[]=[];private shaft:T.Mesh[]=[]
   // The tower where the letters are.
   private high:T.Mesh[]=[]
   // The round Shipping Hall, and the doors that stand between it and the hall.
   private round:T.Mesh[]=[];private pair:T.Mesh[]=[]
   private readonly houses:{hall:House;tower:House;roof:House;depot:House}
   private house?:House
   private seen={inner:true,outer:true,deep:true,shaft:true,tower:true,depot:true,pair:true}
   get sees():Readonly<{inner:boolean;outer:boolean;deep:boolean;shaft:boolean;tower:boolean;depot:boolean}>{return this.seen}
   // How far the two doors of the bridge are open, the one of the hall and the
   // one of the tower; then the door of the clock, the wings of glass, and the big gate.
   leaves:()=>readonly [number,number,number,number,number]=()=>[0,0,0,0,0]
   // How much the lights of the Shipping Hall have been put out.
   dusk=0
   private readonly gateway=new T.Box3(new V(111.8,12,-gateway.n-gateway.half),new V(113.6,gateway.top,-gateway.n+gateway.half))
   private passage:T.Box3[]
   // The two ways into the tower, each with the door that shuts it.
   private ports:readonly (readonly [T.Box3,number])[]
   private readonly archway=new T.Box3(new V(arch.x0,cellarY,-pit.n1-1),new V(arch.x1,arch.top,-pit.n1))
   private frustum=new T.Frustum();private matrix=new T.Matrix4()
   // What one can look through, and from where on the outside: nobody on the
   // roof looks in at the gate below him.
   private gaps:{box:T.Box3;open:()=>boolean;from:(p:V)=>boolean}[]
   // Everything that stands outside or moves about, to be left out while the
   // house is in front of it.
   private about:T.Mesh[]=[]
   private readonly bounds=new T.Box3()
   gate=0
   // The title is painted from a place where there is a wall in the story.
   staged=false
   // How much of the factory is awake. At night every lamp is lit, by day
   // only those of a machine that runs.
   awake=0
   direct?:(t:number)=>void
   constructor(canvas:HTMLCanvasElement,lamps:readonly Lamp[],test=false){
      super(canvas,test,49,{sky:skyArc})
      this.houses=houses(lamps);this.bank=ochre(this.houses.hall)
      this.resolve=pass(veil,{...this.u,scene:{value:null},zMap:{value:null},unproject:{value:new T.Matrix4()},eye:{value:new V()},inhall:this.bank.inhall,lamped:this.bank.lamped,lake:this.bank.lake,grate:this.bank.grate,pane:{value:this.houses.hall.panes},ajar:{value:0},wallAt:{value:-30}})
      this.scene.add(this.sky)
      this.room.open('lake')
      this.shades.mid.set(50,14,-22)
      const gap=(o:typeof door)=>new T.Box3(new V(o.x0,o.y0,-31.4),new V(o.x1,o.y1,-29.8))
      this.passage=[new T.Box3(new V(upDoor.x0,upDoor.y0,29.8),new V(upDoor.x1,upDoor.y1,31.4)),new T.Box3(new V(upDoor.x0,upDoor.y0,-tower.n1-1.5),new V(upDoor.x1,upDoor.y1,-tower.n1+.1))]
      this.ports=[[this.passage[1],1],[new T.Box3(new V(doorway.x0,chamber.y,-tower.n1-1.5),new V(doorway.x1,doorway.y1,-tower.n1+.1)),2]]
      const north=(p:V)=>p.z<-29.7
      this.gaps=[{box:gap(door),open:()=>true,from:north},{box:gap(mouth),open:()=>this.gate>.02,from:north},{box:this.passage[0],open:()=>this.leaves()[0]>.01,from:p=>p.z>29.7},{box:new T.Box3(new V(skylight.x0,54.6,-skylight.n),new V(skylight.x1,57,skylight.n)),open:()=>this.leaves()[3]>.01,from:p=>p.y>54}]
   }
   // Call once everything is in the scene.
   ready(inner:readonly T.Object3D[],outer:readonly T.Object3D[],deep:readonly T.Object3D[]=[],shaft:readonly T.Object3D[]=[],high:readonly T.Object3D[]=[],round:readonly T.Object3D[]=[],pair:readonly T.Object3D[]=[]){
      const list=(roots:readonly T.Object3D[])=>{const l:T.Mesh[]=[];for(const r of roots)r.traverse(o=>{if(o instanceof T.Mesh)l.push(o)});return l}
      this.inner=list(inner);this.outer=[...list(outer),this.sky];this.deep=list(deep);this.shaft=list(shaft);this.high=list(high);this.round=list(round);this.pair=list(pair)
      ochred(this.scene,this.bank)
      const rooms=new Set([...this.inner,...this.deep,...this.shaft,...this.high,...this.round,...this.pair,this.sky])
      this.scene.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&!(o instanceof T.SkinnedMesh)&&o.frustumCulled&&!rooms.has(o))this.about.push(o)})
      this.shades.dirty()
   }
   // Half the world is behind a wall. Its shadows are still wanted, so only
   // the eye is told to pass over it.
   private look(){
      const {camera}=this,up=!this.staged&&(inTower(camera.position.x,-camera.position.z,camera.position.y,.2)||this.ports.some(([o])=>o.containsPoint(camera.position))),round=!this.staged&&inDepot(camera.position.x,-camera.position.z,camera.position.y),home=this.staged||!up&&!round&&indoors(camera.position.x,-camera.position.z,camera.position.y)
      camera.updateMatrixWorld()
      this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      const through=this.gaps.some(g=>g.open()&&(home||g.from(camera.position))&&this.frustum.intersectsBox(g.box)&&g.box.distanceToPoint(camera.position)<140),{x,y,z}=camera.position,below=!this.staged&&deepIn(x,-z,y)
      // Out of the first room one looks up the shaft, and out of the shaft into
      // the first room.
      const under=home&&!below&&y<floorY&&x>pit.x0-1.5&&x<pit.x1+1.5&&-z<pit.n1+1,look=(below&&-z<pit.n1+6&&Math.abs(x-50)<7||under)&&this.frustum.intersectsBox(this.archway)
      // Out of one door and in by the other: the tower has only the one.
      const wide=this.leaves(),across=this.ports.some(([o,i])=>wide[i]>.01&&this.frustum.intersectsBox(o)&&o.distanceToPoint(camera.position)<60)
      const ajar=this.frustum.intersectsBox(this.gateway)&&this.gateway.distanceToPoint(camera.position)<120,out=!home&&!up&&!round
      const inner=home&&(!below||look)||out&&through||round&&ajar&&wide[4]>.01,outer=out||home&&through&&!below||up&&across,deep=below||look,high=up||out&&across
      const drum=round||home&&!below&&ajar&&wide[4]>.01,pair=inner||round&&ajar
      // Through the wings of glass one looks at the lamps of the hall.
      const over=out&&y>45&&!(wide[3]>.4&&y<64&&Math.abs(z)<16&&x>82&&x<110),house=round?this.houses.depot:over?this.houses.roof:up||!home&&z>40?this.houses.tower:this.houses.hall,{bank}=this
      if(this.house!==house){
         this.house=house
         bank.hallVolume.value=house.map;bank.hallMin.value=house.min;bank.hallSpan.value=house.span
         Object.assign(this.resolve.material.uniforms.pane,{value:house.panes});this.resolve.material.uniforms.wallAt.value=house.wall
      }
      this.bank.lake.value.w=below?1:0
      this.bank.inhall.value=home||up||round?1:0
      const set=(l:T.Mesh[],on:boolean)=>{for(const m of l)on?m.layers.enable(0):m.layers.disable(0)}
      if(inner!==this.seen.inner){this.seen.inner=inner;set(this.inner,inner)}
      if(outer!==this.seen.outer){this.seen.outer=outer;set(this.outer,outer)}
      if(deep!==this.seen.deep){this.seen.deep=deep;set(this.deep,deep)}
      if(high!==this.seen.tower){this.seen.tower=high;set(this.high,high)}
      if(drum!==this.seen.depot){this.seen.depot=drum;set(this.round,drum)}
      if(pair!==this.seen.pair){this.seen.pair=pair;set(this.pair,pair)}
      if((inner||deep)!==this.seen.shaft){this.seen.shaft=inner||deep;set(this.shaft,inner||deep)}
   }
   async warm(idle:()=>boolean){
      const {renderer,scene,camera}=this,small=colourTarget(16,9,true)
      const into=<R>(draw:()=>R)=>{const before=renderer.getRenderTarget();renderer.setRenderTarget(small);const r=draw();renderer.setRenderTarget(before);return r}
      const every:T.Mesh[]=[...this.inner,...this.outer,...this.deep,...this.shaft,...this.high,...this.round,...this.pair]
      for(const m of every)m.layers.enable(0)
      this.seen={inner:true,outer:true,deep:true,shaft:true,tower:true,depot:true,pair:true}
      await into(()=>renderer.compileAsync(scene,camera))
      if(idle()){
         const undo:(()=>void)[]=[]
         scene.traverse(o=>{if(!(o instanceof T.Mesh))return;const {frustumCulled,visible}=o,n=o instanceof T.InstancedMesh?o.count:0;undo.push(()=>{o.frustumCulled=frustumCulled;o.visible=visible;if(o instanceof T.InstancedMesh)o.count=n});o.frustumCulled=false;o.visible=true;if(o instanceof T.InstancedMesh)o.count=Math.max(1,n)})
         into(()=>renderer.render(scene,camera))
         for(const f of undo)f()
      }
      small.dispose()
   }
   private behind(){
      const l:T.Mesh[]=[];if(this.staged||!this.seen.outer||this.bank.inhall.value)return l
      for(const m of this.about){
         if(!m.visible||!(m.layers.mask&1))continue
         const g=m.geometry as T.BufferGeometry;if(!g.boundingBox)g.computeBoundingBox()
         if(behindHouse(this.camera.position,this.bounds.copy(g.boundingBox!).applyMatrix4(m.matrixWorld))){m.layers.disable(0);l.push(m)}
      }
      return l
   }
   protected resizePasses(w:number,h:number){this.lit.setSize(w,h);this.water.resize(w,h);this.water.last=-100}
   draw(t=this.time){
      this.beginFrame(t)
      const {renderer,camera,scene,raw,meter,u}=this
      this.look()
      this.direct?.(t)
      this.bank.lamped.value=mix(Math.max(this.awake,smooth(.72,.18,u.day.value),this.seen.depot?.55:0),-.34,this.dusk)
      this.lighting.layer('indoor',this.bank.inhall.value)
      meter.begin('shadows')
      this.shades.draw(renderer,scene,this.focus,this.visibility)
      meter.end()
      // From high above and from under a roof it is only the sky one sees in it.
      const sea=this.seen.outer&&!this.bank.lake.value.w&&camera.position.y>.6
      if(sea){u.reflection.value=0;this.water.prepare(renderer,scene,camera,this.visibility)}
      meter.begin('landscape')
      this.visibility.select(camera)
      const hidden=this.behind()
      this.resolve.material.uniforms.ajar.value=this.gate
      this.expose(()=>{
         let colour=raw.texture
         if(sea)colour=this.water.draw(renderer,scene,camera,raw,{before(){meter.end();meter.begin('water')},after(){meter.end();meter.begin('air')}})
         else{renderer.setRenderTarget(raw);renderer.render(scene,camera)}
         for(const m of hidden)m.layers.enable(0)
         meter.end()
         return colour
      },{pass:this.resolve,into:this.lit})
   }
}
