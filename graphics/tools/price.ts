import {card} from '../src/gpu/device'
import type {Painter} from '../src/gpu/painter'

/** What one picture costs the card, all of its passes together. The picture is drawn now; what this answers with is the
 * question for the price, to be asked as late as one likes. */
const most=128
let marks:GPUQuerySet|undefined
export function priced(R:Painter,draw:()=>void){
   const {device}=card!,was=R.clock
   if(!card!.has('timestamp-query')){draw();return async()=>NaN}
   marks??=device.createQuerySet({type:'timestamp',count:2*most})
   let n=0
   R.flush();R.clock={writes:()=>n<most?{querySet:marks!,beginningOfPassWriteIndex:2*n,endOfPassWriteIndex:2*n+++1}:undefined}
   draw();R.flush();R.clock=was
   const size=16*Math.max(1,n),solved=device.createBuffer({size,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC}),out=device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),e=device.createCommandEncoder()
   e.resolveQuerySet(marks,0,2*n,solved,0);e.copyBufferToBuffer(solved,0,out,0,size);device.queue.submit([e.finish()])
   return async()=>{
      await out.mapAsync(GPUMapMode.READ)
      const t=new BigUint64Array(out.getMappedRange());let sum=0
      for(let i=0;i<n;i++)sum+=Math.max(0,Number(t[2*i+1]-t[2*i]))*1e-6
      out.destroy();solved.destroy();return sum
   }
}
