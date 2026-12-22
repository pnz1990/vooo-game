import {clamp,mix,rng,smooth} from '../../src/math'
import {fall,level,roofed,spot} from '../stage/hollows'
import {streams} from '../stage/isles'
import type {Run} from './run'

const lips=streams.map(o=>{const p=o.bed.at(o.bed.length);return {x:p.x,n:-p.z,y:p.y,in:false}})
// And the one that comes down inside the tree.
{const p=spot(fall.deg,fall.r-1.2,level+2);lips.push({x:p.x,n:-p.z,y:p.y,in:true})}
// Three filtered loops of the same noise: the big slow wind, leaves and
// blossom close by, and the hush of falling petals. A rider hears the wind
// of his own speed. Under the tree the wind is only a low breath, and water
// drips from the roots into the dark.
export class Ambience{
   private next=0
   private voices:((amount:number,pan?:number,hz?:number)=>void)[]=[]
   private failed=false
   private audible=false
   private chime=6
   private drop=2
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
   // One drop, and its echo from the far wall.
   private drip(ctx:AudioContext,volume:number,side:number){
      const hz=this.r(620,1180)
      for(const [late,share,turn] of [[0,1,1],[.17,.34,-.6],[.36,.13,.4]] as const){
         const t=ctx.currentTime+.02+late,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner()
         o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*1.75,t+.055)
         g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume*share,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.16)
         p.pan.value=clamp(side*turn,-.8,.8)
         o.connect(g).connect(p).connect(ctx.destination);o.start(t);o.stop(t+.2)
      }
   }
   // Returns the silver bell the wind has just touched, if any.
   update(ctx:AudioContext|null,run:Run,yaw:number){
      if(!ctx||this.failed||run.t<this.next)return
      const step=.1
      this.next=run.t+step
      if(!this.voices.length)try{this.open(ctx)}catch{this.failed=true;this.voices=[];return}
      this.audible=true
      const h=run.hero.p,t=run.t,{ride}=run.trail,cave=run.limit>1&&roofed(h.x,-h.z,h.y)?1:0,{climb}=run.trail,shaft=climb.inside,up=climb.here&&!shaft
      const gust=.5+.5*Math.sin(t*.31)*Math.sin(t*.83+1),fly=ride?.vent.kind==='breeze'?Math.sin(Math.PI*clamp(ride.f))**.5:0
      let hush=0,side=0
      for(const f of lips){
         // Rock keeps the falls outside from being heard in here, and the other way round.
         if(f.in!==!!cave||shaft)continue
         const d=Math.hypot(f.x-h.x,f.n+h.z,Math.max(0,f.y-h.y-3,(h.y-f.y)*(f.in?.5:1))),v=smooth(26,3,d)
         if(v>hush){hush=v;side=((f.x-h.x)*Math.cos(yaw)+(-f.n-h.z)*Math.sin(yaw))/Math.max(2,d)}
      }
      if(shaft){
         // The tree breathes, slowly, and louder with every window that is
         // open. In the column one hears nothing but wind.
         const r=Math.hypot(h.x,h.z),near=smooth(7,1.5,r)*smooth(climb.top+5,climb.top-1,h.y),full=climb.stage/4,sigh=.5+.5*Math.sin(t*.74),b=smooth(0,.35,climb.borne),rush=smooth(2,11,Math.abs(run.hero.v.y))*b
         this.voices[0](.026+.030*sigh*(.5+.5*full)+.05*near+.07*b+.10*climb.gust,0,150+70*sigh+90*near+150*b+330*rush+260*climb.gust)
         this.voices[1](.003+.010*near+.014*b+.02*climb.gust,.5*Math.sin(t*.9),1500+500*sigh+900*rush)
         this.voices[2](.006*full+.012*b,.3*Math.sin(t*.6),3900)
         return
      }
      this.voices[0](mix(.05+.05*gust+(up?.045:0),.03,cave)+.12*fly,0,mix(190+120*gust,150,cave)+420*fly)
      this.voices[1]((.006+.012*gust)*(1-.8*cave)+.02*fly,.4*Math.sin(t*.2),1700+700*gust+900*fly)
      this.voices[2]((cave?.026:.02)*hush,side*.8,cave?2300:3600)
      if(cave){
         this.drop-=step
         if(this.drop<=0){this.drop=this.r(.7,3.6);this.drip(ctx,this.r(.006,.022),this.r(-1,1))}
         return
      }
      if(up)this.voices[2](.010+.010*gust,.5*Math.sin(t*.5),4200)
      this.chime-=step
      if(this.chime>0||ride)return
      this.chime=this.r(5,11)
      const near=run.book.places.filter(o=>o.kind==='bell'&&!run.trail.unlocked(o)&&o.at.distanceTo(h)<44)
      if(!near.length)return
      const o=near[Math.floor(this.r(0,near.length-.001))]
      return {bell:o,volume:.16*smooth(46,8,o.at.distanceTo(h)),pan:((o.at.x-h.x)*Math.cos(yaw)+(o.at.z-h.z)*Math.sin(yaw))/Math.max(2,o.at.distanceTo(h))}
   }
}
