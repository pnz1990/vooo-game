import {beforeAll,expect,it} from 'vitest'
import * as T from 'three'
import {Pages} from '../src/gpu/pages'

// A card that only remembers what was written where.
class Room{readonly bytes:Uint8Array;constructor(size:number){this.bytes=new Uint8Array(size)}}
let made=0
const device={createBuffer:({size}:{size:number})=>{made++;return new Room(size)},queue:{writeBuffer(to:Room,at:number,data:Float32Array,from=0,count=data.length-from){to.bytes.set(new Uint8Array(data.buffer,data.byteOffset+from*data.BYTES_PER_ELEMENT,count*data.BYTES_PER_ELEMENT),at)}}} as unknown as GPUDevice
const floats=(b:GPUBuffer)=>new Float32Array((b as unknown as Room).bytes.buffer),shorts=(b:GPUBuffer)=>new Uint16Array((b as unknown as Room).bytes.buffer)
const shape=(n:number,start:number,list:number[])=>{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:n*3},(_,i)=>start+i),3));g.setAttribute('uv',new T.BufferAttribute(Float32Array.from({length:n*2},(_,i)=>-start-i),2))
   g.setIndex(new T.BufferAttribute(Uint16Array.from(list),1));return g
}
beforeAll(()=>{Object.assign(globalThis,{GPUBufferUsage:{VERTEX:32,INDEX:16,COPY_DST:8}})})

it('lays shapes behind one another, each with all it had',()=>{
   const pages=new Pages(device),a=shape(3,100,[0,1,2]),b=shape(4,200,[0,1,2,2,1,3]);made=0
   pages.lay([a,b],[a.index!,b.index!]);expect(made).toBe(3)
   for(const g of [a,b]){
      const c=pages.of(g)!,l=pages.list(g.index!)!
      expect([...floats(c.by.position.buffer).slice(c.base*3,(c.base+g.attributes.position.count)*3)]).toEqual([...g.attributes.position.array])
      expect([...floats(c.by.uv.buffer).slice(c.base*2,(c.base+g.attributes.uv.count)*2)]).toEqual([...g.attributes.uv.array])
      expect([...shorts(l.copy.buffer).slice(l.first,l.first+g.index!.count)]).toEqual([...g.index!.array]);expect(l.first%2).toBe(0)
   }
   expect(pages.of(a)!.by.position).toBe(pages.of(b)!.by.position)
})
it('lets go of whoever changes his shape, and holds corners that several share only once',()=>{
   const pages=new Pages(device),a=shape(3,1,[0,1,2]),twin=new T.BufferGeometry();twin.setAttribute('position',a.attributes.position);twin.setAttribute('uv',a.attributes.uv);twin.setIndex([2,1,0])
   pages.lay([a,twin],[a.index!,twin.index!]);expect(pages.of(twin)).toBe(pages.of(a))
   a.attributes.position.needsUpdate=true;expect(pages.of(a)).toBeUndefined();expect(pages.of(twin)).toBeUndefined()
   pages.renew(a);expect(pages.of(a)).toBeDefined()
   a.setAttribute('uv',new T.BufferAttribute(new Float32Array(6),2));expect(pages.of(a)).toBeUndefined()
})
it('leaves alone what is not of the usual kind',()=>{
   const pages=new Pages(device),g=shape(3,1,[0,1,2]);g.setAttribute('seat',new T.InstancedBufferAttribute(new Float32Array(6),3))
   const lively=shape(3,1,[0,1,2]);(lively.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
   pages.lay([g,lively],[]);expect(pages.of(g)).toBeUndefined();expect(pages.of(lively)).toBeUndefined();expect(pages.list(g.index!)).toBeUndefined()
})
