import {bat} from '../../src/gameplay/enemies'
import {V,clamp,wrap} from '../../src/math'
import type {Floor,Roamer} from './places'
import type {Run} from './run'

// A grape that has woken up on the wrong side. It strolls. When it sees Vooo
// it shakes itself, and then it rolls: straight on, until something stops it.
// What stops it makes it dizzy.
export type Mood='stroll'|'shake'|'roll'|'dizzy'
const stroll=1.25,fast=6.4
export class Grumbler{
   readonly p:V
   readonly heart=.40
   yaw:number
   hit=-1
   readonly knock=new V()
   mood:Mood='stroll'
   clock=0
   phase:number
   /** How far it has rolled, for whoever draws it. */
   turn=0
   private rest=.6
   private way=1
   private readonly ahead=new V()
   constructor(readonly def:Roamer,index:number){
      this.phase=index*2.419
      this.p=def.from.clone()
      this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
   }
   get batted(){return this.knock.lengthSq()>0&&this.hit>=0}
   get open(){return this.mood==='dizzy'}
   get recoil(){return this.mood==='roll'?5.4:3.9}
   bonk(from:V,floor:Floor){bat(this,from,floor)}
   pop(r:unknown){this.bonk((r as Run).hero.p,(r as Run).floor)}
   calm(){this.mood='stroll';this.clock=0;this.rest=1.5}
   stagger(){this.mood='dizzy';this.clock=1.5}
   private foot(floor:Floor,x:number,z:number){const y=floor.surface(x,z,this.p.y+.5);return y>.12&&Math.abs(y-this.p.y)<.34?y:undefined}
   step(r:Run,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const {p,def}=this,h=r.hero,dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      this.clock=Math.max(0,this.clock-dt);this.rest=Math.max(0,this.rest-dt)
      if(this.mood==='stroll'){
         const goal=this.way>0?def.to:def.from,gx=goal.x-p.x,gz=goal.z-p.z,left=Math.hypot(gx,gz)
         if(left<.16)this.way*=-1
         else{
            const s=Math.min(left,stroll*def.pace*dt),y=this.foot(r.floor,p.x+gx/left*s,p.z+gz/left*s)
            if(y===undefined)this.way*=-1
            else{p.set(p.x+gx/left*s,y,p.z+gz/left*s);this.turn+=s}
            this.phase+=dt*5.2*def.pace
            this.yaw+=clamp(wrap(Math.atan2(gx,gz)-this.yaw),-dt*7,dt*7)
         }
         if(d<8&&d>1.1&&Math.abs(h.p.y-p.y)<1.4&&!this.rest&&!r.down&&!r.spill&&!r.trail.busy){this.mood='shake';this.clock=.72;r.cue('zoomRev',p)}
      }else if(this.mood==='shake'){
         this.yaw+=clamp(wrap(Math.atan2(dx,dz)-this.yaw),-dt*6,dt*6);this.phase+=dt*24
         if(!this.clock){this.mood='roll';this.clock=1.9;this.ahead.set(Math.sin(this.yaw),0,Math.cos(this.yaw));r.cue('zoomGo',p)}
      }else if(this.mood==='roll'){
         const s=fast*dt*clamp((1.9-this.clock)*4+.2),y=this.foot(r.floor,p.x+this.ahead.x*(s+.36),p.z+this.ahead.z*(s+.36))
         this.turn+=s
         if(y===undefined||!this.clock){this.mood='dizzy';this.clock=y===undefined?2.2:1.1;r.cue(y===undefined?'thud':'fizzle',p)}
         else{p.x+=this.ahead.x*s;p.z+=this.ahead.z*s;p.y=r.floor.surface(p.x,p.z,p.y+.5)}
      }else if(!this.clock)this.calm()
   }
}
