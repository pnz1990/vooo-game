import {rng,smooth,clamp} from '../../src/math'
import type {Run} from './run'

// Small stereo sources in the game's AudioContext. Bring the hiss up at
// the lip while the lower roar stays at the impact point in the lake.
function layer(ctx:AudioContext,wave:AudioBuffer,frequency:number,shape:BiquadFilterType,offset:number){
   const sound=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
   const volume=ctx.createGain(),pan=ctx.createStereoPanner()
   filter.type=shape
   filter.frequency.value=frequency
   filter.Q.value=.61
   volume.gain.value=0
   sound.buffer=wave;sound.loop=true
   sound.connect(filter).connect(pan).connect(volume).connect(ctx.destination)
   sound.start(0,offset)
   return (amount:number,bearing=0,hz=frequency)=>{
      const t=ctx.currentTime
      for(const [control,value] of [[volume.gain,amount],[pan.pan,clamp(bearing,-.84,.84)],[filter.frequency,hz]] as const){
         control.cancelScheduledValues(t)
         control.setTargetAtTime(value,t,amount===0?.043:.197)
      }
   }
}

export class Ambience{
   private next=0
   private voices:ReturnType<typeof layer>[]=[]
   private failed=false
   private audible=false
   quiet(){
      if(!this.audible)return
      this.audible=false
      this.voices.forEach(play=>play(0))
      this.next=0
   }
   update(ctx:AudioContext|null,run:Run,yaw:number){
      if(!ctx||run.t<this.next||this.failed)return
      this.next=run.t+.083
      const {x,y,z}=run.hero.p
      const distance=Math.hypot(x-46,y-12,z+112)
      const hear=smooth(39,9,distance)
      const breeze=smooth(13,24,y)*smooth(98,121,-z)
      if(!hear&&!breeze){
         if(this.voices.length)this.quiet()
         return
      }
      if(!this.voices.length){
         try{
            const r=rng(51812)
            const wave=ctx.createBuffer(1,Math.round(3.47*ctx.sampleRate),ctx.sampleRate)
            const p=wave.getChannelData(0)
            for(let i=0;i<p.length;i++)p[i]=r(-1,1)
            this.voices.push(layer(ctx,wave,427,'lowpass',0),layer(ctx,wave,2941,'bandpass',1.13),layer(ctx,wave,261,'bandpass',2.41))
         }catch{
            this.failed=true
            this.quiet()
            return
         }
      }
      this.audible=true
      const side=(a:number,b:number)=>((a-x)*Math.cos(yaw)+(b-z)*Math.sin(yaw))/Math.max(6,distance)
      const pulse=.88+.083*Math.sin(run.t*3.4)+.04*Math.sin(run.t*5.49)
      const passing=Math.sin(run.t*1.19)+.35*Math.sin(run.t*3.71)
      this.voices[0](.188*pulse*hear,side(42,-107),327+152*hear)
      this.voices[1](.054*pulse*hear,side(50,-116),2473+915*smooth(3,20,y))
      this.voices[2](.062*breeze*(1+.24*passing),passing*.37,303+81*passing)
   }
}
