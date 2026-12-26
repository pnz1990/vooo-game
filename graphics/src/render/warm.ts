import * as T from 'three'
import type {Painter} from '../gpu/painter'
import {colourTarget} from './film'

// Build every paint and hand over every mesh while the title is up. The first
// strawberry or geyser to come into view would otherwise hold the picture until
// its program is linked.
export async function warmUp({renderer,scene,camera}:{renderer:Painter;scene:T.Scene;camera:T.PerspectiveCamera},idle:()=>boolean){
   const small=colourTarget(16,9,true),spare=new T.Group(),seen=new Set<T.Material>()
   scene.traverse(o=>{
      if(o instanceof T.Mesh)for(const m of (o.userData.paints??[]) as T.Material[])if(!seen.has(m)){
         seen.add(m)
         const twin=new T.Mesh(o.geometry,m)
         twin.frustumCulled=false
         spare.add(twin)
      }
   })
   const into=<R>(draw:()=>R)=>{
      const before=renderer.getRenderTarget()
      renderer.setRenderTarget(small)
      const result=draw()
      renderer.setRenderTarget(before)
      return result
   }
   await Promise.all(into(()=>[renderer.compileAsync(scene,camera),renderer.compileAsync(spare,camera,scene)]))
   if(idle()){
      const was:(()=>void)[]=[]
      scene.traverse(o=>{
         const {visible,frustumCulled}=o,count=o instanceof T.InstancedMesh?o.count:0
         was.push(()=>{o.visible=visible;o.frustumCulled=frustumCulled;if(o instanceof T.InstancedMesh)o.count=count})
         o.visible=true;o.frustumCulled=false
         if(o instanceof T.InstancedMesh)o.count=Math.max(1,count)
      })
      into(()=>{renderer.render(scene,camera);renderer.render(spare,camera)})
      for(const undo of was)undo()
   }
   small.dispose()
}
