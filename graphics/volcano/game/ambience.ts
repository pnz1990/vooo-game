import {rng,smooth,clamp} from '../../src/math'
import {indoors} from '../stage/mountain'
import type {Run} from './run'

// Three filtered loops of one second of noise: the mountain's rumble, the
// crackle of the nearest lava, and steam. The heat plan sets the balance.
export class Ambience{
   private next=0
   private voices:((amount:number,pan?:number,hz?:number)=>void)[]=[]
   private failed=false
   private audible=false
   quiet(){
      if(!this.audible)return
      this.audible=false
      this.voices.forEach(v=>v(0))
      this.next=0
   }
   private open(ctx:AudioContext){
      const r=rng(20260),wave=ctx.createBuffer(1,Math.round(3.1*ctx.sampleRate),ctx.sampleRate),p=wave.getChannelData(0)
      let last=0
      for(let i=0;i<p.length;i++){last=last*.94+r(-1,1)*.34;p[i]=last+(r()<.0007?r(-1,1)*1.6:0)}
      for(const [hz,shape,offset] of [[92,'lowpass',0],[1130,'bandpass',.9],[3300,'highpass',1.8]] as const){
         const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
         src.buffer=wave;src.loop=true
         filter.type=shape;filter.frequency.value=hz;filter.Q.value=.7
         gain.gain.value=0
         src.connect(filter).connect(pan).connect(gain).connect(ctx.destination)
         src.start(0,offset)
         this.voices.push((amount,side=0,freq=hz)=>{
            const t=ctx.currentTime
            for(const [q,v] of [[gain.gain,amount],[pan.pan,clamp(side,-.8,.8)],[filter.frequency,freq]] as const){
               q.cancelScheduledValues(t);q.setTargetAtTime(v,t,amount?.22:.05)
            }
         })
      }
   }
   update(ctx:AudioContext|null,run:Run,yaw:number,heat:(x:number,z:number)=>number){
      if(!ctx||this.failed||run.t<this.next)return
      this.next=run.t+.1
      if(!this.voices.length)try{this.open(ctx)}catch{this.failed=true;this.voices=[];return}
      this.audible=true
      const {x,y,z}=run.hero.p,cave=indoors(x,-z,y)?1:0,near=heat(x,z)
      const side=heat(x+Math.cos(yaw)*3,z+Math.sin(yaw)*3)-heat(x-Math.cos(yaw)*3,z-Math.sin(yaw)*3)
      // Before the drum starts again the rumble has no beat to it.
      const beat=run.journal.flags.has('home')?.6+.6*Math.max(0,Math.sin(run.t*Math.PI*2))**6:.8+.2*Math.sin(run.t*.7)*Math.sin(run.t*1.93)
      let steam=0
      for(const o of run.book.places)if(o.kind==='vent'&&run.trail.ready(o)){
         const d=o.at.distanceTo(run.hero.p)
         if(d<11)steam=Math.max(steam,smooth(11,1.5,d))
      }
      this.voices[0]((.12+.13*cave+.1*near)*beat,0,78+46*near)
      this.voices[1](.05*near+.012,side*.8,980+420*Math.sin(run.t*2.3))
      this.voices[2](.022*steam+(run.trail.ride?.03:0))
   }
}
