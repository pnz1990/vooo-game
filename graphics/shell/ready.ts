import * as T from 'three'
import type {Painter} from '../src/gpu/painter'
import {colourTarget} from '../src/render/film'

// Links every paint and hands every mesh to the card before anybody plays,
// so that the first walk round a corner does not hold the picture. While
// nobody plays it is done at once, later only the linking.
export async function ready(renderer:Painter,scene:T.Scene,camera:T.Camera,idle:()=>boolean){
   await renderer.compileAsync(scene,camera)
   if(!idle())return
   const small=colourTarget(16,9,true),undo:(()=>void)[]=[],target=renderer.getRenderTarget()
   scene.traverse(o=>{
      const {visible,frustumCulled}=o,{mask}=o.layers,count=o instanceof T.InstancedMesh?o.count:0
      undo.push(()=>{o.visible=visible;o.frustumCulled=frustumCulled;o.layers.mask=mask;if(o instanceof T.InstancedMesh)o.count=count})
      o.visible=true;o.frustumCulled=false;o.layers.enable(0)
      if(o instanceof T.InstancedMesh)o.count=Math.max(1,count)
   })
   renderer.setRenderTarget(small)
   renderer.render(scene,camera)
   renderer.setRenderTarget(target)
   for(const back of undo)back()
   small.dispose()
}
