import {clamp,rng} from '../math'

// A few filtered loops of the same few seconds of noise. Out of them an
// island makes its wind, its water, its fire or its insects: it only says how
// loud each is just now, from which side, and how high.
export interface Voice{hz:number;shape:BiquadFilterType;q?:number}
export type Speak=(voice:number,amount:number,side?:number,hz?:number)=>void
export interface Noise{
   seed?:number
   /** How long the loop is. */
   seconds?:number
   /** How much each grain keeps of the one before, and how much is new: 0 and 1 is a hiss, .94 and .34 a rumble. */
   keep?:number;fresh?:number
   /** Every so often a grain bursts: fire. */
   crackle?:boolean
   /** Seconds over which the end runs into the start again, so that there is no click. */
   seam?:number
   /** Seconds between two looks at the island, and how slowly the voices follow. */
   step?:number;glide?:number
   /** How far to one side a voice may go, 1 is all the way. */
   wide?:number
}
export class Ambience{
   protected readonly r
   /** Seconds between two calls of `say`: for whatever comes now and then. */
   protected readonly step
   private readonly noise
   private next=0
   private readonly voices:Speak[]=[]
   private failed=false
   private audible=false
   constructor(private readonly plan:readonly Voice[],noise:Noise={}){
      const n=this.noise={seed:20260,seconds:3.1,keep:.94,fresh:.34,crackle:true,seam:0,step:.1,glide:.22,wide:.8,...noise}
      this.r=rng(n.seed);this.step=n.step
   }
   quiet(){
      if(!this.audible)return
      this.audible=false;this.next=0
      this.voices.forEach((v,i)=>v(i,0))
   }
   private open(ctx:AudioContext){
      const {r,noise:{seconds,keep,fresh,crackle,seam,glide,wide}}=this,wave=ctx.createBuffer(1,Math.round(seconds*ctx.sampleRate),ctx.sampleRate),p=wave.getChannelData(0)
      let last=0
      for(let i=0;i<p.length;i++){last=last*keep+r(-1,1)*fresh;p[i]=crackle&&r()<.0007?last+r(-1,1)*1.6:last}
      const end=Math.round(seam*ctx.sampleRate)
      for(let i=0;i<end;i++){const f=i/end,k=p.length-end+i;p[k]=p[k]*(1-f)+p[i]*f}
      this.plan.forEach(({hz,shape,q=.7},i)=>{
         const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
         src.buffer=wave;src.loop=true
         filter.type=shape;filter.frequency.value=hz;filter.Q.value=q
         gain.gain.value=0
         src.connect(filter).connect(pan).connect(gain).connect(ctx.destination)
         src.start(0,(i*seconds*.29)%(seconds-.1))
         this.voices.push((_,amount,side=0,freq=hz)=>{
            const t=ctx.currentTime
            for(const [to,v] of [[gain.gain,amount],[pan.pan,clamp(side,-wide,wide)],[filter.frequency,freq]] as const){
               to.cancelScheduledValues(t);to.setTargetAtTime(v,t,amount?glide:.05)
            }
         })
      })
   }
   /** Call it as often as you like: `say` is asked every `step` seconds. `t` is the time of the adventure. */
   breathe(ctx:AudioContext|null,t:number,say:(speak:Speak)=>void){
      if(!ctx||this.failed||t<this.next&&this.next-t<1)return
      this.next=t+this.step
      if(!this.voices.length)try{this.open(ctx)}catch{this.failed=true;this.voices.length=0;return}
      this.audible=true
      say((voice,...how)=>this.voices[voice]?.(voice,...how))
   }
}

export interface Tone{
   /** Seconds from now. */
   late:number
   volume:number
   side?:number
   /** Where the note is when, in Hz: it slides from one to the next, straight where it says so. */
   path:readonly (readonly [at:number,hz:number,straight?:boolean])[]
   /** Until it is as loud as it gets, and until it is gone. */
   rise:number;end:number
   type?:OscillatorType
   /** It trembles: how often, and by how many Hz. */
   wobble?:readonly [number,number]
}
/** One small note that comes and goes: a drop, a gull, a cricket, a bubble. */
export function tone(ctx:AudioContext,{late,volume,side=0,path,rise,end,type='sine',wobble}:Tone){
   const t=ctx.currentTime+late,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner(),stop=t+end+.03
   o.type=type
   path.forEach(([at,hz,straight],i)=>i?straight?o.frequency.linearRampToValueAtTime(hz,t+at):o.frequency.exponentialRampToValueAtTime(hz,t+at):o.frequency.setValueAtTime(hz,t+at))
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+rise);g.gain.exponentialRampToValueAtTime(.0001,t+end)
   p.pan.value=clamp(side,-.8,.8)
   if(wobble){const w=ctx.createOscillator(),depth=ctx.createGain();w.frequency.value=wobble[0];depth.gain.value=wobble[1];w.connect(depth).connect(o.frequency);w.start(t);w.stop(stop)}
   o.connect(g).connect(p).connect(ctx.destination);o.start(t);o.stop(stop)
}
/** A drop, and its echoes from the walls of the room it falls in. */
export function drip(ctx:AudioContext,hz:number,volume:number,side:number,{up=1.75,rise=.055,end=.16,back=.6}={}){
   for(const [late,share,turn] of [[0,1,1],[.17,.34,-back],[.36,.13,back*.67]] as const)tone(ctx,{late:.02+late,volume:volume*share,side:side*turn,path:[[0,hz],[rise,hz*up]],rise:.006,end})
}
/** Rain, on any island: a hiss, what it does on the leaves below it, and now and then one drop by itself. */
export class Shower extends Ambience{
   constructor(){super([{hz:3400,shape:'bandpass',q:.35},{hz:620,shape:'lowpass',q:.5}],{seed:4848,keep:.42,fresh:.62,crackle:false,seam:.5,glide:.35})}
   fall(ctx:AudioContext|null,t:number,much:number){
      if(much<=0){this.quiet();return}
      this.breathe(ctx,t,say=>{
         say(0,.030*much*(1+.14*Math.sin(t*.9)),.12*Math.sin(t*.23),3300+300*Math.sin(t*.41));say(1,.060*much,-.1*Math.sin(t*.19))
         if(ctx&&this.r()<.22*much)drip(ctx,this.r(700,1500),this.r(.008,.020)*much,this.r(-.6,.6),{back:.4})
      })
   }
}
