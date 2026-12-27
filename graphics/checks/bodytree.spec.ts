import {expect,test} from 'vitest'
import {Box3,DoubleSide,Ray,TorusKnotGeometry} from 'three'
import {CENTER,MeshBVH} from 'three-mesh-bvh'
import {V,rng} from '../src/math'
import {BodyTree} from '../src/gameplay/bodytree'

test('a tree sorted elsewhere gives the same answers as one sorted here',()=>{
   const geo=new TorusKnotGeometry(2,.5,120,16),here=new BodyTree(geo),there=new BodyTree(geo),real=new MeshBVH(geo,{strategy:CENTER,indirect:true})
   there.take(structuredClone({...MeshBVH.serialize(real),index:null as unknown as Uint32Array}))
   const r=rng(3)
   let met=0
   for(let i=0;i<1600;i++){
      const ray=new Ray(new V(r(-4,4),r(-4,4),r(-4,4)),new V(r(-1,1),r(-1,1),r(-1,1)).normalize()),[a,b]=[here,there].map(t=>t.bvh.raycastFirst(ray,DoubleSide,0,9))
      expect(b?.distance).toBe(a?.distance);expect(b?.faceIndex).toBe(a?.faceIndex);if(a)met++
   }
   expect(met).toBeGreaterThan(100)
   expect(here.bounds.containsBox(real.getBoundingBox(new Box3()))).toBe(true)
})
