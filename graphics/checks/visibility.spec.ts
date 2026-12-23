import {Sight} from '../src/render/culling'
import {describe,test,expect} from 'vitest'
import * as T from 'three'
import {Horizon} from '../src/render/horizon'
import {Facets} from '../src/render/facets'
import {V} from '../src/math'

function ridge(notch=false){
   const field=new T.Group()
   const land=new T.PlaneGeometry(48,60,96,120).rotateX(-Math.PI/2)
   const p=land.attributes.position
   for(let i=0;i<p.count;i++){
      const on=Math.abs(p.getZ(i))<3&&(!notch||p.getX(i)<1.8||p.getX(i)>2.2)
      p.setY(i,on?7:0)
   }
   field.add(new T.Mesh(land))
   return new Horizon(field)
}

describe('Conservative island visibility',()=>{
   test('a ridge hides objects behind it but preserves the foreground and skyline',()=>{
      const hills=ridge()
      for(const sign of [-1,1]){
         hills.begin(new V(0,2,12*sign))
         expect(hills.hidden(0,-8*sign,4,.91)).toBe(true)
         expect(hills.hidden(0,-8*sign,16,.91)).toBe(false)
         expect(hills.hidden(1,7*sign,1,.61)).toBe(false)
         expect(hills.hidden(0,12*sign,1,.61)).toBe(false)
      }
      hills.begin(new V(0,16,8))
      expect(hills.hidden(0,-8,3,.91)).toBe(false)
      hills.begin(new V(0,0,12))
      expect(hills.hidden(0,-8,3,.91)).toBe(false)
   })
   test('a sliver of sky along one edge keeps the entire group visible',()=>{
      const hills=ridge(true)
      hills.begin(new V(2,2,12))
      expect(hills.hidden(.6,-7,3,1.47)).toBe(false)
      expect(hills.hidden(2,-7,3,.2)).toBe(false)
      expect(hills.hidden(-12,-7,3,.85)).toBe(true)
   })
   test('another pass cannot inherit culled faces, transforms or a suppressed draw',()=>{
      const source=new T.BufferGeometry()
      const p:number[]=[]
      for(const x of [-8,0,8])p.push(x,0,0,x+.5,0,0,x,.5,0)
      source.setAttribute('position',new T.Float32BufferAttribute(p,3))
      source.setIndex([0,1,2,3,4,5,6,7,8])
      const mesh=new T.Mesh(source)
      new T.Group().add(mesh)
      const f=new Facets(mesh,2,.05)
      for(const x of [0,-8,8,23,0]){
         const eye=new T.OrthographicCamera(-1,1,1,-1,.1,11)
         eye.position.set(x,0,5)
         eye.updateMatrixWorld()
         const frustum=new T.Frustum().setFromProjectionMatrix(eye.projectionMatrix.clone().multiply(eye.matrixWorldInverse))
         f.select(frustum,new Sight().look(frustum),undefined,true,0)
         expect(mesh.visible).toBe(x!==23)
         if(mesh.visible){
            const slot=3*(x/8+1)
            const {geometry:g}=mesh
            expect(g.drawRange.count).toBe(3)
            expect(g.attributes.position).toBe(source.attributes.position)
            expect([...g.index!.array.slice(0,3)]).toEqual([slot,slot+1,slot+2])
         }
         f.restore()
         expect(mesh.visible).toBe(true)
         expect(mesh.geometry).toBe(source)
         mesh.matrixWorld.makeTranslation(4,0,0)
         f.select(frustum,new Sight().look(frustum),undefined,false,1)
         expect(mesh.geometry).toBe(source)
         mesh.matrixWorld.identity()
      }
      expect([...source.index!.array]).toEqual([0,1,2,3,4,5,6,7,8])
   })
})
