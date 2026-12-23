import {expect,it} from 'vitest'
import * as T from 'three'
import {rng} from '../src/math'
import {normals} from '../src/art/mesh'

it('works out the very same normals as three, folded triangles and all',()=>{
   const r=rng(12),n=4000,p=Array.from({length:n*3},()=>r(-90,90)),f:number[]=[]
   for(let i=0;i<9000;i++){const a=Math.floor(r(0,n)),b=Math.floor(r(0,n));f.push(a,b,i%50?Math.floor(r(0,n)):b)}
   const make=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(f);return g}
   const ours=make(),theirs=make()
   normals(ours);theirs.computeVertexNormals()
   expect(ours.attributes.normal.array).toEqual(theirs.attributes.normal.array)
})
