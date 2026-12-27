import {Cells,read,type Found,type Shape} from './cells'

// Reads shapes for `near.ts` while the game goes on. An island has four million triangles: two seconds of work.
export interface Task extends Shape{id:number;size:number;spots?:number[]}
export interface Answer{id:number;found:Found}
let spots:ReadonlySet<number>=new Set()
const here=self as unknown as {onmessage:(e:{data:Task})=>void;postMessage(o:Answer,all:Transferable[]):void}
here.onmessage=({data:{id,size,spots:about,...shape}})=>{
   if(about)spots=new Set(about)
   const cells=new Cells(size);read(cells,shape,spots)
   const {found}=cells;here.postMessage({id,found},[found.keys.buffer,found.bits.buffer,found.ways.buffer,found.rough.buffer])
}
