import * as T from 'three'
import {LakeSight} from '../../src/render/lakeSight'
import type {Lamp} from '../../src/render/lamps'
import {Mood} from '../../src/render/mood'
import {makeSky} from '../../src/render/sky'
import {Visibility} from '../../src/render/visibility'
import {WaterStage} from '../../src/render/waterStage'
import {motes} from '../../src/environment/shafts'
import {V} from '../../src/math'
import type {Run} from '../game/run'
import {fall,island} from '../stage/island'
import {arc,palette} from './light'
import {caveLight} from './lid'
import {hues} from '../../src/environment/crystals'
import {Color} from 'three'

export class Cave extends WaterStage{
   readonly focus=new V()
   readonly isle=island(this.u)
   readonly site=this.isle.site
   readonly sky=makeSky(this.u)
   readonly mood:Mood
   visibility!:Visibility
   private readonly sight:LakeSight
   readonly roof=caveLight([.0,1,.0])
   run?:Run
   direct?:(t:number)=>void
   constructor(canvas:HTMLCanvasElement,test=false){
      super(canvas,test,49,{runout:fall.runout,absorption:[.55,.78,.66],scatter:[1.28,.86,1.0]},{sky:arc})
      const {isle,site,u,scene}=this
      scene.add(this.sky,isle.lid,isle.land,site.root,fall.build(u),motes(u))
      this.shades.mid.set(0,6,0)
      this.mood=new Mood(u,palette,{x:-90,y:-1,z:-58,w:180,h:26,d:116,cell:1.6},[...this.lamps()])
      this.mood.words={LID:1};Object.assign(this.mood.uniforms,this.roof)
      this.sight=new LakeSight(this.renderer)
      this.room.open('lake')
   }
   private *lamps():Iterable<Lamp>{
      for(const o of this.site.book.places)if(o.kind==='lantern')yield {x:o.at.x,n:-o.at.z,y:o.at.y+1.7,reach:5.2,power:1,ink:[1,.62,.34]}
      const c=new Color();for(const o of this.isle.flora.lights){c.set(hues[o.hue][0]);yield {x:o.x,n:o.n,y:o.y,reach:2.6+o.size*1.7,power:.9+.9*o.size,ink:[c.r*1.7,c.g*1.7,c.b*1.7]}}
   }
   settle(...more:T.Object3D[]){
      const {site,isle:{flora,land}}=this
      this.shades.register(land);this.shades.register(site.still)
      if(site.live.children.length)this.shades.register(site.live,2)
      this.visibility=new Visibility(flora.crowns,land,flora.low,flora.grass,flora.wood,flora.crystals,site.live)
      site.still.traverse(o=>{if(o instanceof T.Mesh&&!(o instanceof T.InstancedMesh)&&o.userData.viewBox)this.visibility.register(o)})
      this.visibility.subdivide(site.still)
      this.beams.dress({MOOD:1,LID:1},this.mood.uniforms);this.beams.dust.set(.13,.0,0)
      this.mood.dress(this.scene,...more);this.shades.dirty()
   }
   draw(t=this.time){
      this.beginFrame(t)
      const {isle:{flora:{to}},focus}=this
      this.mood.mix();this.direct?.(t)
      if(this.run){const {open}=this.run.stage;this.roof.lidGap.value.w=open;this.isle.lid.rotation.x=-1.02*open;this.beams.dust.x=.13*(1-.93*open)}
      to.lure.value.set(focus.x,focus.y,focus.z,.55)
      this.drawWater(focus,this.visibility,this.sight)
   }
}
