import {Ambience as Shared,drip,type Speak} from '../../src/gameplay/ambience'
import {clamp,mix,smooth} from '../../src/math'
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
export class Ambience extends Shared{
   private chime=6
   private drop=2
   constructor(){super([{hz:260,shape:'lowpass',q:.6},{hz:2100,shape:'bandpass',q:.6},{hz:3600,shape:'highpass',q:.6}],{seed:4413,seconds:4.3,keep:.9,fresh:.3,crackle:false,seam:.2,glide:.3})}
   // Returns the silver bell the wind has just touched, if any.
   update(ctx:AudioContext|null,run:Run,yaw:number){
      let touched:ReturnType<Ambience['hear']>
      this.breathe(ctx,run.t,speak=>{touched=this.hear(ctx!,run,yaw,speak)})
      return touched
   }
   private hear(ctx:AudioContext,run:Run,yaw:number,speak:Speak):{bell:Run['book']['places'][number];volume:number;pan:number}|undefined{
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
         speak(0,.026+.030*sigh*(.5+.5*full)+.05*near+.07*b+.10*climb.gust,0,150+70*sigh+90*near+150*b+330*rush+260*climb.gust)
         speak(1,.003+.010*near+.014*b+.02*climb.gust,.5*Math.sin(t*.9),1500+500*sigh+900*rush)
         speak(2,.006*full+.012*b,.3*Math.sin(t*.6),3900)
         return
      }
      speak(0,mix(.05+.05*gust+(up?.045:0),.03,cave)+.12*fly,0,mix(190+120*gust,150,cave)+420*fly)
      speak(1,(.006+.012*gust)*(1-.8*cave)+.02*fly,.4*Math.sin(t*.2),1700+700*gust+900*fly)
      speak(2,(cave?.026:.02)*hush,side*.8,cave?2300:3600)
      if(cave){
         this.drop-=this.step
         if(this.drop<=0){this.drop=this.r(.7,3.6);drip(ctx,this.r(620,1180),this.r(.006,.022),this.r(-1,1))}
         return
      }
      if(up)speak(2,.010+.010*gust,.5*Math.sin(t*.5),4200)
      this.chime-=this.step
      if(this.chime>0||ride)return
      this.chime=this.r(5,11)
      const near=run.book.places.filter(o=>o.kind==='bell'&&!run.trail.unlocked(o)&&o.at.distanceTo(h)<44)
      if(!near.length)return
      const o=near[Math.floor(this.r(0,near.length-.001))]
      return {bell:o,volume:.16*smooth(46,8,o.at.distanceTo(h)),pan:((o.at.x-h.x)*Math.cos(yaw)+(o.at.z-h.z)*Math.sin(yaw))/Math.max(2,o.at.distanceTo(h))}
   }
}
