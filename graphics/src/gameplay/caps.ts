import type {Sfx} from '../../../src/audio/audio'
import type {V} from '../math'
import type {Placed} from './directory'
import type {Part} from './parts'
import type {Player} from './player'

// Mushrooms one bounces on. Every place of the kind 'spring' is one; the
// wayside draws it, its girth is known, and here is what it does.
interface Host{t:number;readonly hero:Player;readonly book:{places:readonly Placed[]}
   speak(text:string,time?:number,id?:string):void
   cue(kind:Sfx,at:V):void}
/** How fast one leaves it: 4.2 metres up from the cap. */
export const boing=13.63
export class Caps<P extends Placed=Placed> implements Part<P>{
   private readonly caps:readonly Placed[]
   private readonly told=new Set<string>()
   private last=-9
   constructor(readonly r:Host,private readonly power:(o:Placed)=>number=()=>boing){this.caps=r.book.places.filter(o=>o.kind==='spring')}
   reset(){this.last=-9}
   step(){
      const {r}=this,h=r.hero
      for(const o of this.caps){
         const d=Math.hypot(h.p.x-o.at.x,h.p.z-o.at.z),dy=h.p.y-o.at.y
         if(d>2.5||Math.abs(dy)>2)continue
         if(o.text&&!this.told.has(o.id)){this.told.add(o.id);r.speak(o.text,4.4,o.id)}
         if(d>1.01||dy>.74||dy<-.25||h.v.y>.1||r.t-this.last<.34)continue
         this.last=r.t
         // Whoever walks on to it gets as high as whoever falls on it.
         h.leap('boing',Math.sqrt(this.power(o)**2+2*21.88*Math.max(0,.692-dy)))
      }
   }
}
