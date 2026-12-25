import {clamp,mix,smooth} from '../math'
import type {Rig} from '../cast/rig'
import type {Player} from '../gameplay/player'
import type {Deed} from '../gameplay/deeds'
import {reach} from './arms'

// He pulls a lever with his whole weight, walks a wheel round hand over hand,
// strikes a bell and drums with both hands. Laid over the finished walk.
export class Deeds{
   private deed?:Deed
   private age=0
   private ease=0
   reset(){this.deed=undefined;this.ease=0}
   // It keeps its own time: the world may stand still for a scene meanwhile.
   pose(r:Rig,h:Player,dt:number){
      if(h.deed&&h.deed!==this.deed){this.deed=h.deed;this.age=0}
      const o=this.deed
      if(!o)return
      this.age+=dt
      const t=this.age,held=h.deed===o&&h.grounded&&!h.stun
      this.ease=held?1:Math.max(0,this.ease-dt*7)
      const w=smooth(0,.075,t)*smooth(o.span,o.span-.22,t)*this.ease
      if(t>=o.span||w<=0&&t>.1){this.deed=undefined;return}
      const s=Math.sin(h.yaw),c=Math.cos(h.yaw),x=o.at.x-h.p.x,z=o.at.z-h.p.z,ahead=x*s+z*c,aside=clamp(x*c-z*s,-.2,.2)
      const far=clamp(ahead-o.near+.42,.3,.47),[left,right]=r.limbs
      // With both hands at work the shield hangs outside on his upper arm.
      if(o.act!=='ring'&&o.act!=='press')r.heave=Math.max(r.heave,w)
      const bow=(waist:number,sink:number,lean=0)=>{r.waist.rotation.x+=waist*w;r.waist.rotation.z+=lean*w;r.head.rotation.x-=waist*.62*w;r.root.position.y-=sink*w}
      if(o.act==='pull'){
         // Up to the handle, and then down with it until he hangs on it.
         const f=smooth(.05,.36,t),back=.05*smooth(.36,.46,t)*smooth(.6,.46,t)
         bow(mix(-.10,.52,f),.10*f)
         for(const l of r.limbs)reach(r,l,aside+l.sign*.062,mix(1.34,.50,f)+back,far-.05*f,w)
      }else if(o.act==='turn'||o.act==='wind'){
         // Both hands go a quarter of the way round, let go, and take hold anew.
         const f=t*1.75,p=f-Math.floor(f),turn=p<.62?smooth(0,.62,p):1-smooth(.62,1,p),off=p<.62?0:Math.sin((p-.62)/.38*Math.PI),a=mix(-.85,.85,turn)
         bow(.20,.05,-.13*a)
         r.chest.rotation.y+=.10*a*w
         const flat=o.act==='wind'
         for(const l of r.limbs){
            const x=l.sign*.165*Math.cos(a),y=-l.sign*.165*Math.sin(a)
            reach(r,l,aside+x,o.high+(flat?.06*off:y),far-(flat?.05-.55*y:.07*off),w)
         }
      }else if(o.act==='ring'){
         // One good swing, and the arm follows it through.
         const f=smooth(0,.10,t),on=smooth(.10,.34,t),back=smooth(.34,.62,t)
         bow(.20*f-.12*back,.03*f)
         r.waist.rotation.y+=(mix(-.5,.34,f)+.12*on)*(1-back)*w
         reach(r,left,mix(-.30,mix(.02,.16,on),f),mix(1.12,o.high-.04*on,f),mix(-.06,far,f)-.10*back,w)
      }else if(o.act==='drum'){
         // Left, right, and both at once.
         const beat=(at:number)=>1-Math.abs(Math.sin(clamp((t-at)/.17,-1,1)*Math.PI/2))
         const a=Math.max(beat(.06),beat(.42)),b=Math.max(beat(.22),beat(.42))
         bow(.12+.12*Math.max(a,b),.02+.03*Math.max(a,b))
         reach(r,left,aside-.13,o.high+.30*(1-a),far,w);reach(r,right,aside+.13,o.high+.30*(1-b),far,w)
      }else{
         // The card goes in, the lever comes down.
         const f=smooth(.04,.16,t)*smooth(.46,.30,t)
         bow(.10+.14*f,.03*f)
         r.waist.rotation.y+=.22*f*w
         reach(r,left,aside-.04,o.high+.05*(1-f),mix(.24,far,f),w)
      }
   }
}
