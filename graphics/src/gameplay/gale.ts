import {V,clamp,smooth} from '../math'
import type {Placed} from './directory'
import type {Damp} from './fire'
import type {Part} from './parts'
import type {Player} from './player'

// A wind that comes out of somewhere, comes and goes, and stops at whatever
// stands in its way. It pushes him, it blows out what he carries, and it takes
// the parasol up where it runs against a wall.
export interface Blow{
   /** The holes it comes out of, and where to. */
   mouths:readonly {at:V;way:V}[]
   /** As far as this nothing helps but a wall in between, and this far it is felt. */
   near:number;far:number
   /** How wide it opens: at the mouth, and per metre. */
   wide:readonly [number,number]
   power():number
   /** Metres per second against his legs, right in front of it. */
   push?:number
   /** How fast it carries the parasol up at a point, at full strength. */
   lift?(p:V):number
}
interface Host{readonly hero:Player;readonly floor:{rock?:{hit(at:V,way:V,far:number):{distance:number}|null|undefined}}}
const from=new V(),way=new V()
export class Gale<P extends Placed=Placed> implements Part<P>{
   constructor(readonly r:Host,readonly o:Blow){}
   /** From 0 to 1: how much of it reaches a point now. */
   at(p:V,up=1){
      const {o,r}=this,power=o.power()
      if(power<.05)return 0
      let most=0
      for(const m of o.mouths){
         way.set(p.x-m.at.x,p.y+up-m.at.y,p.z-m.at.z)
         const along=way.x*m.way.x+way.z*m.way.z
         if(along<.4||along>o.far)continue
         const side=Math.abs(way.x*m.way.z-way.z*m.way.x),w=o.wide[0]+o.wide[1]*along
         if(side>w)continue
         const f=(1-smooth(o.far*.7,o.far,along))*(1-smooth(w*.8,w,side))*power
         if(f<=most)continue
         // Is there anything in between?
         from.copy(m.at).addScaledVector(m.way,.9);way.set(p.x-from.x,p.y+up-from.y,p.z-from.z)
         const d=way.length();if(r.floor.rock?.hit(from,way.multiplyScalar(1/Math.max(.01,d)),d-.45))continue
         most=f
      }
      return most
   }
   readonly wet:Damp=Object.assign((p:V)=>this.at(p)<.3?0 as const:this.o.mouths.some(m=>Math.hypot(p.x-m.at.x,p.z-m.at.z)<this.o.near)?2 as const:1 as const,{out:'Whoosh! Blown out. The bowl still burns: fetch another one.'})
   readonly lift=(p:V)=>{const f=this.at(p,.4);return f>.2?(this.o.lift?.(p)??0)*clamp(f*1.4):0}
   before(){
      const {r:{hero:h},o}=this,f=o.push?this.at(h.p):0
      if(f<.1)return
      const m=o.mouths[0].way,k=o.push!*f*(h.guard?.35:1)*(1-.6*smooth(o.near*.6,o.far,Math.hypot(h.p.x-o.mouths[0].at.x,h.p.z-o.mouths[0].at.z)))
      h.push.x=Math.max(Math.abs(h.push.x),Math.abs(m.x*k))*Math.sign(m.x);h.push.z=Math.max(Math.abs(h.push.z),Math.abs(m.z*k))*Math.sign(m.z)
   }
}
