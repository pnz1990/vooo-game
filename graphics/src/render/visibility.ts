import * as T from 'three'
import type {Cells,View} from '../gpu/world'

// Says what may be left out of a picture, and from where one looks. The choosing itself is done by the card, see `World`.
export class Visibility{
   /** Some of the land has got up so many metres, see `Heave`: whatever lies that much too low is still looked for. */
   raised=0
   constructor(grove:T.Group,readonly tiles:T.Group,...more:T.Group[]){
      this.register(grove,...more)
   }
   /** Here every one of many is chosen by itself, and what has a `viewDistance` is not shown from farther away. */
   register(...roots:T.Object3D[]){
      for(const root of roots)root.traverse(o=>{
         if(!(o instanceof T.Mesh))return
         if(o instanceof T.InstancedMesh){
            // What writes its own places every frame is loose, and left alone.
            if(o.userData.loose)return
            o.userData.stand=true
            if(!o.userData.distant&&(o.name.startsWith('Sprays')||o.name.startsWith('Brambles')))o.userData.distant=half(o.geometry)
         }else if(o.userData.viewDistance)o.userData.ranged=true
      })
   }
   /** Large things that hold still in the wind are chosen piece by piece. */
   subdivide(...roots:T.Group[]){
      for(const root of roots)root.traverse(m=>{
         if(!(m instanceof T.Mesh)||m instanceof T.InstancedMesh||m instanceof T.SkinnedMesh||!m.geometry.index||m.geometry.index.count<4200*3||!m.frustumCulled||m.geometry.groups.length)return
         const ground=root===this.tiles
         this.cut(m,m.name.startsWith('Glacial ridge')?32:m.name==='Lateral ridges'?21:ground?5.76:3.97,ground?.02:.32)
      })
   }
   /** One mesh, in pieces as wide as its owner sees fit. */
   cut(mesh:T.Mesh,width:number,margin:number){mesh.userData.cells={width,margin} satisfies Cells}
   /** The next pictures are taken with this lens. `clip`: only what is above (1) or below (-1) the water. */
   select(camera:T.Camera,clip=0,dress?:View['dress']){
      camera.updateMatrixWorld()
      const sun=camera instanceof T.OrthographicCamera
      camera.userData.view={clip,raised:this.raised,threshold:sun?0:clip?.0022:.000145,wide:sun&&camera.right>36,dress} satisfies View
   }
}
/** Every other leaf of a spray. */
function half(g:T.BufferGeometry){
   const lod=new T.BufferGeometry(),src=g.index!.array,indices:number[]=[]
   for(const name in g.attributes)lod.setAttribute(name,g.attributes[name])
   for(let i=0;i<src.length;i+=12)for(let j=i;j<i+6&&j<src.length;j++)indices.push(src[j])
   lod.setIndex(indices)
   return lod
}
/** A close box round all of many, where they stand. */
export function stretch(o:T.InstancedMesh,into=new T.Box3()){
   const g=o.geometry,m=new T.Matrix4(),ball=new T.Sphere(),box=new T.Box3()
   if(!g.boundingSphere)g.computeBoundingSphere()
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);into.union(ball.copy(g.boundingSphere!).applyMatrix4(m).applyMatrix4(o.matrixWorld).getBoundingBox(box))}
   return into
}
