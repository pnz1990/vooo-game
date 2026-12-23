import * as T from 'three'
import {rng,noise,TAU,up} from '../../src/math'
import {ground,normalAt} from '../../src/world/land'
import type {Fields} from '../../src/render/field'
import {bush,cropPaint} from '../../src/environment/berries'
import {cut,reach,fieldTrack,laneWidth,ridgeTrack} from './fields'

export function strawberryRows(u:Fields){
   const group=new T.Group(),paint=cropPaint(u),r=rng(77410),node=new T.Object3D()
   const batches=Array.from({length:7},()=>[] as T.Matrix4[])
   const plant=(x:number,n:number,size:number,flowerOnly=false)=>{
      const y=ground(x,-n),normal=normalAt(x,-n)
      if(y<.386||normal.y<.721)return
      if(x<46&&n>70.7||Math.hypot(x-46.93,n-70.65)<1.64||Math.hypot(x-41.96,n-70.73)<1.42)return
      for(let i=0;i<2;i++)if(Math.abs(x-reach(n,i))<cut(n,i)+.16)return
      node.quaternion.setFromUnitVectors(up,normal.lerp(up,.26).normalize())
      node.rotateY(r(0,TAU))
      node.position.set(x,y-.012,-n)
      node.scale.set(size,size*r(.83,1.237),size)
      node.updateMatrix()
      batches[Math.floor(flowerOnly?r(5,7):r(0,5))].push(node.matrix.clone())
   }
   for(const side of [-1,1]){
      for(let row=0;row<3;row++){
         for(let x=44.053+r(.18,.64);x<82;x+=r(.731,1.309)){
            const windrow=laneWidth(x)+.53+row*.931+r(-.08,.176)
            const n=fieldTrack(x)+side*windrow
            const q=noise(x*.311,n*.247)
            if(q<.232||Math.abs(n-ridgeTrack(x))<2.1)continue
            plant(x,n,r(.59,1.1)*(.813+q*.405),r()<(row===0?.337:.186))
         }
      }
      for(let x=49;x<78.1;x+=r(.967,2.47)){
         if(r()<.238)continue
         plant(x,ridgeTrack(x)+side*r(1.14,1.388),r(.43,.841),r()<.413)
      }
   }
   batches.forEach((batch,i)=>{
      const m=new T.InstancedMesh(bush(8210+i*11,i<5),paint,batch.length)
      batch.forEach((matrix,j)=>m.setMatrixAt(j,matrix))
      m.name='Strawberry rows '+i
      group.add(m)
   })
   return group
}
