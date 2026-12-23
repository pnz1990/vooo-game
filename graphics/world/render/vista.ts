import * as T from 'three'
import {V} from '../../src/math'
import {makeSky} from '../../src/render/sky'
import {Visibility} from '../../src/render/visibility'
import {WaterStage} from '../../src/render/waterStage'

// The little sea shares the same lighting and film as its full-size islands.
export class Vista extends WaterStage{
   readonly sky=makeSky(this.u)
   readonly focus=new V()
   private visibility=new Visibility(new T.Group(),new T.Group())
   constructor(canvas:HTMLCanvasElement,test=false){
      super(canvas,test,36)
      this.camera.near=.1
      this.camera.updateProjectionMatrix()
      this.u.viewNear.value=this.camera.near
      this.scene.add(this.sky)
      this.room.open('lake')
      Object.assign(this.state,{hour:16.7,wind:.2,glow:.6,waves:.5,haze:.8})
   }
   draw(t:number){
      this.beginFrame(t)
      this.drawWater(this.focus,this.visibility)
   }
}
