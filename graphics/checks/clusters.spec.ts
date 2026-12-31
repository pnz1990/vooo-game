import {expect,it} from 'vitest'
import * as T from 'three'
import {clusters,most,packFaces} from '../src/gpu/clusters'

// A mesh in pieces, for the card to choose from: see `World`.
const row=(g:T.BufferGeometry)=>{const l=[...g.index!.array],out:string[]=[];for(let i=0;i<l.length;i+=3)out.push(l.slice(i,i+3).join());return out}
const piece=(b:Float32Array,i:number)=>{const n=new Uint32Array(b.buffer);return {first:n[i*8+3],count:n[i*8+7],box:new T.Box3().setFromCenterAndSize(new T.Vector3(...b.subarray(i*8,i*8+3)),new T.Vector3(...b.subarray(i*8+4,i*8+7)).multiplyScalar(2)).expandByScalar(1e-4)}}
function whole(g:T.BufferGeometry,cells:{width:number;margin:number}|undefined,at=new T.Matrix4()){
   const {index,boxes}=clusters(g,cells,at),p=g.attributes.position,v=new T.Vector3();let next=0
   for(let i=0;i<boxes.length/8;i++){
      const {first,count,box}=piece(boxes,i)
      expect(first).toBe(next);expect(count%3).toBe(0);expect(count).toBeLessThanOrEqual(most*3);next+=count
      for(let k=first;k<first+count;k++)expect(box.containsPoint(v.fromBufferAttribute(p,index[k]).applyMatrix4(at))).toBe(true)
   }
   expect(next).toBe(index.length)
   return {index,n:boxes.length/8}
}
it('loses no triangle of a land, keeps their order and knows where each piece lies',()=>{
   const land=new T.PlaneGeometry(60,60,80,80).rotateX(-Math.PI/2),at=new T.Matrix4().compose(new T.Vector3(3,-2,9),new T.Quaternion().setFromEuler(new T.Euler(.3,.8,-.2)),new T.Vector3(1.4,.6,-1.1))
   const {index,n}=whole(land,{width:20,margin:.02},at)
   expect([...index]).toEqual([...land.index!.array]);expect(n).toBeGreaterThan(80*80*2/most-1)
})
it('brings strewn leaves together with their neighbours, those of one place still one after the other',()=>{
   const p:number[]=[],list:number[]=[];let dice=7;const roll=()=>(dice=dice*16807%2147483647)/2147483647
   for(let i=0;i<4000;i++){const x=roll()*40,z=roll()*40;for(const [a,b] of [[0,0],[.2,0],[0,.2]]){list.push(p.length/3);p.push(x+a,roll()*3,z+b)}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(list)
   const {index,n}=whole(g,{width:4,margin:.3})
   expect(index).toBeInstanceOf(Uint16Array)
   expect(n).toBeLessThan(4000/most*2.5+9)
   const was=row(g),now:string[]=[];for(let i=0;i<index.length;i+=3)now.push([...index.slice(i,i+3)].join())
   expect([...now].sort()).toEqual([...was].sort())
})
it('keeps large vertex indices intact even in a short list',()=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(65538*3),3))
   g.setIndex([0,65536,65537])
   const {index}=whole(g,{width:5,margin:.1})
   expect(index).toBeInstanceOf(Uint32Array)
   expect([...index]).toEqual([0,65536,65537])
})
it('knows no more of what may sway than the ball round all of it',()=>{
   const g=new T.TorusKnotGeometry(2,.4,90,12),{boxes}=clusters(g,undefined,new T.Matrix4()),r=g.boundingSphere!.radius
   for(let i=0;i<boxes.length/8;i++)expect(boxes[i*8+4]).toBeCloseTo(r,5)
   whole(g,undefined)
})

it('packs clusters losslessly across odd triangle counts and the 16-bit span boundary',()=>{
   const words=new Uint32Array(24),indices=new Uint32Array([7,70000,135535,70003,70010,70020,70004,70005,70006,70007,0,65536,2])
   const a=packFaces(words,0,indices,1,9)
   expect(a).toBe(6)
   expect([...words.slice(0,a)]).toEqual([70000,0xffff0000,3+(10<<16),20+(4<<16),5+(6<<16),7])
   const b=packFaces(words,a,indices,10,3)
   expect([...words.slice(a,b)]).toEqual([0xffffffff,0,65536,2])
   const c=packFaces(words,b,new Uint16Array([15,12,9]),0,3)
   expect([...words.slice(b,c)]).toEqual([9,6+(3<<16),0])
})
