import * as T from 'three'
import {V,smooth} from '../../src/math'
import type {Fields} from '../../src/render/field'
import {strawberry} from '../../src/cast/fruit'
import {body,shoe,stride,type Body} from '../../src/cast/keepers/triplets'
import {tumble} from '../../src/motion/arms'
import type {Blaze} from '../game/runner'

export class Blazes{
   readonly root=new T.Group()
   private bodies:Body[]
   constructor(u:Fields,readonly actors:Blaze[]){
      const {plant}=strawberry(u),foot=shoe(u)
      this.bodies=actors.map(a=>{
         const b=body(u,plant.clone(),foot)
         b.root.name='Strawblaze · '+a.def.id
         this.root.add(b.root)
         return b
      })
   }
   update(t:number,eye:V){
      this.actors.forEach((e,i)=>{
         const b=this.bodies[i],age=e.hit,tossed=e.batted
         b.root.visible=age<(tossed?.587:.41)&&eye.distanceToSquared(e.p)<62*62
         if(!b.root.visible)return
         b.root.position.copy(e.p)
         if(tossed)tumble(b.root,e)
         else b.root.rotation.set(0,e.yaw,0,'YXZ')
         const mode=e.mood,flat=tossed?0:smooth(0,.096,age)
         const puff=mode==='dizzy'?.1+.07*Math.sin(t*15):0
         stride(b,e.phase*4.2,mode==='charge'?.42:mode==='brace'?-.24+.04*Math.sin(t*50):mode==='dizzy'?.16:.08,flat+puff)
         b.root.scale.setScalar(1-smooth(tossed?.319:.166,tossed?.582:.41,age))
         b.fire.burn.value=mode==='charge'?1.45:mode==='brace'?1.1+.3*Math.sin(t*28):mode==='dizzy'?.04:.55
         b.fire.back.value=mode==='charge'?1.15:mode==='stroll'?.24:0
      })
   }
}
