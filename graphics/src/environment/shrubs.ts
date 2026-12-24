import * as T from 'three'
import {Crown} from '../art/foliage'
import {TAU,V,rng} from '../math'

/** The low bushes that grow on every island: three heads of leaves close to
 * the ground. Draw them with `leaves(u)`; an instance colour says whether one
 * is in bloom, which green it has and how much light it gets. */
export function brambles(r:ReturnType<typeof rng>,kinds=3){
   return Array.from({length:kinds},(_,j)=>{
      const bush=new Crown(),white=new T.Color(1,1,1)
      for(let i=0;i<3;i++){
         const a=i*2.3999
         bush.add(new V(.33*Math.cos(a),i*.157,.34*Math.sin(a)),r(.527,.837),white,r,8+2*j,.21,.78+i*.09)
      }
      return bush.geometry()
   })
}
/** Where a bush of that width stands, a little askew. */
const seat=new T.Object3D()
export function seated(r:ReturnType<typeof rng>,x:number,y:number,z:number,wide:number,bloom=0){
   const flowers=r()<bloom,ink=new T.Color(flowers?.94:0,r(.027,.797),r(.22,.71))
   seat.rotation.set(r(-.28,.28),r(0,TAU),r(-.21,.21))
   seat.position.set(x,y+wide*.19,z)
   seat.scale.set(wide*1.12,wide*r(.55,1.12),wide)
   seat.updateMatrix()
   return {mat:seat.matrix.clone(),ink}
}
