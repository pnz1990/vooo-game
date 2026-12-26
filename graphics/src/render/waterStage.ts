import type {V} from '../math'
import {smooth} from '../math'
import type {WaterProfile} from '../environment/water'
import {Lake} from './lake'
import type {LakeSight} from './lakeSight'
import type {LightingProfile} from './lighting'
import {Stage} from './stage'
import type {Visibility} from './visibility'

// Shared sea-level pipeline for the world map, lab, Berry and new shorelines.
// A chapter with a different pass order can also use Lake directly.
export abstract class WaterStage extends Stage{
 readonly lake:Lake
 /** There is no water here just now, and nothing to mirror. */
 protected dry=false
 protected constructor(canvas:HTMLCanvasElement,test:boolean,fov:number,water:WaterProfile={},light:LightingProfile={}){
   super(canvas,test,fov,light)
   this.lake=new Lake(this.u,water)
 }
 protected resizePasses(w:number,h:number){
   this.lake.resize(w,h)
   this.lake.last=-100
 }
 protected drawWater(focus:V,visibility:Visibility,sight?:LakeSight){
   const {renderer,camera,scene,lake,raw,meter,u,state}=this
   if(!this.room.active)this.lighting.layer('underwater',smooth(-.06,-.48,camera.position.y))
   // Shadows, the reflected view and the colour pass share this pose.
   if(!scene.matrixWorldAutoUpdate)scene.updateMatrixWorld()
   meter.begin('shadows')
   this.shades.draw(renderer,scene,focus,visibility)
   meter.end()
   meter.begin('mirror')
   const still=this.room.active||this.dry,test=state.reflection&&!this.dry?sight:undefined
   if(test&&!test.visible(camera))u.reflection.value=0
   if(!still)lake.prepare(renderer,scene,camera,visibility,test?.rect)
   meter.end()
   meter.begin('landscape')
   if(!this.room.active)visibility.select(camera)
   let result=raw.texture
   if(still){
      renderer.setRenderTarget(raw)
      renderer.render(scene,camera)
      if(!this.room.active)result=lake.dry(renderer,camera,raw)
   }else result=lake.draw(renderer,scene,camera,raw,{before(){meter.end();meter.begin('water')},after(){meter.end();meter.begin('air')}})
   this.room.spirit.finish(renderer,camera,raw.depthTexture!)
   meter.end()
   if(test){const now=renderer.getRenderTarget();test.sample(camera,raw.depthTexture!);renderer.setRenderTarget(now)}
   meter.begin('film')
   this.film.draw(renderer,camera,result,raw.depthTexture!)
   meter.end()
 }
}
