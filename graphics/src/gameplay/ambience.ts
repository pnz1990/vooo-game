import {clamp,rng} from '../math'

// Three filtered loops of the same three seconds of noise. Out of them an
// island makes its wind, its water, its fire or its insects: it only says how
// loud each is just now, from which side, and how high.
export interface Voice{hz:number;shape:BiquadFilterType;q?:number}
export type Speak=(voice:number,amount:number,side?:number,hz?:number)=>void
export class Ambience{
   private next=0
   private readonly voices:((amount:number,side?:number,hz?:number)=>void)[]=[]
   private failed=false
   private audible=false
   constructor(private readonly plan:readonly Voice[],private readonly seed=20260){}
   quiet(){
      if(!this.audible)return
      this.audible=false;this.next=0
      this.voices.forEach(v=>v(0))
   }
   private open(ctx:AudioContext){
      const r=rng(this.seed),wave=ctx.createBuffer(1,Math.round(3.1*ctx.sampleRate),ctx.sampleRate),p=wave.getChannelData(0)
      let last=0
      for(let i=0;i<p.length;i++){last=last*.94+r(-1,1)*.34;p[i]=last+(r()<.0007?r(-1,1)*1.6:0)}
      this.plan.forEach(({hz,shape,q=.7},i)=>{
         const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
         src.buffer=wave;src.loop=true
         filter.type=shape;filter.frequency.value=hz;filter.Q.value=q
         gain.gain.value=0
         src.connect(filter).connect(pan).connect(gain).connect(ctx.destination)
         src.start(0,(i*.9)%3)
         this.voices.push((amount,side=0,freq=hz)=>{
            const t=ctx.currentTime
            for(const [to,v] of [[gain.gain,amount],[pan.pan,clamp(side,-.8,.8)],[filter.frequency,freq]] as const){
               to.cancelScheduledValues(t);to.setTargetAtTime(v,t,amount?.22:.05)
            }
         })
      })
   }
   /** Ten times a second. `t` is the time of the adventure. */
   update(ctx:AudioContext|null,t:number,say:(speak:Speak)=>void){
      if(!ctx||this.failed||t<this.next&&this.next-t<1)return
      this.next=t+.1
      if(!this.voices.length)try{this.open(ctx)}catch{this.failed=true;this.voices.length=0;return}
      this.audible=true
      say((voice,amount,side,hz)=>this.voices[voice]?.(amount,side,hz))
   }
}
