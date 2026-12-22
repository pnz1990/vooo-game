import {texture} from './field'
import {windBands,type WaveFrame} from './spectrum'

// Keep the main thread free for the controller, audio and draw submission.
// One transferable packet lives either here or in the worker. Predict the
// next presentation time instead of queueing missed frames.
export class WindBands{
   private readonly bands=windBands()
   private readonly first=this.bands[0].bytes.length
   private readonly size=this.first+this.bands[1].bytes.length
   private readonly bytes=new Uint8Array(this.size)
   readonly swell=texture(this.bytes.subarray(0,this.first),this.bands[0].size)
   readonly silk=texture(this.bytes.subarray(this.first),this.bands[1].size)
   private worker?:Worker
   private packet?:WaveFrame
   private last=NaN
   private stamp=-Infinity
   private exact=false
   constructor(){
      this.swell.name='Wind band 18 m'
      this.silk.name='Wind band 3.73 m'
      this.update(0,0,1)
   }
   start(){
      if(this.worker||typeof Worker==='undefined')return
      try{
         this.worker=new Worker(new URL('./spectrum-worker.ts',import.meta.url),{type:'module'})
         this.worker.onmessage=({data}:MessageEvent<WaveFrame>)=>{this.packet=data}
         this.worker.onerror=this.worker.onmessageerror=()=>this.stop()
         this.packet={time:-Infinity,data:new Uint8Array(this.size)}
      }catch{this.stop()}
   }
   stop(){
      this.worker?.terminate()
      this.worker=this.packet=undefined
   }
   private solve(time:number){
      const [big,fine]=this.bands
      big.update(time)
      fine.update(time)
      this.bytes.set(big.bytes)
      this.bytes.set(fine.bytes,this.first)
      this.stamp=time
      this.exact=true
   }
   update(time:number,eyeY:number,height:number){
      const frame=this.packet,dt=time-this.last
      const waterline=Math.abs(eyeY)<.51*Math.max(1,height)
      const previous=this.stamp
      if(!this.worker||waterline||dt<0||dt>.122){
         if(!this.exact||previous!==time)this.solve(time)
      }else if(dt>0){
         if(frame&&frame.time>previous&&frame.time<=time+.004&&frame.time>=time-.041){
            this.bytes.set(frame.data)
            this.stamp=frame.time
            this.exact=false
         }else if(time-previous>.041||previous>time+.005)this.solve(time)
      }
      if(this.stamp!==previous)this.swell.needsUpdate=this.silk.needsUpdate=true
      if(this.worker&&frame&&dt!==0&&!waterline){
         frame.time=time+(dt>0&&dt<.114?dt:1/60)
         this.packet=undefined
         try{this.worker.postMessage(frame,[frame.data.buffer])}catch{this.stop()}
      }
      this.last=time
   }
   below(x:number,y:number,z:number,height:number){
      if(Math.abs(y)>=.51*Math.max(1,height))return y<0
      return y<this.bands[0].sample(x,z)*height
   }
}
