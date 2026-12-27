import * as T from 'three'
import type {Painter} from '../src/gpu/painter'
import {colourTarget} from '../src/render/film'

// Makes every paint and hands every mesh to the card before anybody plays,
// so that the first walk round a corner does not hold the picture. While
// nobody plays it is done at once, later only the paints. What the card
// makes, it makes for one kind of picture: for the one an island is painted in.
export async function ready(renderer:Painter,scene:T.Scene,camera:T.Camera,idle:()=>boolean){
   const small=colourTarget(16,9,true),before=renderer.getRenderTarget()
   const into=<R>(draw:()=>R)=>{renderer.setRenderTarget(small);const r=draw();renderer.setRenderTarget(before);return r}
   await into(()=>renderer.compileAsync(scene,camera))
   if(idle()){
      const undo:(()=>void)[]=[]
      scene.traverse(o=>{
         const {visible,frustumCulled}=o,{mask}=o.layers,count=o instanceof T.InstancedMesh?o.count:0
         undo.push(()=>{o.visible=visible;o.frustumCulled=frustumCulled;o.layers.mask=mask;if(o instanceof T.InstancedMesh)o.count=count})
         o.visible=true;o.frustumCulled=false;o.layers.enable(0)
         if(o instanceof T.InstancedMesh)o.count=Math.max(1,count)
      })
      into(()=>renderer.render(scene,camera))
      for(const back of undo)back()
   }
   small.dispose()
}
