import * as T from 'three'
import {LakeSight} from '../../src/render/lakeSight'
import type {Lamp} from '../../src/render/lamps'
import {Mood} from '../../src/render/mood'
import {makeSky} from '../../src/render/sky'
import {Visibility} from '../../src/render/visibility'
import {WaterStage} from '../../src/render/waterStage'
import {V,damp} from '../../src/math'
import type {Run} from '../game/run'
import {island} from '../stage/island'
import {arc,den,palette} from './light'

export class Scene extends WaterStage{
   readonly focus=new V()
   readonly isle=island(this.u)
   readonly site=this.isle.site
   readonly sky=makeSky(this.u)
   readonly mood:Mood
   visibility!:Visibility
   private readonly sight:LakeSight
   run?:Run
   direct?:(t:number)=>void
   private was=0
   constructor(canvas:HTMLCanvasElement,test=false){
      super(canvas,test,49,{},{sky:arc})
      const {isle,site,u,scene}=this
      scene.add(this.sky,isle.land,site.root)
      this.shades.mid.set(0,6,0)
      this.mood=new Mood(u,palette,{x:-64,y:-9,z:-60,w:128,h:30,d:116,cell:1.6},[...this.lamps()])
      this.mood.den=den;this.mood.words={LANTERN:1}
      this.sight=new LakeSight(this.renderer)
      this.room.open('lake')
   }
   private *lamps():Iterable<Lamp>{
      for(const o of this.site.book.places)if(o.kind==='lantern')yield {x:o.at.x,n:-o.at.z,y:o.at.y+1.7,reach:5.2,power:1,ink:[1,.62,.34]}
   }
   settle(...more:T.Object3D[]){
      const {site,isle:{land}}=this,none=new T.Group()
      this.shades.register(land);this.shades.register(site.still)
      if(site.live.children.length)this.shades.register(site.live,2)
      this.visibility=new Visibility(none,land,site.live)
      site.still.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&o.userData.viewBox)this.visibility.register(o)})
      this.visibility.subdivide(site.still)
      this.beams.dress({MOOD:1,...this.mood.words},this.mood.uniforms)
      this.mood.dress(this.scene,...more);this.shades.dirty()
   }
   draw(t=this.time){
      this.beginFrame(t)
      const dt=Math.min(.1,Math.max(0,t-this.was));this.was=t
      if(this.run){
         this.u.tide.value=damp(this.u.tide.value,this.run.tide,.7,dt)
         this.mood.within=damp(this.mood.within,this.run.sight.gloom,3,dt);this.mood.lamp.copy(this.room.charms.kit.light)
      }
      this.mood.mix();this.direct?.(t)
      this.drawWater(this.focus,this.visibility,this.sight)
   }
}
