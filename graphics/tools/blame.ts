import * as T from 'three'

/** Who stands in the way? The first thing that is drawn on the line from the lens to his chest, right before the lens, or that way. */
export function blame({camera,scene,room}:{camera:T.PerspectiveCamera;scene:T.Scene;room:{hero:{node:T.Object3D};spirit:{node:T.Object3D}}},hero:T.Vector3,ahead:boolean|T.Vector3=false){
   const from=camera.position.clone(),to=ahead?ahead===true?camera.getWorldDirection(new T.Vector3()):ahead.clone():hero.clone().setY(hero.y+.8).sub(from),far=ahead?3:to.length()-.45
   const ray=new T.Raycaster(from,to.normalize(),.02,far);ray.layers.mask=camera.layers.mask
   let best=far,said='nothing with a surface'
   scene.traverseVisible(o=>{
      if(!(o instanceof T.Mesh)||o instanceof T.SkinnedMesh||!o.geometry.attributes.position||(o.material as T.Material).transparent)return
      const many=o instanceof T.InstancedMesh
      if(many&&(!o.count||o.count>4000))return
      for(let q:T.Object3D|null=o;q;q=q.parent)if(q===room.hero.node||q===room.spirit.node)return
      // Who fills his instances anew for every picture tells the engine to pass them over: measure them now.
      const ball=many?o.boundingSphere:null;if(many)o.boundingSphere=null
      const hit=ray.intersectObject(o,false)[0];if(many)o.boundingSphere=ball
      if(!hit||hit.distance>=best)return
      best=hit.distance;const {x,y,z}=hit.point
      said=`"${[o.name,o.parent?.name].filter(Boolean).join(' of ')||o.type}" ${best.toFixed(1)} m off at ${x.toFixed(1)} ${y.toFixed(1)} ${(-z).toFixed(1)}`
   })
   return said
}
