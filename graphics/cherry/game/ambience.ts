import {clamp,mix,rng,smooth} from '../../src/math'
import {inside,streams} from '../stage/isles'
import type {Run} from './run'

const lips=streams.map(o=>{const p=o.bed.at(o.bed.length);return {x:p.x,n:-p.z,y:p.y}})
// Three filtered loops of the same noise: the big slow wind, leaves and
// blossom close by, and the hush of falling petals. A rider hears the wind
// of his own speed.
export class Ambience{
   private next=0
   private voices:((amount:number,pan?:number,hz?:number)=>void)[]=[]
   private failed=false
   private audible=false
   private chime=6
   private r=rng(4413)
   quiet(){
      if(!this.audible)return
      this.audible=false
      this.voices.forEach(v=>v(0))
      this.next=0
   }
   private open(ctx:AudioContext){
      const {r}=this,wave=ctx.createBuffer(1,Math.round(4.3*ctx.sampleRate),ctx.sampleRate),p=wave.getChannelData(0)
      let last=0
      for(let i=0;i<p.length;i++){last=last*.9+r(-1,1)*.3;p[i]=last}
      // Meet the start again without a click.
      const seam=Math.round(.2*ctx.sampleRate)
      for(let i=0;i<seam;i++){const f=i/seam,k=p.length-seam+i;p[k]=p[k]*(1-f)+p[i]*f}
      for(const [hz,shape,offset] of [[260,'lowpass',0],[2100,'bandpass',1.1],[3600,'highpass',2.3]] as const){
         const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
         src.buffer=wave;src.loop=true
         filter.type=shape;filter.frequency.value=hz;filter.Q.value=.6
         gain.gain.value=0
         src.connect(filter).connect(pan).connect(gain).connect(ctx.destination)
         src.start(0,offset)
         this.voices.push((amount,side=0,freq=hz)=>{
            const t=ctx.currentTime
            for(const [q,v] of [[gain.gain,amount],[pan.pan,clamp(side,-.8,.8)],[filter.frequency,freq]] as const){
               q.cancelScheduledValues(t);q.setTargetAtTime(v,t,amount?.3:.05)
            }
         })
      }
   }
   // Returns the silver bell the wind has just touched, if any.
   update(ctx:AudioContext|null,run:Run,yaw:number){
      if(!ctx||this.failed||run.t<this.next)return
      const step=.1
      this.next=run.t+step
      if(!this.voices.length)try{this.open(ctx)}catch{this.failed=true;this.voices=[];return}
      this.audible=true
      const h=run.hero.p,t=run.t,{ride}=run.trail,cave=inside(h.x,-h.z,h.y)?1:0
      const gust=.5+.5*Math.sin(t*.31)*Math.sin(t*.83+1),fly=ride?.vent.kind==='breeze'?Math.sin(Math.PI*clamp(ride.f))**.5:0
      let hush=0,side=0
      for(const f of lips){
         const d=Math.hypot(f.x-h.x,f.n+h.z,Math.max(0,f.y-h.y-3,h.y-f.y)),v=smooth(26,3,d)
         if(v>hush){hush=v;side=((f.x-h.x)*Math.cos(yaw)+(-f.n-h.z)*Math.sin(yaw))/Math.max(2,d)}
      }
      this.voices[0](mix(.05+.05*gust,.03,cave)+.12*fly,0,mix(190+120*gust,150,cave)+420*fly)
      this.voices[1]((.006+.012*gust)*(1-.8*cave)+.02*fly,.4*Math.sin(t*.2),1700+700*gust+900*fly)
      this.voices[2](.02*hush*(1-.5*cave),side*.8)
      this.chime-=step
      if(this.chime>0||ride)return
      this.chime=this.r(5,11)
      const near=run.book.places.filter(o=>o.kind==='bell'&&!run.trail.unlocked(o)&&o.at.distanceTo(h)<44)
      if(!near.length)return
      const o=near[Math.floor(this.r(0,near.length-.001))]
      return {bell:o,volume:.16*smooth(46,8,o.at.distanceTo(h)),pan:((o.at.x-h.x)*Math.cos(yaw)+(o.at.z-h.z)*Math.sin(yaw))/Math.max(2,o.at.distanceTo(h))}
   }
}
