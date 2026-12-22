import * as T from 'three'
import type {Draft} from './mesh'

// One skin in several pieces that share their points. Whatever looks at a
// part of it, a lens, a keyhole or one of the shadow maps, leaves out the rest.
export function pieces(b:Draft,paint:T.Material,name:string,part:(x:number,y:number,z:number)=>string){
   const whole=b.geometry(),{position}=whole.attributes,index=whole.index!.array,lists=new Map<string,number[]>(),p=new T.Vector3()
   for(let i=0;i<index.length;i+=3){
      const [a,c,d]=[index[i],index[i+1],index[i+2]],k=part((position.getX(a)+position.getX(c)+position.getX(d))/3,(position.getY(a)+position.getY(c)+position.getY(d))/3,(position.getZ(a)+position.getZ(c)+position.getZ(d))/3)
      let list=lists.get(k)
      if(!list)lists.set(k,list=[])
      list.push(a,c,d)
   }
   return [...lists].map(([k,list])=>{
      const g=new T.BufferGeometry(),box=g.boundingBox=new T.Box3(),ball=g.boundingSphere=new T.Sphere()
      for(const a of Object.keys(whole.attributes))g.setAttribute(a,whole.attributes[a])
      g.setIndex(list)
      for(const i of list)box.expandByPoint(p.fromBufferAttribute(position as T.BufferAttribute,i))
      box.getCenter(ball.center)
      for(const i of list)ball.radius=Math.max(ball.radius,ball.center.distanceToSquared(p.fromBufferAttribute(position as T.BufferAttribute,i)))
      ball.radius=Math.sqrt(ball.radius)
      const m=new T.Mesh(g,paint)
      m.name=name+' '+k
      return m
   })
}
