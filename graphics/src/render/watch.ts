import type * as T from 'three'
import {byHand,card,gone,onCard} from '../gpu/device'

// Is there anything to be seen at all? On an iPhone the part of Safari that talks to the card can die without telling the
// game: nothing is refused, nobody complains, and the canvas is black for good. So every now and then two rows of the
// picture are asked for, just as they were painted, gathered and shown. Nobody waits for the answer.
const between=2,later=12,tries=3
/** So long an answer may take, in seconds: while an island loads the card has a lot to do. */
const patience=(age:number)=>age<40?25:12

/** The brightest of these numbers. `NaN` if one of them is none. */
export function brightest(raw:ArrayBuffer,half:boolean){
   let most=0
   if(half){
      const v=new Uint16Array(raw)
      for(let i=0;i<v.length;i++)if((i&3)!==3){const n=v[i]&0x7fff;if(n>0x7c00)return NaN;if(!(v[i]&0x8000)&&n>most)most=n}
      return most?2**((most>>10)-15)*(1+(most&1023)/1024):0
   }
   const v=new Uint8Array(raw);for(let i=0;i<v.length;i++)if((i&3)!==3&&v[i]>most)most=v[i]
   return most/255
}

export class Watch{
   private next=0
   private from=0
   private asked=false
   private waited=0
   private drawn=false
   private alive=false
   private clock?:ReturnType<typeof setInterval>
   private dark=0
   private room?:GPUBuffer
   constructor(private readonly on=byHand){}
   /** Before the orders of a picture go off. `encoder` is what they are written with. */
   look(encoder:()=>GPUCommandEncoder,shown:GPUTexture,painted:T.Texture,gathered:T.Texture):(()=>void)|undefined{
      if(!this.on)return
      const now=performance.now()
      this.drawn=true
      if(this.asked){
         if(this.waited<=patience((now-this.from)/1000))return
         this.stop()
         // If it has finished its work since then, it is well, and only this question has been lost.
         if(!this.alive)gone('no answer from the card')
         return
      }
      if(now<this.next)return
      this.from||=now;this.next=now+1000*(now-this.from<60000||this.dark?between:later)
      const all=[onCard(painted).texture,onCard(gathered).texture,shown].map(texture=>({texture,half:texture.format==='rgba16float',row:Math.ceil(texture.width*(texture.format==='rgba16float'?8:4)/256)*256})),size=all.reduce((n,a)=>n+a.row*2,0)
      if(!this.room||this.room.size<size){this.room?.destroy();this.room=card!.device.createBuffer({label:'watch',size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})}
      const {room}=this;let at=0
      const spots=all.map(a=>{
         const from=at
         for(const y of [.35,.62]){encoder().copyTextureToBuffer({texture:a.texture,origin:[0,Math.floor(a.texture.height*y)]},{buffer:room,offset:at,bytesPerRow:a.row},[a.texture.width,1]);at+=a.row}
         return {from,size:a.row*2,half:a.half}
      })
      this.asked=true;this.waited=0;this.alive=false
      // Only seconds count in which pictures were painted and answers could come in. A phone that was asleep has missed
      // nothing, and a check that plays an island without ever pausing for breath cannot hear one.
      this.clock??=setInterval(()=>{if(this.drawn)this.waited++;this.drawn=false},1000)
      // Only what has been handed over can be waited for.
      return ()=>{
      void card!.device.queue.onSubmittedWorkDone().then(()=>{this.alive=true},()=>{})
      void room.mapAsync(GPUMapMode.READ,0,size).then(()=>{
         const got=room.getMappedRange(0,size).slice(0),light=spots.map(s=>brightest(got.slice(s.from,s.from+s.size),s.half));room.unmap()
         this.asked=false
         if(light[2]>0){this.dark=0;return}
         if(++this.dark<tries)return
         this.stop();gone(`black picture (painted ${light[0].toFixed(3)}, gathered ${light[1].toFixed(3)})`)
      },()=>{this.stop();gone('the card has stopped answering')})
         // If something is wrong with the watch itself, that is no reason to stop playing.
         .catch(()=>this.stop())
      }
   }
   private stop(){this.next=Infinity;this.asked=false;clearInterval(this.clock)}
}
