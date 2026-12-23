import {expect,it} from 'vitest'
import * as T from 'three'
import {Sight} from '../src/render/culling'
import {rng} from '../src/math'

it('sees exactly what the frustum sees, wherever the lens goes next',()=>{
   const r=rng(91),n=1500,boxes=new Float64Array(6*n),balls=new Float64Array(4*n),list:T.Box3[]=[],round:T.Sphere[]=[]
   for(let i=0;i<n;i++){
      const at=new T.Vector3(r(-80,80),r(-9,40),r(-80,80)),size=new T.Vector3(r(.1,9),r(.1,9),r(.1,9))
      const b=new T.Box3().setFromCenterAndSize(at,size),s=new T.Sphere(at.clone(),r(.1,6))
      list.push(b);round.push(s);boxes.set([...b.min.toArray(),...b.max.toArray()],6*i);balls.set([...at.toArray(),s.radius],4*i)
   }
   const sight=new Sight(),h1=new Uint8Array(n),h2=new Uint8Array(n),frustum=new T.Frustum(),m=new T.Matrix4()
   let seen=0,hidden=0
   for(let k=0;k<60;k++){
      const lens=k%7===3?new T.OrthographicCamera(-20,20,14,-14,.1,90):new T.PerspectiveCamera(50,1.7,.1,90)
      lens.position.set(r(-30,30),r(1,20),r(-30,30));lens.lookAt(r(-60,60),r(0,20),r(-60,60));lens.updateMatrixWorld()
      frustum.setFromProjectionMatrix(m.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));sight.look(frustum)
      for(let i=0;i<n;i++){
         const a=frustum.intersectsBox(list[i]),b=frustum.intersectsSphere(round[i])
         if(sight.box(boxes,i,h1)!==a||sight.ball(balls,i,h2)!==b)throw Error(`view ${k}, thing ${i}`)
         if(a)seen++;else hidden++
      }
   }
   expect(seen).toBeGreaterThan(500);expect(hidden).toBeGreaterThan(5000)
})
