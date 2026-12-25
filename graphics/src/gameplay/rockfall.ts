import {V,clamp} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Part} from './parts'
import type {Player} from './player'

// Something shakes, and what was loose comes down. First dust trickles from
// where a stone hangs, so that nobody is hit who looks up or walks on.
export interface Falling{at:V;top:number;age:number;size:number;turn:number;hit:boolean;landed:number}
export interface Shake{
   /** Where stones can come down: the point below, or nothing. */
   spot(near:V,k:number):V|undefined
   top(at:V):number
   many?:number
   /** Does anything keep him dry where he is? */
   shelter?(p:V):boolean
}
interface Host{readonly hero:Player;t:number;hurt(from:V):void;cue(kind:Sfx,at:V):void}
export const warning=1.05
export class Rockfall<P extends Placed=Placed> implements Part<P>{
   readonly stones:Falling[]=[]
   constructor(readonly r:Host,readonly o:Shake){}
   reset(){this.stones.length=0}
   shake(){
      const {o,r}=this
      for(let k=0;k<(o.many??4);k++){
         const at=o.spot(r.hero.p,k);if(!at)continue
         this.stones.push({at,top:o.top(at),age:-.22*k,size:.24+.10*((k*.618)%1),turn:k*2.1,hit:false,landed:-1})
      }
   }
   /** How high a stone hangs or flies above its place. */
   static height(s:Falling){return s.age<warning?s.top-s.at.y:Math.max(0,s.top-s.at.y-.5*19*(s.age-warning)**2)}
   step(dt:number){
      const {r,stones}=this,h=r.hero
      for(const s of stones){
         s.age+=dt
         if(s.landed>=0||s.age<warning)continue
         const y=Rockfall.height(s)
         if(!s.hit&&y<1.25&&y>-.1&&Math.hypot(h.p.x-s.at.x,h.p.z-s.at.z)<s.size+.24&&Math.abs(h.p.y-s.at.y)<1.3&&!this.o.shelter?.(h.p)){s.hit=true;if(!h.guard)r.hurt(s.at);else r.cue('block',h.p)}
         if(y<=0){s.landed=s.age;r.cue('thud',s.at)}
      }
      for(let i=stones.length-1;i>=0;i--)if(stones[i].landed>=0&&stones[i].age-stones[i].landed>1.5)stones.splice(i,1)
   }
   /** For the picture: dust before, crumbs after. */
   static dust(s:Falling){return s.age<warning?clamp(s.age/.25):s.landed<0?0:clamp(1-(s.age-s.landed)/1.1)}
}
