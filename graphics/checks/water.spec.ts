import {expect,it} from 'vitest'
import {Mesh} from 'three'
import {Lake} from '../src/render/lake'
import {Waterfall} from '../src/environment/waterfall'
import {silverThreads,berryLake} from '../src/world/falls'

it('places a turning waterfall, its spray and its foam using the same ballistic arc',()=>{
   const fall=new Waterfall({sill:[-6,19,3],width:4,launch:[0,2],yaw:Math.PI/2,inletSeconds:0,pool:4})
   const water=fall.point(0,fall.duration)
   expect(water.y).toBeCloseTo(4)
   expect(water.x).toBeCloseTo(-6+2*fall.duration+.22*fall.widthScale)
   expect(water.z).toBeCloseTo(3)
   expect(fall.runout.x).toBeCloseTo(-6+2*fall.duration)
   expect(fall.point(1,0).distanceTo(fall.point(-1,0))).toBeCloseTo(4)
   expect(fall.point(.2,-1).y).toBeGreaterThan(19)
   const [sheet,mist]=fall.build({}).children as Mesh[]
   for(const m of [sheet,mist]){
      expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
      m.geometry.computeBoundingBox()
   }
   expect(mist.geometry.boundingBox!.min.y).toBeGreaterThan(3.8)
   expect(mist.geometry.boundingBox!.max.y).toBeLessThan(4.2)
   expect(sheet.geometry.boundingBox!.max.y).toBeLessThan(19.01)
   expect(()=>new Waterfall({...fall.plan,width:0})).toThrow()
   expect(()=>new Waterfall({...fall.plan,pool:19})).toThrow()
})
it('keeps the spray inside Berry’s runout and leaves the open-sea shader free of it',()=>{
   expect(silverThreads.runout.x).toBeCloseTo(berryLake.runout.x,1)
   expect(silverThreads.runout.z).toBeCloseTo(berryLake.runout.z,1)
   const lake=new Lake({},berryLake),sea=new Lake({},{openSea:true,scatter:[.2,.5,.6]})
   expect(sea.surface.material.defines.OPEN).toBe(1)
   expect(sea.surface.material.defines.RUNOUT).toBeUndefined()
   expect(sea.surface.material.uniforms.scatterInk.value.toArray()).toEqual([.2,.5,.6])
   expect(lake.surface.material.defines.RUNOUT).toBe(1)
   expect(lake.surface.material.uniforms.plunge.value.toArray()).toEqual([41.23,-107.47,4.9,.108])
   expect(lake.surface.material.defines.OPEN).toBeUndefined()
})
