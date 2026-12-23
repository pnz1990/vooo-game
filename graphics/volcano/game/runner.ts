import {V,clamp,wrap} from '../../src/math'
import type {Floor} from './floor'
import type {Runner} from './places'
import type {Run} from './run'

export type Gait='trot'|'rev'|'go'|'pant'
export const burst=3.1
const trot=1.72

// The Strawblaze. It trots along its beat until Vooo is ahead of it, digs
// in for half a second, then burns off in a dead straight line. After a
// burst it has to catch its breath.
export class Blaze{
   readonly p:V
   // Where a pebble finds it.
   readonly heart=.42
   yaw:number
   phase:number
   hit=-1
   knock=new V()
   mood:Gait='trot'
   clock=0
   private rest=.4
   private way=1
   private ahead=new V()
   constructor(readonly def:Runner,index:number){
      this.phase=index*2.419
      this.p=def.from.clone()
      this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
   }
   get batted(){return this.knock.lengthSq()>0&&this.hit>=0}
   get open(){return this.mode==='pant'}
   get mode(){return this.mood}
   bonk(from:V,floor:Floor){
      this.hit=0
      this.knock.subVectors(this.p,from).setY(0)
      if(this.knock.lengthSq()<.001)this.knock.set(1,0,0)
      this.knock.normalize()
      const origin=this.p.clone();origin.y+=.61
      const edge=floor.rock?.hit(origin,this.knock,2.35)
      this.knock.multiplyScalar(edge?clamp(edge.distance-.328,.03,2.06):2.06)
   }
   calm(){this.mood='trot';this.clock=0;this.rest=1.6}
   stagger(){this.mood='pant';this.clock=1.35}
   private free(floor:Floor,dx:number,dz:number){
      const {p}=this,x=p.x+dx,z=p.z+dz
      const y=floor.surface(x,z,p.y+.5)
      return Math.abs(y-p.y)<.36?y:undefined
   }
   step(r:Run,dt:number){
      if(this.hit>=0){this.hit+=dt;return}
      const {p,def}=this,h=r.hero
      const dx=h.p.x-p.x,dz=h.p.z-p.z,d=Math.hypot(dx,dz)
      this.clock=Math.max(0,this.clock-dt)
      this.rest=Math.max(0,this.rest-dt)
      if(this.mood==='trot'){
         const goal=this.way>0?def.to:def.from
         const gx=goal.x-p.x,gz=goal.z-p.z,left=Math.hypot(gx,gz)
         if(left<.16)this.way*=-1
         else{
            const s=Math.min(left,trot*def.pace*dt)
            p.x+=gx/left*s;p.z+=gz/left*s
            this.phase+=dt*(1+def.pace)
            p.y=r.floor.surface(p.x,p.z,p.y+.5)
            this.yaw+=clamp(wrap(Math.atan2(gx,gz)-this.yaw),-dt*8,dt*8)
         }
         const aim=Math.abs(wrap(Math.atan2(dx,dz)-this.yaw))
         if(d<6.4&&d>1.05&&Math.abs(h.p.y-p.y)<1.3&&aim<.95&&!this.rest&&!r.down&&!r.spill){
            this.mood='rev';this.clock=.5
            r.cue('zoomRev',p)
         }
      }else if(this.mood==='rev'){
         this.yaw+=clamp(wrap(Math.atan2(dx,dz)-this.yaw),-dt*5.4,dt*5.4)
         this.phase+=dt*7
         if(!this.clock){
            this.mood='go';this.clock=1.1
            this.ahead.set(Math.sin(this.yaw),0,Math.cos(this.yaw))
            r.cue('zoomGo',p)
         }
      }else if(this.mood==='go'){
         const s=trot*burst*dt,y=this.free(r.floor,this.ahead.x*(s+.34),this.ahead.z*(s+.34))
         this.phase+=dt*8.5
         if(y===undefined||!this.clock){this.mood='pant';this.clock=.8;r.cue('fizzle',p)}
         else{
            p.x+=this.ahead.x*s;p.z+=this.ahead.z*s
            p.y=r.floor.surface(p.x,p.z,p.y+.5)
         }
      }else if(!this.clock)this.calm()
   }
}
