import type * as T from 'three'
import {LakeSight} from '../../src/render/lakeSight'
import type {Lamp} from '../../src/render/lamps'
import {Mood} from '../../src/render/mood'
import {makeSky} from '../../src/render/sky'
import {Visibility} from '../../src/render/visibility'
import {warmUp} from '../../src/render/warm'
import {WaterStage} from '../../src/render/waterStage'
import {motes,shafts,type Shaft} from '../../src/environment/shafts'
import {ranges} from '../../src/world/ranges'
import {V} from '../../src/math'
import {lotuses,giants} from '../stage/flora'
import {island,lantern} from '../stage/island'
import {ground} from '../stage/land'
import {arc,palette} from './light'

// Ridges behind the trees, blunt as loaves, the nearer ones overgrown.
const teeth=[[-180,.07],[-160,.12],[-146,.07],[-122,.10],[-100,.17],[-86,.19],[-72,.11],[-52,.07],[-36,.13],[-24,.08],[-6,.045],[10,.085],[28,.14],[44,.08],[70,.065],[92,.12],[108,.16],[124,.08],[150,.06],[166,.10],[180,.07]]
const beams:Shaft[]=[
   {at:new V(-2,4.4,64),wide:5,high:15},{at:new V(-9,2,55),wide:4.5,high:13,power:.8},{at:new V(10,1.6,57),wide:5,high:14},
   {at:new V(-49,1.2,55),wide:7,high:16},{at:new V(-60,1.6,20),wide:5,high:13},{at:new V(-62,1.6,-18),wide:5,high:14},{at:new V(-32,1.4,53),wide:4,high:12},
   {at:new V(-50,2.2,-52),wide:6,high:14},{at:new V(-28,1.6,-57),wide:5,high:14},{at:new V(26,1.6,-57),wide:5,high:13},{at:new V(56,2,-36),wide:5,high:15},{at:new V(66,2.2,-48),wide:5,high:16},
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
      scene.add(this.sky,ranges(u,{teeth,foot:-14,rough:.42,ease:.62,layers:[{away:820,tall:1,level:.95,lift:.012,columns:620},{away:460,tall:.80,level:.78,lift:.018,columns:760}]}),land,site.root,lantern.build(u),shafts(u,beams),motes(u))
      this.shades.mid.set(0,6,0)
      this.mood=new Mood(u,palette,{x:-104,y:-1,z:-104,w:208,h:26,d:208,cell:1.6},[...this.lamps()])
      this.sight=new LakeSight(this.renderer)
      this.room.open('lake')
   }
   private *lamps():Iterable<Lamp>{
      for(const [i,p] of lotuses.entries())yield {x:p.x,n:-p.z,y:.5,reach:3.4,power:.34,ink:i%5===0?[.62,.34,1]:[.20,.62,1]}
      for(const o of this.site.book.places)if(o.kind==='lantern')yield {x:o.at.x,n:-o.at.z,y:o.at.y+1.7,reach:5.2,power:1,ink:[1,.62,.26]}
      for(const o of giants)yield {x:o.x+1.9,n:o.n-1.2,y:ground(o.x+1.9,o.n-1.2)+.5,reach:2.6,power:.22,ink:[1,.50,.24]}
   }
   /** Once everything stands, and whatever answers to him has built its picture. */
   settle(...more:T.Object3D[]){
      const {site,isle:{flora,land}}=this
      this.shades.register(land);this.shades.register(site.still)
      if(site.live.children.length)this.shades.register(site.live,2)
      this.visibility=new Visibility(flora.crowns,land,flora.low,flora.grass,flora.wood,flora.water,site.live)
      this.visibility.subdivide(site.still)
      this.mood.dress(this.scene,...more);this.shades.dirty()
   }
   warm(idle:()=>boolean){return warmUp(this,idle)}
   draw(t=this.time){
      this.beginFrame(t)
      this.mood.mix()
      this.direct?.(t)
      this.drawWater(this.focus,this.visibility,this.sight)
   }
}
