import * as T from 'three'

export interface Instance{
   mat:T.Matrix4
   ink?:T.Color
}

/** Draw one species or repeated prop. Visibility keeps the source matrices
 * and compacts this mesh for the main view, its reflection and shadows. */
export function stand(parent:T.Group,name:string,geometry:T.BufferGeometry,paint:T.Material,list:readonly Instance[],distance=Infinity,tinted=true){
   const m=new T.InstancedMesh(geometry,paint,list.length)
   for(const [i,o] of list.entries()){
      m.setMatrixAt(i,o.mat)
      if(tinted&&o.ink)m.setColorAt(i,o.ink)
   }
   m.name=name
   m.userData.viewDistance=distance
   parent.add(m)
   return m
}
