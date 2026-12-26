import {V} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Placed} from './directory'
import type {Mark,Part} from './parts'
import type {Player} from './player'
import type {Shot} from './sling'

// Fire can be carried. Brush a bowl that burns, and a flame goes along; brush
// one that does not, and it does. Water puts out what he carries. And a pebble
// that flies through a flame on its way sets fire to what it hits.
export interface Bowl{
   id:string
   /** Where the flame is. */
   at:V
   /** It has always burned. */
   source?:boolean
   /** It burns when something else says so. */
   burning?():boolean
   size?:number
   /** From how close, on the ground, one can reach it. */
   reach?:number
   /** Not to be lit from here: something else does that. */
   shut?():boolean
   lit?():void
}
export interface Tinder{
   id:string
   at:V
   /** How far it reaches to both sides, and up. */
   wide:number;high:number
   burnt?():void
}
interface Host{
   readonly hero:Player;t:number;dirty:boolean;hintId:string
   readonly journal:{flags:Set<string>}
   cue(kind:Sfx,at:V,tone?:number):void
   speak(text:string,time?:number,id?:string):void
}
interface Hand{ember:number;readonly sling:{readonly shots:readonly Shot<Mark>[]};once(key:string,text:string,time?:number):void}
/** What comes down on him: nothing, drops that a shield keeps off, or a gush. */
export type Wet=0|1|2
/** Water or wind, and what Pip says when it has put the flame out. */
export type Damp=((p:V)=>Wet)&{out?:string}
export interface Kindling{bowls?:readonly Bowl[];tinder?:readonly Tinder[];wet?:readonly Damp[]
   /** How long a flame lasts that is carried. */
   seconds?:number
   says?:Partial<typeof words>}
