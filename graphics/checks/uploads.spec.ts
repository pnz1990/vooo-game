import {expect,it,vi} from 'vitest'
import {Texture} from 'three'

// Resizing a render target may replace its backend record during initTexture.
const fake=vi.hoisted(()=>({records:new WeakMap<object,{texture?:object}>(),calls:0}))
vi.mock('three/webgpu',()=>({
   WebGPURenderer:class{
      init(){}
      backend={get(t:object){
         const record=fake.records.get(t)??{}
         fake.records.set(t,record)
         return record
      }}
      initTexture(t:object){fake.calls++;fake.records.set(t,{texture:{}})}
   }
}))

it('reuses initialized textures until they change or the backend drops them',async()=>{
   vi.stubGlobal('__vooCard',Promise.resolve({lost:new Promise(()=>{})}))
   vi.stubGlobal('navigator',{gpu:{getPreferredCanvasFormat:()=>'bgra8unorm'}})
   try{
      const {onCard}=await import('../src/gpu/device')
      const t=new Texture(),first=onCard(t)
      expect(onCard(t)).toBe(first)
      expect(fake.calls).toBe(1)
      t.needsUpdate=true
      const second=onCard(t)
      expect(second).not.toBe(first)
      expect(onCard(t)).toBe(second)
      expect(fake.calls).toBe(2)
      fake.records.delete(t)
      expect(onCard(t)).not.toBe(second)
      expect(fake.calls).toBe(3)
   }finally{vi.unstubAllGlobals()}
})
