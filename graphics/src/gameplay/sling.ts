import {V,clamp,damp,wrap} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Orders,Player} from './player'
import type {Gifts} from './gifts'
import {Boomerang} from './boomerang'
import {held} from './hands'

// The slingshot comes out of a chest in the Cherry Sky. From then on it is on
// his hip wherever he goes. How it looks for something to hit, how it is drawn
// and how a pebble flies is the same everywhere. What there is to hit, and
// what happens then, is up to the island.
export interface Target{readonly p:V;hit:number;readonly heart:number;readonly hard?:boolean}
export interface Mark{id:string;at:V;bell?:object;foe?:Target
   // Anything else that answers to a pebble, and whether one looks up at it.
   hit?:(at:V)=>void;high?:boolean
   // It moves, and `at` moves with it. And one finds it whichever way one looks.
   live?:boolean;wide?:boolean
   // How far off it can be hit, if it is not the usual distance, and whether
   // it may be right in front of him.
   far?:number;close?:boolean
   // The same for the boomerang, which does not fly as far as a pebble.
   thrown?:number
}
export interface Shot<M extends Mark=Mark>{p:V;from:V;to:V;mark?:M;age:number;span:number;spent:number;hops?:number}
export interface Archer{
   readonly hero:Player
   readonly gifts:Pick<Gifts,'has'|'owns'>
   readonly journal?:{flags:Set<string>;carries(tool:string):boolean}
   readonly floor:{rock?:{hit(at:V,way:V,far:number):{distance:number;point:V}|null|undefined}}
   t:number
   cue(kind:Sfx,at:V):void
}
export interface Range<M extends Mark>{
   armed():boolean
   // Carried along, or watching something.
   busy():boolean
   marks():M[]
   strike(mark:M,at:V):void
   loosed?():void
}
// With an address on them they go farther, but only to whoever it says there:
// a target stays as far away as it was meant to be.
export const range=20,posted=32,nock=.13,reach=15,rate=.42,brisk=.22,ricochet=8
const line=new V(),eye=new V()
export class Sling<M extends Mark=Mark>{
   // Everybody it could hit, and what happens to him then. The sword asks, too.
   foes(){return this.on.marks().filter(m=>m.foe)}
   fell(m:M,at:V){if(m.foe)this.on.strike(m,at)}
   // What it would hit now, how far it is raised and drawn.
   aim?:M
   // The next best foe or bell, for whoever throws two at once. Never a dewdrop:
   // that one turns, and nobody wants it turned by accident.
   spare?:M
   aimAge=0
   readonly shots:Shot<M>[]=[]
   raise=0
   draw=0
   private last=-9
   private pending=-1
   private look=0
   /** The other thing for far away. It is aimed just like the slingshot. */
   readonly disc:Boomerang<M>
   constructor(readonly r:Archer,private readonly on:Range<M>){this.disc=new Boomerang<M>(r,()=>on.marks(),(m,at)=>{m.hit?.(at);on.strike(m,at)})}
   get moon(){const {journal}=this.r;return !!journal&&held(journal,'far')?.id==='boomerang'}
   get armed(){return this.on.armed()||this.moon}
   reset(){
      this.aim=this.spare=undefined;this.shots.length=0
      this.raise=this.draw=this.aimAge=0;this.pending=-1;this.disc.reset()
   }
   // Nearest to where the player looks wins, and only what is in sight.
   private seek(){
      const {hero:h,floor,gifts}=this.r,{moon}=this
      let best:M|undefined,score=Infinity,next:M|undefined,second=Infinity
      eye.copy(h.p).y+=1.18
      for(const m of this.on.marks()){
         line.subVectors(m.at,eye)
         const d=line.length()
         if(d>(moon?m.thrown??reach:m.far??(m.foe&&gifts.has('label')?posted:range))||d<(m.close?.25:1.1))continue
         const turn=Math.abs(wrap(Math.atan2(line.x,-line.z)-this.look))
         if(!m.wide&&turn>(m.id===this.aim?.id?1.16:1.02))continue
         const value=turn*(1.1+4/d)+d*.035-(m.id===this.aim?.id?.22:0)-(m.foe?0:.12)+(m.foe?.hard?.7:0),also=!!(m.foe||m.bell)
         if(value>=(also?second:score))continue
         if(floor.rock?.hit(eye,line.multiplyScalar(1/d),d-.5))continue
         if(value<score){
            if(best&&(best.foe||best.bell)){next=best;second=score}
            best=m;score=value
         }else{next=m;second=value}
      }
      this.spare=gifts.has('twins')&&!moon?next:undefined
      if(best?.id!==this.aim?.id)this.aimAge=0
      this.aim=best
   }
   private loose(){
      const {r,look,aim:m}=this,h=r.hero,from=h.p.clone()
      if(this.moon){this.disc.throw(look,m);this.on.loosed?.();return}
      from.y+=1.06
      from.x+=Math.sin(h.yaw)*.42;from.z+=Math.cos(h.yaw)*.42
      const to=m?m.at.clone():from.clone().add(new V(Math.sin(look)*17,-1.2,-Math.cos(look)*17))
      if(!m&&r.floor.rock){
         line.subVectors(to,from);const d=line.length(),hit=r.floor.rock.hit(from,line.multiplyScalar(1/d),d)
         if(hit)to.copy(hit.point)
      }
      this.shots.push({p:from.clone(),from,to,mark:m,age:0,span:Math.max(.08,from.distanceTo(to)/31),spent:-1})
      r.cue('sling',from)
      this.on.loosed?.()
      if(!r.gifts.has('twins'))return
      // The second one goes for something else, or flies along beside it.
      const s=this.spare,aside=s?s.at.clone():to.clone().add(new V(Math.cos(look)*.42,.16,Math.sin(look)*.42))
      this.shots.push({p:from.clone(),from:from.clone(),to:aside,mark:s,age:-.07,span:Math.max(.08,from.distanceTo(aside)/31),spent:-1})
   }
   // A cog for a pebble: off one of them, and on to whoever stands closest.
   private bounce(s:Shot<M>){
      let next:M|undefined,near=ricochet
      for(const m of this.on.marks()){
         if(!m.foe||m.foe===s.mark?.foe||m.foe.hit>=0||this.shots.some(o=>o.spent<0&&o.mark?.foe===m.foe))continue
         const d=m.at.distanceTo(s.p)
         if(d<near&&!this.r.floor.rock?.hit(s.p,line.subVectors(m.at,s.p).multiplyScalar(1/Math.max(.01,d)),d-.5)){near=d;next=m}
      }
      if(next)this.shots.push({p:s.p.clone(),from:s.p.clone(),to:next.at.clone(),mark:next,age:0,span:Math.max(.08,near/24),spent:-1,hops:(s.hops??0)+1})
   }
   step(dt:number,orders:Orders){
      const {r}=this,h=r.hero,free=this.armed&&!this.on.busy()&&!h.guard
      this.look=orders.look??Math.PI-h.yaw
      this.aimAge+=dt
      if(free)this.seek();else this.aim=undefined
      const since=r.t-this.last
      if(orders.shoot&&free&&!h.stun&&since>(r.gifts.owns('band')?brisk:rate)&&this.pending<0&&!this.disc.out){this.pending=0;this.last=r.t}
      orders.shoot=false
      if(this.pending>=0){
         // Turn to the target while the band goes back, then let go.
         const m=this.aim
         const goal=m?Math.atan2(m.at.x-h.p.x,m.at.z-h.p.z):Math.PI-this.look
         h.yaw+=wrap(goal-h.yaw)*(1-Math.exp(-dt*34))
         this.pending+=dt
         if(this.pending>=nock){this.pending=-1;this.loose()}
      }
      this.raise=damp(this.raise,since<.62?1:0,since<.62?30:9,dt)
      this.draw=damp(this.draw,this.pending>=0?1:0,this.pending>=0?24:46,dt)
      for(const s of this.shots){
         s.age+=dt
         if(s.spent>=0){s.spent+=dt;continue}
         const foe=s.mark?.foe
         if(foe&&foe.hit<0)s.to.copy(foe.p).y+=foe.heart
         if(s.mark?.live)s.to.copy(s.mark.at)
         const f=clamp(s.age/s.span)
         s.p.lerpVectors(s.from,s.to,f).y+=.055*s.from.distanceTo(s.to)*f*(1-f)
         if(f<1)continue
         s.spent=0
         if(!s.mark){r.cue('pebbleTink',s.p);continue}
         s.mark.hit?.(s.p)
         this.on.strike(s.mark,s.p)
         if(foe&&r.gifts.has('cogs')&&(s.hops??0)<2)this.bounce(s)
      }
      while(this.shots.length&&this.shots[0].spent>.3)this.shots.shift()
      this.disc.step(dt)
   }
}
