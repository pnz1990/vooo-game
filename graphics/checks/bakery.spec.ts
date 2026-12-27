import {afterEach,expect,test,vi} from 'vitest'
import {DataTexture} from 'three'
import {bake,baked,openBakery,oven} from '../src/render/bakery'

// A worker that answers when it is told to, or breaks.
class Away{
   static all:Away[]=[]
   onmessage?:(e:{data:unknown})=>void;onerror?:(e:{preventDefault():void})=>void;asked:{id:number;name:string;args:number[]}[]=[];gone=false
   constructor(){Away.all.push(this)}
   postMessage(o:never){this.asked.push(o)}
   terminate(){this.gone=true}
   answer(){for(const {id,args} of this.asked)this.onmessage!({data:{id,ware:new Uint8Array(4).fill(args[0])}})}
}
const map=()=>new DataTexture(new Uint8Array(4),1,1),first=(m:DataTexture)=>(m.image.data as Uint8Array)[0]
afterEach(()=>{vi.unstubAllGlobals();Away.all=[]})
const ready=()=>{vi.stubGlobal('Worker',Away);vi.stubGlobal('navigator',{hardwareConcurrency:8});oven('test',()=>new Away() as unknown as Worker);openBakery()}

test('without an oven it is baked on the spot',async()=>{
   const m=bake(map(),'nowhere','x',[7],()=>new Uint8Array(4).fill(7))
   expect(first(m)).toBe(7);await baked()
})
test('what is sent out is back before the first picture, and one worker does all of it',async()=>{
   ready()
   const here=vi.fn(()=>new Uint8Array(4)),a=bake(map(),'test','x',[3],here),b=bake(map(),'test','x',[5],here)
   let done=false;const all=baked().then(()=>done=true)
   await Promise.resolve();expect(done).toBe(false);expect(Away.all.length).toBe(1)
   Away.all[0].answer();await all
   expect([first(a),first(b)]).toEqual([3,5]);expect(here).not.toHaveBeenCalled();expect(Away.all[0].gone).toBe(true)
})
test('a worker that breaks leaves nothing out',async()=>{
   ready()
   const m=bake(map(),'test','x',[3],()=>new Uint8Array(4).fill(9)),all=baked()
   Away.all[0].onerror!({preventDefault(){}});await all
   expect(first(m)).toBe(9)
})
