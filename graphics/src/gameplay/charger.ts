import {V,clamp,wrap} from '../math'
import {bat,tread,type Ground,type PatrolPath} from './enemies'
import type {Player} from './player'

// A foe that goes its rounds until it sees Vooo. Then it digs in, and bursts
// off: straight on, until something stops it. That makes it dizzy, and nobody
// has to be afraid of it for a moment. Every island dresses it in its own way
// and says how quick it is.
export type Mood='stroll'|'brace'|'charge'|'dizzy'
export interface Temper{
   walk:number
   charge:number
   /** It sees him between these two distances, no further above or below than `level`, and no further to the side than `aim`. */
   sight:readonly [near:number,far:number]
   level:number
   aim:number
   /** Seconds: digging in, the longest burst, out of breath, after a bump, after his shield, at rest before the next one. */
   brace:number
   burst:number
   spent:number
   bumped:number
   staggered:number
   rest:number
   /** Radians a second while it digs in. */
   turns:number
   /** It gets going bit by bit. */
   ramp?:boolean
   /** What it steps up, and what it steps down on its rounds. Water at this height is no ground. */
   climbs:number
   drops:number
   wet?:number
   lead:number
   recoil:readonly [charging:number,else_:number]
   /** What `phase` counts in a second: strolling, for each unit of its pace as well, digging in, bursting. */
   beat:readonly [number,number,number,number]
   bump:'thud'|'fizzle'
}
interface Hunt<F extends Ground>{
   hero:Player
   floor:F
   down:number
   spill?:object
   trail:object
   cue(kind:'zoomRev'|'zoomGo'|'fizzle'|'thud',at:V):void
}
// Past whatever is in its way: the smallest turn that does.
const past=[0,.45,-.45,.9,-.9,1.4,-1.4,2,-2,2.7,-2.7]
export class Charger<D extends PatrolPath=PatrolPath>{
   readonly p:V
   // Where a pebble finds it.
   readonly heart:number=.42
   yaw:number
   hit=-1
   readonly knock=new V()
   mood:Mood='stroll'
   clock=0
   phase:number
   /** How far it has gone, for whoever draws something that rolls. */
   turn=0
   private rest=.5
   private pause=0
   private way=1
   private course=0
   constructor(readonly def:D,index:number,private readonly temper:Temper){
      this.phase=index*2.419
      this.p=def.from.clone()
      this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
   }
   get batted(){return this.knock.lengthSq()>0&&this.hit>=0}
   get open(){return this.mood==='dizzy'}
   get recoil(){return this.temper.recoil[this.mood==='charge'?0:1]}
   bonk(from:V,floor:Ground){bat(this,from,floor)}
   pop(r:{hero:Player;floor:Ground}){this.bonk(r.hero.p,r.floor)}
   calm(){this.mood='stroll';this.clock=0;this.rest=this.temper.rest}
   stagger(){this.mood='dizzy';this.clock=this.temper.staggered}
   private free(floor:Ground,a:number,far:number,drops:number){
      const {p}=this,y=floor.surface(p.x+Math.sin(a)*far,p.z+Math.cos(a)*far,p.y+.5)
      return y>(this.temper.wet??-1e9)&&y-p.y<this.temper.climbs&&p.y-y<drops
   }
   private go(floor:Ground,a:number,s:number,dt:number){
      const {p}=this
      p.x+=Math.sin(a)*s;p.z+=Math.cos(a)*s;this.turn+=s
      p.y=tread(p.y,floor.surface(p.x,p.z,p.y+.5),s,dt)
   }
   private stroll(floor:Ground,dt:number){
      const {p,def,temper:o}=this,goal=this.way>0?def.to:def.from,gx=goal.x-p.x,gz=goal.z-p.z,left=Math.hypot(gx,gz)
      if(left<.16){this.way*=-1;this.clock=0;return}
      if(this.pause)return
      const want=Math.atan2(gx,gz),free=(a:number)=>this.free(floor,a,Math.min(left,.16),o.drops)&&this.free(floor,a,Math.min(left,.48),o.drops)
      // Past a stone, and not up and down on its edge. Without any way it waits.
      if(!this.clock||!free(this.course)){
         const a=past.find(a=>free(want+a))
         if(a===undefined){this.way*=-1;this.pause=.9;return}
         this.course=want+a;this.clock=a?.8:0
      }
      this.go(floor,this.course,Math.min(left,o.walk*def.pace*dt),dt)
      this.phase+=dt*(o.beat[0]+o.beat[1]*def.pace)
      this.yaw+=clamp(wrap(this.course-this.yaw),-dt*8,dt*8)
   }
   step<F extends Ground>(r:Hunt<F>,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const {p,temper:o}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz),aim=Math.atan2(dx,dz)
      this.clock=Math.max(0,this.clock-dt);this.rest=Math.max(0,this.rest-dt);this.pause=Math.max(0,this.pause-dt)
      if(this.mood==='stroll'){
         this.stroll(r.floor,dt)
         if(d>o.sight[0]&&d<o.sight[1]&&Math.abs(h.p.y-p.y)<o.level&&Math.abs(wrap(aim-this.yaw))<o.aim&&!this.rest&&!r.down&&!r.spill&&!('busy' in r.trail&&r.trail.busy)){
            this.mood='brace';this.clock=o.brace
            r.cue('zoomRev',p)
         }
      }else if(this.mood==='brace'){
         this.yaw+=clamp(wrap(aim-this.yaw),-dt*o.turns,dt*o.turns)
         this.phase+=dt*o.beat[2]
         if(!this.clock){this.mood='charge';this.clock=o.burst;r.cue('zoomGo',p)}
      }else if(this.mood==='charge'){
         const s=o.charge*dt*(o.ramp?clamp((o.burst-this.clock)*4+.2):1),on=this.free(r.floor,this.yaw,s+o.lead,o.climbs)
         this.phase+=dt*o.beat[3]
         if(on&&this.clock)this.go(r.floor,this.yaw,s,dt)
         else{this.mood='dizzy';this.clock=on?o.spent:o.bumped;r.cue(on?'fizzle':o.bump,p)}
      }else if(!this.clock)this.calm()
   }
}
