import * as T from 'three'
import {LakeSight} from '../../src/render/lakeSight'
import type {Lamp} from '../../src/render/lamps'
import {Mood} from '../../src/render/mood'
import {makeSky} from '../../src/render/sky'
import {Visibility} from '../../src/render/visibility'
import {WaterStage} from '../../src/render/waterStage'
import {motes,shafts,type Shaft} from '../../src/environment/shafts'
import {ranges} from '../../src/world/ranges'
import {V,mix,smooth} from '../../src/math'
import type {Run} from '../game/run'
import {lotuses,giants} from '../stage/flora'
import {onBack,standing} from '../stage/hill'
import {inside as within} from '../stage/hollow'
import {island,lantern} from '../stage/island'
import {ground} from '../stage/land'
import {pot} from '../stage/village'
import {March} from './march'
import {arc,den,palette} from './light'

// Ridges behind the trees, blunt as loaves, the nearer ones overgrown.
const teeth=[[-180,.07],[-160,.12],[-146,.07],[-122,.10],[-100,.17],[-86,.19],[-72,.11],[-52,.07],[-36,.13],[-24,.08],[-6,.045],[10,.085],[28,.14],[44,.08],[70,.065],[92,.12],[108,.16],[124,.08],[150,.06],[166,.10],[180,.07]]
/** What of the scene stays behind when she gets up. */
const left=/^(Lantern Falls|Light between the leaves|People|Grape Grumblers)$/
const beams:Shaft[]=[
   {at:new V(-2,4.4,64),wide:5,high:15},{at:new V(-9,2,55),wide:4.5,high:13,power:.8},{at:new V(10,1.6,57),wide:5,high:14},
   {at:new V(-49,1.2,55),wide:7,high:16},{at:new V(-60,1.6,20),wide:5,high:13},{at:new V(-62,1.6,-18),wide:5,high:14},{at:new V(-32,1.4,53),wide:4,high:12},
   {at:new V(-46.5,2.2,-46.5),wide:4.6,high:15},{at:new V(-28,1.6,-57),wide:5,high:14},{at:new V(26,1.6,-57),wide:5,high:13},{at:new V(56,2,-36),wide:5,high:15},{at:new V(66,2.2,-48),wide:5,high:16},
   {at:new V(62,2,8),wide:5,high:14},{at:new V(59,2,-22),wide:4.5,high:13},{at:new V(-70,1,2),wide:5,high:14,power:.8}
]
export class Jungle extends WaterStage{
   readonly focus=new V()
   readonly isle=island(this.u)
   readonly site=this.isle.site
   readonly sky=makeSky(this.u)
   readonly mood:Mood
   visibility!:Visibility
   private readonly sight:LakeSight
   direct?:(t:number)=>void
   constructor(canvas:HTMLCanvasElement,test=false){
      super(canvas,test,49,{runout:lantern.runout,absorption:[.34,.17,.15],scatter:[.030,.052,.070]},{sky:arc})
      const {isle,site,u,scene}=this,{land}=isle
      scene.add(this.sky,ranges(u,{teeth,foot:-14,rough:.42,ease:.62,layers:[{away:820,tall:1,level:.95,lift:.012,columns:620},{away:460,tall:.80,level:.78,lift:.018,columns:760}]}),land,site.root,lantern.build(u),shafts(u,beams),motes(u),this.march.root)
      this.shades.mid.set(0,6,0)
      this.mood=new Mood(u,palette,{x:-104,y:-1,z:-104,w:208,h:26,d:208,cell:1.6},[...this.lamps()])
      this.mood.den=den;this.sight=new LakeSight(this.renderer)
      this.room.open('lake')
   }
   private *lamps():Iterable<Lamp>{
      for(const [i,p] of lotuses.entries())yield {x:p.x,n:-p.z,y:.5,reach:3.4,power:.34,ink:i%5===0?[.62,.34,1]:[.20,.62,1]}
      for(const o of this.site.book.places)if(o.kind==='lantern')yield {x:o.at.x,n:-o.at.z,y:o.at.y+1.7,reach:5.2,power:1,ink:[1,.62,.26]}
      yield {x:pot.x,n:pot.n,y:ground(pot.x,pot.n)+.4,reach:3.0,power:.75,ink:[1,.50,.20]}
      for(const o of giants)yield {x:o.x+1.9,n:o.n-1.2,y:ground(o.x+1.9,o.n-1.2)+.5,reach:2.6,power:.22,ink:[1,.50,.24]}
   }
   run?:Run
   readonly march=new March(this.u,this.isle.flora.water)
   private readonly shore=new Map<T.Object3D,number>()
   private aloft=false
   /** From the lake up into the air: what stands on her stays, everything else is left behind, its shadows too. */
   private leave(on:boolean){
      if(on===this.aloft)return
      this.indoors(false);this.aloft=this.dry=on;this.march.root.visible=on
      const {isle:{land,flora},site}=this,box=new T.Box3(),far=(o:T.Mesh)=>{
         if(o instanceof T.InstancedMesh){o.computeBoundingBox();box.copy(o.boundingBox!)}else{o.geometry.boundingBox??o.geometry.computeBoundingBox();box.copy(o.geometry.boundingBox!)}
         box.applyMatrix4(o.matrixWorld);return !box.isEmpty()&&(box.min.x<-29||box.max.x>29||box.min.z<-21||box.max.z>22)}
      const hide=(o:T.Object3D)=>{this.shore.set(o,o.layers.mask);o.layers.mask=0}
      if(on){
         for(const g of [land,...Object.values(flora) as T.Object3D[]])g.traverse(o=>{if(o instanceof T.Mesh)hide(o)})
         for(const g of this.scene.children)if(left.test(g.name))g.traverse(o=>{if(!this.shore.has(o))hide(o)});else g.traverse(o=>{if(o instanceof T.Mesh&&(o.name==='gems'||g.name==='Fittings'&&far(o)))hide(o)})
         for(const g of [site.still,site.live])g.traverse(o=>{if((o instanceof T.Mesh||o instanceof T.Points)&&!o.userData.aloft&&!this.shore.has(o)&&far(o as T.Mesh))hide(o)})
      }else{for(const [o,mask] of this.shore)o.layers.mask=mask;this.shore.clear()}
      this.shades.regroup()
   }
   /** Is the lens inside the hill? Then nothing of the jungle is to be seen, and
    * nothing of it is drawn. Its shadows stay where they are. */
   private buried=false
   private readonly outside:T.Object3D[]=[]
   private indoors(on:boolean){
      if(on===this.buried||this.aloft)return
      this.buried=on
      if(!this.outside.length)for(const o of [this.isle.land,...Object.values(this.isle.flora).filter(o=>(o as T.Object3D).isObject3D) as T.Object3D[],this.sky])o.traverse(m=>{this.outside.push(m)})
      for(const m of this.outside)if(on)m.layers.disable(0);else m.layers.enable(0)
   }
   /** Once everything stands, and whatever answers to him has built its picture. */
   settle(...more:T.Object3D[]){
      const {site,isle:{flora,land,heave,bed}}=this
      // What stands on her goes up with her. The lake stays, and whatever swims in it.
      heave.take([this.scene],[land,flora.water,this.march.root,this.sky]);bed.take([land])
      this.shades.register(land);this.shades.register(site.still)
      if(site.live.children.length)this.shades.register(site.live,2)
      this.visibility=new Visibility(flora.crowns,land,flora.low,flora.grass,flora.wood,flora.water,site.live)
      site.still.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&o.userData.viewBox)this.visibility.register(o)})
      this.visibility.subdivide(site.still)
      // Mist hangs between the trees here, more than over open water.
      this.beams.dress({MOOD:1},this.mood.uniforms);this.beams.dust.x=.012
      this.mood.dress(this.scene,...more);this.shades.dirty()
   }
   override warm(idle:()=>boolean){
      // Under the hill there is no water, and that way through the paints is asked for late: once now.
      this.lake.dry(this.renderer,this.camera,this.raw);this.renderer.setRenderTarget(null)
      return super.warm(idle)
   }
   /** What the island throws back was worked out from how it lies there at the beginning. Up in the air none of that is
    * round him any more, and every paint has the light it has without. Inside there is less of it, or the fire would fill up
    * the great shadow on the wall. */
   private corners(){
      const {latticeSpan:{value:span},latticeTune:{value:tune},latticeFire:{value:fire}}=this.u as Record<string,{value:T.Vector4}>
      if(span.x<=1)return
      const {within}=this.mood;tune.x=14;tune.y=this.aloft?0:mix(.85,.55,within);fire.x=this.aloft?0:mix(3.2,2.3,within)
   }
   draw(t=this.time){
      this.beginFrame(t)
      const {camera:{position:e},run}=this,inside=run?.hollow
      this.leave(standing.up);if(standing.up&&run){const {march}=this,c=run.colossus;march.gone=c.gone;march.risen=c.rise;march.away=Math.max(70,212-c.gone*.12-(5-c.left)*24);march.render(this.camera)}
      if(inside){
         inside.seen(e)
         // Eyes get used to the dark on the way through the door. A shot from outside is seen in the light of outside.
         const p=run!.trail.scene||run!.jan.story?e:this.focus,hall=Math.abs(p.x)<5.2&&p.z<5.6&&p.z>-5.6&&p.y>12.2&&p.y<17,deep=p.y<=12.4&&within(p.x,-p.z)&&p.y<onBack(p.x,-p.z)-.5
         this.mood.within=deep?1:hall?.86*smooth(5.6,3.0,p.z):0
         this.indoors(e.y<onBack(e.x,-e.z)-.5&&within(e.x,-e.z))
         if(this.buried||hall)inside.play.render(this.renderer,this.scene,t)
      }
      this.visibility.raised=this.isle.heave.high.value
      this.mood.mix();this.corners()
      this.direct?.(t)
      this.drawWater(this.focus,this.visibility,this.sight)
   }
}
