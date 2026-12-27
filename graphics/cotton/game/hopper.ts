import {V,clamp,wrap} from '../../src/math'
import type {Foe,Ground} from '../../src/gameplay/enemies'
import type {Player} from '../../src/gameplay/player'
import type {Sfx} from '../../../src/audio/audio'
import type {Roamer} from './places'

// A lollipop that cannot sleep, and so it hops. It hops up and down its beat, and when it sees Vooo it hops after him,
// always to where he stands when it leaves the ground. While it is in the air one can walk out of its way. Whoever lands
// on it drives it into the ground.
interface World{hero:Player;floor:Ground;t:number;hurt(p:V):void;cue(kind:Sfx,at:V,tone?:number):void}
export const airtime=.74,wait=.46
export class Hopper implements Foe<World>{
   readonly p:V
   readonly heart=.62
   readonly away=false
   readonly peace=false
   readonly knock=new V()
   yaw:number;lift=0;hit=-1
   /** Seconds since it left the ground, or below nought until it does. */
   clock:number
   chasing=false
   /** Driven into the ground, and not merely knocked away. */
   sunk=false
   private to=0
   private readonly from_=new V()
   private readonly goal=new V()
   constructor(readonly def:Roamer,index:number){this.p=def.from.clone();this.from_.copy(this.p);this.goal.copy(this.p);this.clock=-.3-index*.17%.7;this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)}
   get batted(){return !this.sunk&&this.hit>=0}
   calm(){this.chasing=false}
   private leap(r:World){
      const {p,def,goal,from_}=this,h=r.hero.p,d=Math.hypot(h.x-p.x,h.z-p.z),home=Math.hypot(p.x-def.from.x,p.z-def.from.z)
      this.chasing=d<(this.chasing?9:7.2)&&Math.abs(h.y-p.y)<2.2&&home<17
      const at=this.chasing?h:[def.from,def.to][this.to],x=at.x-p.x,z=at.z-p.z,far=Math.hypot(x,z)
      if(!this.chasing&&far<1){this.to=1-this.to}
      const step=Math.min(far,this.chasing?2.55:1.7*def.pace),k=far>.01?step/far:0
      from_.copy(p);goal.set(p.x+x*k,p.y,p.z+z*k)
      const y=r.floor.surface(goal.x,goal.z,p.y+1.2)
      // It neither hops off a cliff nor into the water, nor up a wall.
      if(y<.15||Math.abs(y-p.y)>1.05){goal.copy(p);this.to=1-this.to;this.chasing=false}else goal.y=y
      if(far>.2)this.yaw+=clamp(wrap(Math.atan2(x,z)-this.yaw),-1.6,1.6)
      this.clock=0
   }
   step(r:World,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const was=this.clock;this.clock+=dt
      if(was<0&&this.clock>=0)this.leap(r)
      if(this.clock>=0&&this.clock<airtime){const f=this.clock/airtime;this.p.lerpVectors(this.from_,this.goal,f);this.lift=(this.chasing?1.25:.72)*4*f*(1-f)}
      else if(was>=0&&was<airtime){this.p.copy(this.goal);this.lift=0;this.clock=-(this.chasing?wait:wait*1.5);if(r.hero.p.distanceTo(this.p)<13)r.cue('boing',this.p)}
   }
   bop(r:World){this.hit=0;this.sunk=true;r.cue('stomp',this.p)}
   pop(r:World){this.toss(r.hero.p)}
   toss(from:V){this.hit=0;this.sunk=false;this.knock.subVectors(this.p,from).setY(0);if(this.knock.lengthSq()<.001)this.knock.set(1,0,0);this.knock.normalize().multiplyScalar(2.1)}
   touch(r:World){r.hurt(this.p)}
}
