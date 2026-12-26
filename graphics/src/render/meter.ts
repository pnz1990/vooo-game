import type {Painter} from '../gpu/painter'
import {card} from '../gpu/device'

export interface Cost {cpu:number;gpu?:number;draws:number;triangles:number}
const most=96
interface Slate{buffer:GPUBuffer;free:boolean}

// What a frame costs, part by part. The card writes the time down before and after every pass; the answer comes some
// frames later, and nobody waits for it.
export class Meter{
 private readonly marks?:GPUQuerySet
 private readonly solved?:GPUBuffer
 private readonly slates:Slate[]=[]
 private labels:string[]=[]
 private mark=0
 private tris=0
 private draws=0
 private gpu:Record<string,number>={}
 private label=''
 passes:Record<string,Cost>={}
 enabled=false
 constructor(readonly renderer:Painter){
   if(card?.has('timestamp-query')){
      const {device}=card
      this.marks=device.createQuerySet({type:'timestamp',count:2*most})
      this.solved=device.createBuffer({size:16*most,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC})
      for(let i=0;i<5;i++)this.slates.push({free:true,buffer:device.createBuffer({size:16*most,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})})
      renderer.clock={writes:()=>{
         if(!this.enabled||this.labels.length>=most)return
         const i=2*this.labels.length
         this.labels.push(this.label)
         return {querySet:this.marks!,beginningOfPassWriteIndex:i,endOfPassWriteIndex:i+1}
      }}
   }
 }
 start(){
   if(!this.enabled)return
   this.passes={}
   this.labels=[]
 }
 begin(label:string){
    if(!this.enabled)return
    // What belongs to one part must not go on in the pass of another.
    this.renderer.close()
    const info=this.renderer.info.render
    this.mark=performance.now()
    this.tris=info.triangles
    this.draws=info.calls
    this.label=label
 }
 end(){
   if(!this.enabled)return
   const info=this.renderer.info.render
   this.renderer.close()
   this.passes[this.label]={cpu:performance.now()-this.mark,gpu:this.gpu[this.label],draws:info.calls-this.draws,triangles:info.triangles-this.tris}
 }
 /** The frame is complete. */
 finish(){
   const {renderer,labels,solved,marks}=this,slate=this.slates.find(s=>s.free)
   if(!this.enabled||!marks||!solved||!slate||!labels.length)return
   renderer.close()
   const e=renderer.encoder(),n=labels.length
   e.resolveQuerySet(marks,0,2*n,solved,0)
   e.copyBufferToBuffer(solved,0,slate.buffer,0,16*n)
   slate.free=false
   renderer.then(()=>slate.buffer.mapAsync(GPUMapMode.READ,0,16*n).then(()=>{
      const t=new BigUint64Array(slate.buffer.getMappedRange(0,16*n)),sum:Record<string,number>={}
      for(let i=0;i<n;i++)sum[labels[i]]=(sum[labels[i]]??0)+Math.max(0,Number(t[2*i+1]-t[2*i]))*1e-6
      slate.buffer.unmap()
      this.gpu=sum
   }).catch(()=>{}).finally(()=>{slate.free=true}))
 }
 report(){
   const info=this.renderer.info
   return {calls:info.render.calls,triangles:info.render.triangles,...info.memory,programs:info.programs?.length,gpuTimer:Boolean(this.marks),passes:this.passes}
 }
}
