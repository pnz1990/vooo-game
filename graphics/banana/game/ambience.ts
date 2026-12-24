import {clamp,mix,rng,smooth} from '../../src/math'
import {boilers,deepIn,indoors,towers,vents} from '../stage/plan'
import {inTower,mouths} from '../stage/tower'
import {dovecote,flues} from '../stage/roofs'
import {inDepot} from '../stage/depot'
import type {Run} from './run'

// Three filtered loops of the same noise: the wheels of the factory that one
// feels more than one hears, steam, and the wind over the harbour. Indoors
// everything breathes in time with the march, and louder once the great belt
// runs. Outside there are gulls.
const beat=60/108
export class Ambience{
   private next=0
   private voices:((amount:number,pan?:number,hz?:number)=>void)[]=[]
   private failed=false
   private audible=false
   private gull=4
   private r=rng(5519)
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
      for(const [hz,shape,offset] of [[120,'lowpass',0],[3400,'highpass',1.1],[420,'lowpass',2.3]] as const){
         const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
         src.buffer=wave;src.loop=true
         filter.type=shape;filter.frequency.value=hz;filter.Q.value=.6
         gain.gain.value=0
         src.connect(filter).connect(pan).connect(gain).connect(ctx.destination)
         src.start(0,offset)
         this.voices.push((amount,side=0,freq=hz)=>{
            const t=ctx.currentTime
            for(const [q,v] of [[gain.gain,amount],[pan.pan,clamp(side,-.8,.8)],[filter.frequency,freq]] as const){
               q.cancelScheduledValues(t);q.setTargetAtTime(v,t,amount?.12:.05)
            }
         })
      }
   }
   // Two or three cries, each a little lower than the one before.
   private cry(ctx:AudioContext,volume:number,side:number){
      const hz=this.r(980,1320),n=Math.round(this.r(2,4))
      for(let i=0;i<n;i++){
         const t=ctx.currentTime+.03+i*.24,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner(),f=hz*(1-.05*i)
         o.type='triangle'
         o.frequency.setValueAtTime(f*.82,t);o.frequency.linearRampToValueAtTime(f,t+.05);o.frequency.exponentialRampToValueAtTime(f*.70,t+.20)
         g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume*(1-.16*i),t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+.21)
         p.pan.value=clamp(side,-.8,.8)
         o.connect(g).connect(p).connect(ctx.destination);o.start(t);o.stop(t+.24)
      }
   }
   // A bubble that comes up through something thick.
   private glug(ctx:AudioContext,volume:number,side:number){
      const n=Math.round(this.r(1,3)),hz=this.r(110,210)
      for(let i=0;i<n;i++){
         const t=ctx.currentTime+.03+i*this.r(.09,.16),o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner(),f=hz*(1+.22*i)
         o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*2.5,t+.10)
         g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.13)
         p.pan.value=clamp(side,-.8,.8);o.connect(g).connect(p).connect(ctx.destination);o.start(t);o.stop(t+.16)
      }
   }
   // A drop that falls from the vault, and the room it falls in.
   private drip(ctx:AudioContext,volume:number,side:number){
      const hz=this.r(1150,1900)
      for(const [k,v] of [[0,1],[.17,.34],[.36,.14]] as const){
         const t=ctx.currentTime+.03+k,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner()
         o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*1.5,t+.045)
         g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume*v),t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+.10)
         p.pan.value=clamp(side*(k?-1:1),-.8,.8);o.connect(g).connect(p).connect(ctx.destination);o.start(t);o.stop(t+.12)
      }
   }
   // Somebody lives up there: three soft notes, the middle one the longest.
   private pigeon(ctx:AudioContext,volume:number,side:number){
      const hz=this.r(330,410)
      for(const [at,long,k] of [[0,.16,.94],[.24,.42,1.06],[.74,.20,.92]] as const){
         const t=ctx.currentTime+.03+at,o=ctx.createOscillator(),wob=ctx.createOscillator(),depth=ctx.createGain(),g=ctx.createGain(),p=ctx.createStereoPanner()
         o.type='sine';o.frequency.setValueAtTime(hz*k*.94,t);o.frequency.linearRampToValueAtTime(hz*k,t+long*.4);o.frequency.linearRampToValueAtTime(hz*k*.92,t+long)
         wob.frequency.value=21;depth.gain.value=9;wob.connect(depth).connect(o.frequency)
         g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+long)
         p.pan.value=clamp(side,-.8,.8);o.connect(g).connect(p).connect(ctx.destination);o.start(t);wob.start(t);o.stop(t+long+.03);wob.stop(t+long+.03)
      }
   }
   // A cricket behind a chimney pot: a few quick strokes on one high note.
   private cricket(ctx:AudioContext,volume:number,side:number){
      const hz=this.r(3900,4600),n=Math.round(this.r(3,6))
      for(let i=0;i<n;i++){
         const t=ctx.currentTime+.03+i*.062,o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner()
         o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.010);g.gain.exponentialRampToValueAtTime(.0001,t+.042)
         p.pan.value=clamp(side,-.8,.8);o.connect(g).connect(p).connect(ctx.destination);o.start(t);o.stop(t+.05)
      }
   }
   private chirp=1;private bubble=1;private drop=3;private coo=4
   update(ctx:AudioContext|null,run:Run,yaw:number){
      if(!ctx||this.failed||run.t<this.next)return
      const step=.08
      this.next=run.t+step
      if(!this.voices.length)try{this.open(ctx)}catch{this.failed=true;this.voices=[];return}
      this.audible=true
      const h=run.hero.p,t=run.t,n=-h.z,home=indoors(h.x,n,h.y),{docks,ride}=run.trail,awake=docks.belts.speed.main/4.4
      const pan=(x:number,z:number,d:number)=>((x-h.x)*Math.cos(yaw)+(z-h.z)*Math.sin(yaw))/Math.max(3,d)
      const stroke=Math.exp(-((t%beat)/beat)*3.4),fly=ride?ride.v/14.5:run.glide.up?.4:0
      if(deepIn(h.x,n,h.y)){
         // Under the floor the machine is only a hum. What one hears is the
         // syrup, and the drops from the vault.
         const {tide}=run.trail.deep,near=smooth(9,1,Math.max(0,h.y-tide.level)),lake=n>-8?1:.35
         let pour=0,side=0
         for(const [x,q] of [[38.9,25.3],[104.3,17.2],...tide.gate>.3&&!tide.low?[[23,6.2]]:[]]){const d=Math.hypot(x-h.x,q-n),v=smooth(26,2,d)*(x<24?1.7:1);if(v>pour){pour=v;side=pan(x,-q,d)}}
         this.voices[0](mix(.075,.10,awake)+.03*stroke*awake,0,92)
         this.voices[1](.0016+.003*pour,side*.7)
         this.voices[2]((.014+.05*pour*lake+.03*near*lake)*(.8+.2*Math.sin(t*1.3))+.06*fly,side*.6,250+260*pour+420*fly)
         if((this.bubble-=step)<=0){this.bubble=this.r(.35,1.5);this.glug(ctx,this.r(.010,.030)*mix(.4,1,near)*lake,this.r(-1,1))}
         if((this.drop-=step)<=0){this.drop=this.r(1.6,5.5);this.drip(ctx,this.r(.004,.011),this.r(-1,1))}
         return
      }
      if(inTower(h.x,n,h.y)){
         // Paper, wood and air. A clock that does not tick, and pigeons in the
         // roof. Whoever is in a tube hears nothing but the wind.
         const {tubes:q,trays:c}=run.trail.tower,trip=q.ride?q.ride.v/15:0;let air=0,side=0
         for(const m of mouths){if(!q.live(m))continue;const [x,k,y]=m.mouth,d=Math.hypot(x-h.x,k-n,(y-h.y)*1.6),v=smooth(13,1,d);if(v>air){air=v;side=pan(x,-k,d)}}
         const chain=Math.min(1,c.speed/1.6)*smooth(14,2,Math.hypot(h.x-50,n+62))
         this.voices[0](.030+.07*chain*(.5+.5*stroke)+.05*trip,0,110+50*stroke)
         this.voices[1](.0022+.007*air+.026*trip,side*.7)
         this.voices[2](.012+.030*air+.17*trip+.05*fly,side*.5,300+260*air+900*trip+400*fly)
         if((this.coo-=step)<=0){this.coo=this.r(6,15);if(!trip)this.pigeon(ctx,this.r(.006,.014)*mix(.5,1,smooth(41,80,h.y)),this.r(-1,1))}
         return
      }
      if(inDepot(h.x,n,h.y)){
         // One big round room, and one big engine in it. It purrs while he
         // stands and roars when he drives; the warm air is louder than both.
         const {king,gust,dusk}=run.trail.depot,d=Math.hypot(king.p.x-h.x,king.p.z-h.z,(king.p.y-h.y)*.6),near=smooth(24,3,d),side=pan(king.p.x,king.p.z,d),go=Math.min(1,Math.abs(king.speed)/14),chug=.72+.28*Math.sin(t*(king.battling?46:21))
         this.voices[0]((king.mended?.045:.070+.10*go)*near*chug+.018,side*.6,mix(82,190,go))
         this.voices[1](.0016+.0045*gust+.004*go*near,side*.5)
         this.voices[2](.012+.055*gust*(1-.5*dusk)+.05*go*near+.06*fly,side*.4,280+220*gust+300*go+400*fly)
         return
      }
      if(home){
         // The nearest boiler is the one that hisses.
         let hiss=0,side=0
         for(const b of boilers){const d=Math.hypot(b.x-h.x,b.n-n),v=smooth(24,4,d);if(v>hiss){hiss=v;side=pan(b.x,-b.n,d)}}
         // Where a vent is open, nobody misses it.
         const {steam}=run.trail.mill;for(const [i,b] of vents.entries())if(steam.high[i]>1){const d=Math.hypot(b.x-h.x,b.n-n,Math.max(0,b.y-h.y,h.y-b.y-steam.high[i])),v=(.9+steam.high[i]*.07)*smooth(17,1.5,d);if(v>hiss){hiss=v;side=pan(b.x,-b.n,d)}}
         this.voices[0](mix(.085,.13,awake)+mix(.03,.085,awake)*stroke,0,mix(105,150,awake)+60*stroke)
         this.voices[1](.004+.012*hiss*(.6+.4*Math.sin(t*.7))+.004*stroke*awake,side*.8)
         this.voices[2](.016+.05*fly,0,360+400*fly)
         return
      }
      const {roofs}=run.trail
      if(h.y>44){
         // High up there is wind, and under it whatever this shift sounds like:
         // the breath of the flues by day, ropes and crickets by night.
         const gust=.5+.5*Math.sin(t*.31)*Math.sin(t*.83+1),high=smooth(48,84,h.y),dark=roofs.shift.night?1:0;let warm=0,side=0
         flues.forEach((o,i)=>{const d=Math.hypot(o.x-h.x,o.n-n,Math.max(0,o.y-h.y,h.y-o.top)),v=roofs.breath.high[i]*smooth(22,1.5,d);if(v>warm){warm=v;side=pan(o.x,-o.n,d)}})
         let rope=0,far=0;for(const c of roofs.cable.cars){const d=Math.hypot(c.x-h.x,c.n-n,c.y-h.y),v=smooth(26,2,d)*Math.min(1,roofs.cable.speed/2);if(v>rope){rope=v;far=pan(c.x,-c.n,d)}}
         this.voices[0](.05*rope*(.7+.3*Math.sin(t*7.1))+.07*warm+.02*stroke,far*.6,mix(90,170,rope))
         this.voices[1](.0018+.004*gust*high+.009*warm+.010*fly,side*.7)
         this.voices[2](.030+.055*gust*(.4+.7*high)+.05*warm+.11*fly,side*.4,280+190*gust+240*warm+480*fly)
         if(dark){if((this.chirp-=step)<=0){this.chirp=this.r(.9,2.6);this.cricket(ctx,this.r(.0025,.006)*(1-.6*high),this.r(-1,1))}}
         else if((this.gull-=step)<=0){this.gull=this.r(6,15);this.cry(ctx,this.r(.010,.024),this.r(-1,1))}
         const nest=smooth(16,2,Math.hypot(h.x-dovecote.x,n-dovecote.n,h.y-dovecote.y));if(nest>0&&(this.coo-=step)<=0){this.coo=this.r(2,6);this.pigeon(ctx,this.r(.008,.018)*nest,pan(dovecote.x,-dovecote.n,8))}
         return
      }
      const gust=.5+.5*Math.sin(t*.31)*Math.sin(t*.83+1),high=smooth(12,34,h.y),wall=smooth(26,3,Math.max(0,n-31))
      this.voices[0](.05*wall*(.6+.6*stroke),pan(Math.min(100,h.x),-31,12)*.4,110)
      this.voices[1](.0025+.004*gust+.012*fly,.3*Math.sin(t*.2))
      this.voices[2](.045+.05*gust*(.5+.7*high)+.11*fly,0,300+200*gust+500*fly)
      if((this.gull-=step)<=0){this.gull=this.r(5,14);this.cry(ctx,this.r(.012,.03),this.r(-1,1))}
   }
}
void towers
