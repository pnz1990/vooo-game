// The far side of `bakery.ts`: a worker calls this with everything it knows how to bake.
type Ware=ArrayBufferView|readonly ArrayBufferView[]
const here=self as unknown as {onmessage:(e:{data:{id:number;name:string;args:never[]}})=>void;postMessage(o:object,all:Transferable[]):void}
export function serve(recipes:Record<string,(...args:never[])=>Ware>){
   here.onmessage=({data:{id,name,args}})=>{const ware=recipes[name](...args);here.postMessage({id,ware},[ware].flat().map(o=>(o as ArrayBufferView).buffer as ArrayBuffer))}
}
