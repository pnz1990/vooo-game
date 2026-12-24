import {describe,expect,test} from 'vitest'
import {Box3} from 'three'
import {V,rng} from '../src/math'
import {behindHouse} from '../banana/render/ridge'
import {eave,roofY} from '../banana/stage/roofs'

// The roof as it is built, and nothing else: a line is only stopped where it
// goes through the zinc, or through a wall below the eaves.
const inHouse=(x:number,y:number,z:number)=>x>0&&x<112&&Math.abs(z)<eave&&y<(x>89&&x<103&&Math.abs(z)<4.4?53.5:roofY(z))
const free=(a:V,b:V)=>{for(let i=1;i<600;i++){const f=i/600;if(inHouse(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f))return false}return true}
describe('what the house hides',()=>{
   test('nothing that can be seen is left out',()=>{
      const r=rng(4711);let left=0
      for(let k=0;k<2600;k++){
         const roof=k%2===0,z=roof?r(-30,30):(r(0,1)<.5?-1:1)*r(34,72),eye=new V(r(-12,124),roof?roofY(z)+r(1.4,14):r(14,60),z)
         if(inHouse(eye.x,eye.y,eye.z))continue
         const size=new V(r(.2,14),r(.2,9),r(.2,14)),at=new V(r(-20,132),r(-3,66),r(-80,80)),b=new Box3().setFromCenterAndSize(at,size)
         if(!behindHouse(eye,b))continue
         left++
         for(let i=0;i<40;i++){
            const p=new V(at.x+size.x*r(-.5,.5),at.y+size.y*r(-.5,.5),at.z+size.z*r(-.5,.5));if(inHouse(p.x,p.y,p.z))continue
            expect(free(eye,p),`from ${eye.toArray().map(v=>v.toFixed(1))} one sees ${p.toArray().map(v=>v.toFixed(1))}`).toBe(false)
         }
      }
      expect(left).toBeGreaterThan(200)
   })
   test('from the south roof the harbour is behind it, from the yard it is not',()=>{
      const quay=new Box3(new V(8,8,-70),new V(30,24,-46))
      expect(behindHouse(new V(74,53.6,25),quay)).toBe(true)
      expect(behindHouse(new V(19,24,-60),quay)).toBe(false)
      expect(behindHouse(new V(19,70,-40),quay)).toBe(false)
   })
})
