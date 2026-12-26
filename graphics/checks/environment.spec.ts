import * as T from 'three'
import {expect,it} from 'vitest'
import {at,rng,V} from '../src/math'
import {Draft} from '../src/art/mesh'
import {Grove} from '../src/environment/trees'
import {Verge,meadowKinds} from '../src/environment/verge'
import {GardenRock} from '../src/environment/rocks'
import {archRing} from '../src/environment/arches'
import {Smith} from '../src/environment/smith'
import {bridge,bridgeHeight} from '../src/environment/span'
import {trestles} from '../src/environment/trestles'

it('matches tree crowns, trunk transforms and collision footprints from the same seed',()=>{
   const create=()=>{
      const grove=new Grove({},{variants:1}),roll=rng(17)
      const trunk=grove.plant(roll,8,3,-4,7,1,.08)
      grove.plant(roll,2,5,10,12)
      const [stem,leaves]=grove.draw().children as T.InstancedMesh[]
      expect(leaves.count).toBe(2)
      expect(stem.instanceMatrix.array).toEqual(leaves.instanceMatrix.array)
      expect(stem.instanceColor).toBe(null)
      expect(leaves.instanceColor?.getX(0)).toBe(1)
      expect(leaves.customDepthMaterial).toBeDefined()
      const matrix=new T.Matrix4()
      stem.getMatrixAt(0,matrix)
      const v=new V().setFromMatrixPosition(matrix)
      expect([v.x,v.z]).toEqual([trunk.x,trunk.z])
      expect(v.y).toBeCloseTo(trunk.bottom-.009)
      expect(trunk.top).toBeGreaterThan(trunk.bottom+2)
      return stem.instanceMatrix.array
   }
   expect(create()).toEqual(create())
})

it('plants on slopes, respects an authored clearing and rejects missing ground',()=>{
   const bed=new Verge({},{minHeight:-2,flowerDistance:32})
   const field=bed.drift('Orchids',87,(x,n)=>.02*x-.09*n,{x:0,n:0,rx:7,rn:5,count:120,flowers:.86,
      density:x=>Math.abs(x)<1?0:1})
   const plants=field.children as T.InstancedMesh[]
   expect(plants.some(o=>o.userData.viewDistance===32)).toBe(true)
   for(const plant of plants){
      for(let i=0;i<plant.count;i++){
         const m=new T.Matrix4()
         plant.getMatrixAt(i,m)
         expect(m.elements.every(Number.isFinite)).toBe(true)
         expect(Math.abs(m.elements[12])).toBeGreaterThanOrEqual(1)
      }
   }
   const edge=bed.patch('Missing bank',22,x=>x>=0?3:NaN,plant=>plant(.05,1,1,meadowKinds.rose))
   expect(edge.children).toHaveLength(0)
})
it('uses the same bend and rise for deck geometry and walking over a span',()=>{
   const span=bridge([[3,4,6],[1,10,7],[3,18,8]],1.4,true)
   const road=span.road
   for(let i=0;i<=20;i++){
      const point=road.at(road.length*i/20)
      expect(bridgeHeight([span],point.x,-point.z)).toBeCloseTo(point.y,3)
   }
   expect(bridgeHeight([span],-3,5)).toBe(-Infinity)
   const model=trestles({},[span])
   expect(model.children.length).toBe(3)
   for(const child of model.children as T.Mesh[]){
      expect(child.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
   }
})
it('constructs stone banks and recessed doorways away from the original islands',()=>{
   const shelf=new GardenRock(156)
   shelf.rock.add(-3,4,-8,1.3,1,2)
   shelf.spill(at(-3,8,5),1,0,.6)
   const wall=new Smith(88)
   wall.box(-2,2,7,9,2,3,0x484556)
   archRing(wall,at(0,7,3),1.4,1.6,.5,.12,.3,0xc49479)
   for(const m of [wall,shelf.rock,shelf.soft]){
      expect(m.count).toBeGreaterThan(48)
      expect(m.geometry().attributes.position.array.every(Number.isFinite)).toBe(true)
   }
})

it('says which point of a shape is nowhere',()=>{
   const b=new Draft();for(const y of [0,1,-Infinity])b.point(new V(y&&1,y,0),new T.Color(),0,0);b.faces.push(0,1,2)
   expect(()=>b.geometry()).toThrow('point 2 of a shape is nowhere')
})
