import {windBands,type WaveFrame} from './spectrum'

const [swell,fine]=windBands()

self.onmessage=({data:frame}:MessageEvent<WaveFrame>)=>{
   swell.update(frame.time)
   fine.update(frame.time)
   frame.data.set(swell.bytes)
   frame.data.set(fine.bytes,swell.bytes.length)
   self.postMessage(frame,{transfer:[frame.data.buffer]})
}