const words={
   took:'A flame to carry! Water is its enemy.',
   out:'The flame is out. The bowl still burns: fetch another one.',
   wet:'Pfff! Wet. The bowl still burns: fetch another one.',
   shield:'The shield keeps the flame alive!',
   dry:'Dry vines. They would burn like straw.'
}
const a=new V(),b=new V()
export class Fires<P extends Placed=Placed> implements Part<P>{
   readonly bowls:Bowl[]
   readonly tinder:Tinder[]
   readonly wet:Damp[]
   readonly seconds:number
   /** Fire that runs along something: whoever makes it adds where it is now. */
   readonly running:(()=>Iterable<{at:V;size:number}>)[]=[]
   /** When something caught fire, in the time of the run. */
   readonly since=new Map<string,number>()
   private readonly says:typeof words
   private pattered=-9
   /** The flame in his hand has done what it was fetched for. Nobody minds if it goes out now. */
   private spent=false
   /** His hands are full just now: he takes no flame. */
   full=()=>false
   constructor(readonly r:Host,readonly hand:Hand,o:Kindling){
      this.bowls=[...o.bowls??[]];this.tinder=[...o.tinder??[]];this.wet=[...o.wet??[]];this.seconds=o.seconds??18;this.says={...words,...o.says}
   }
   burns(o:Bowl){return o.source||(o.burning?o.burning():this.r.journal.flags.has(o.id))}
   gone(o:Tinder){return this.r.journal.flags.has(o.id)}
   add({bowls=[],tinder=[],wet=[]}:Kindling){this.bowls.push(...bowls);this.tinder.push(...tinder);this.wet.push(...wet)}
   /** Every flame there is now, also the one in his hand. */
   *flames():Iterable<V>{for(const o of this.bowls)if(this.burns(o))yield o.at;if(this.hand.ember>0)yield this.torch}
   get torch(){const {p,yaw}=this.r.hero;return b.set(p.x+Math.sin(yaw)*.3-Math.cos(yaw)*.38,p.y+1.35,p.z+Math.cos(yaw)*.3+Math.sin(yaw)*.38)}
   /** Does the straight line between two points pass through a flame? How far along? */
   through(from:V,to:V,near=.72){
      const way=a.subVectors(to,from),l2=way.lengthSq()
      for(const f of this.flames()){
         const k=((f.x-from.x)*way.x+(f.y-from.y)*way.y+(f.z-from.z)*way.z)/l2
         if(k<-.02||k>.96)continue
         // The pebble flies in a shallow arc.
         const y=from.y+way.y*k+.055*Math.sqrt(l2)*k*(1-k)
         if(Math.hypot(from.x+way.x*k-f.x,(y-f.y)*.75,from.z+way.z*k-f.z)<near)return Math.max(0,k)
      }
      return -1
   }
   light(o:Bowl){
      if(this.burns(o))return
      const {r}=this
      r.journal.flags.add(o.id);r.dirty=this.spent=true;this.since.set(o.id,r.t)
      r.cue('ignite',o.at);r.cue('silverNote',o.at)
      o.lit?.()
   }
   ignite(o:Tinder){
      if(this.gone(o))return
      const {r}=this
      r.journal.flags.add(o.id);r.dirty=this.spent=true;this.since.set(o.id,r.t)
      r.cue('webBurn',o.at);o.burnt?.()
   }
   quench(says=this.says.wet){
      if(this.hand.ember<=0)return
      this.hand.ember=0;this.r.cue('fizzle',this.r.hero.p)
      if(!this.spent)this.r.speak(says,3.2)
   }
   reset(){this.hand.ember=0}
   step(dt:number){
      const {r,hand,says}=this,h=r.hero
      if(hand.ember>0){
         hand.ember-=dt
         if(hand.ember<=0){hand.ember=.001;this.quench(says.out)}
         let wet:Wet=h.p.y<-.12?2:0,out:string|undefined
         for(const f of this.wet){const w=f(h.p);if(w>wet){wet=w;out=f.out}}
         if(wet===2||wet===1&&!h.guard)this.quench(out)
         else if(wet&&r.t-this.pattered>.35){this.pattered=r.t;r.cue('pebbleTink',h.p);hand.once('dryUnder',says.shield,2.6)}
      }
      for(const o of this.bowls){
         const d=Math.hypot(o.at.x-h.p.x,o.at.z-h.p.z),dy=o.at.y-h.p.y,near=o.reach??1.35
         if(d>near||dy<-.4||dy>2.5)continue
         if(this.burns(o)){
            if(this.full())continue
            if(hand.ember<=0){this.spent=false;r.cue('ignite',o.at);hand.once('took',says.took,3.6)}
            hand.ember=Math.max(hand.ember,this.seconds)
         }else if(hand.ember>0&&!o.burning&&!o.shut?.())this.light(o)
      }
      for(const o of this.tinder){
         if(this.gone(o))continue
         const d=Math.hypot(o.at.x-h.p.x,o.at.z-h.p.z)
         if(d>o.wide+.75||h.p.y>o.at.y+o.high||h.p.y<o.at.y-1.6)continue
         if(hand.ember>0)this.ignite(o);else hand.once('dry',says.dry,3)
      }
   }
   /** Only what a pebble would really set on fire from here is worth a mark. */
   marks(list:Mark[]){
      const h=this.r.hero.p,from=new V(h.x,h.y+1.12,h.z)
      const offer=(id:string,at:V,then:()=>void)=>{
         if(at.distanceToSquared(from)>400||this.through(from,at)<0)return
         list.push({id,at,wide:false,hit:()=>{const s=this.hand.sling.shots.find(s=>s.mark?.id===id);if(s&&this.through(s.from,s.to)>=0)then()}})
      }
      for(const o of this.bowls)if(!o.burning&&!this.burns(o)&&!o.shut?.())offer(o.id,o.at,()=>this.light(o))
      for(const o of this.tinder)if(!this.gone(o))offer(o.id,o.at.clone().setY(o.at.y+o.high*.45),()=>this.ignite(o))
   }
}
