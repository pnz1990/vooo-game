import type {Data3DTexture,DataTexture} from 'three'

// Maps that follow from numbers alone (where the lamps hang, how pigment crumples) are worked out by other cores while the
// island is being built, and are there before the first picture. An oven is a worker that knows some recipes (`oven.ts`).
// The page says where it is before it builds the island, and whoever wants a map only knows its name, for a map that led to
// its own oven would go round in a circle:
//   oven('cherry',()=>new Worker(new URL('./render/oven.ts',import.meta.url),{type:'module'}))
//   bake(texture(new Uint8Array(4*size*size),size),'cherry','quilt',[size],()=>quilt(size))
// The last one says how to do it here, with the very same function: before `openBakery`, without workers, and if one fails.
type Map=DataTexture|Data3DTexture
type Ware=ArrayBufferView|readonly ArrayBufferView[]
interface Order{maps:readonly Map[];here:()=>Ware}
const places=new globalThis.Map<string,()=>Worker>()
const ovens=new globalThis.Map<string,{worker:Worker;orders:globalThis.Map<number,Order>}>()
/** Where the oven of that name stands. */
export const oven=(name:string,make:()=>Worker)=>void places.set(name,make)
let open=false,last=0,wake:()=>void=()=>{}
/** From now on it is worth sending things out, for somebody is going to wait for them with `baked`. */
export function openBakery(){open=typeof Worker!=='undefined'&&(navigator.hardwareConcurrency||1)>2}
const fill=(maps:readonly Map[],ware:Ware)=>[ware].flat().forEach((data,i)=>{(maps[i].image as {data:ArrayBufferView}).data=data as ArrayBufferView;maps[i].needsUpdate=true})
function shut(oven:string){ovens.get(oven)?.worker.terminate();ovens.delete(oven);if(!ovens.size)wake()}
/** One map or several that come out of the same work: then the recipe answers with as many. */
export function bake<M extends Map|readonly Map[]>(map:M,oven:string,name:string,args:unknown[],here:()=>Ware):M{
   const maps=[map].flat() as Map[],make=places.get(oven)
   if(!open||!make){fill(maps,here());return map}
   let at=ovens.get(oven)
   if(!at){
      const orders=new globalThis.Map<number,Order>(),worker=make()
      worker.onmessage=({data:{id,ware}}:MessageEvent<{id:number;ware:Ware}>)=>{fill(orders.get(id)!.maps,ware);orders.delete(id);if(!orders.size)shut(oven)}
      worker.onerror=e=>{e.preventDefault();for(const o of orders.values())fill(o.maps,o.here());shut(oven)}
      ovens.set(oven,at={worker,orders})
   }
   at.orders.set(++last,{maps,here});at.worker.postMessage({id:last,name,args})
   return map
}
/** Everything that was sent out is back. */
export async function baked(){open=false;if(ovens.size)await new Promise<void>(done=>wake=done)}
