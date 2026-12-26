import {V,clamp,wrap} from '../math'
import type {Player,Support} from './player'
import type {Obstacles} from './party'

export interface Ground extends Pick<Support,'surface'>{rock?:Obstacles}
interface Battle{
   hero:Player
   combo:number
   kills:number
   cue(kind:'stomp'|'block'|'combo',at:V):void
}
interface Body{p:V;hit:number}
export interface PatrolPath{from:V;to:V;pace:number}

/** Every rolling enemy and pebble uses the same obstruction test. */
export function bat(enemy:Body&{knock:V},from:V,floor:Ground){
   const {p,knock}=enemy
   enemy.hit=0
   knock.subVectors(p,from).setY(0)
   if(knock.lengthSq()<.001)knock.set(1,0,0)
   knock.normalize()
   const origin=p.clone()
   origin.y+=.61
   const edge=floor.rock?.hit(origin,knock,2.35)
   knock.multiplyScalar(edge?clamp(edge.distance-.328,.03,2.06):2.06)
}

/** Over the edge of a stone a foe goes in a few pictures, not in one. `side` is
    how far it has gone in this step: a slope it follows to the point. */
export const tread=(was:number,y:number,side:number,dt:number)=>was+clamp(y-was,-1.1*dt-1.35*side,1.1*dt+1.35*side)

/** A walker or stationary sentry. Supply height for special shelves. */
export class Patrol<D extends PatrolPath=PatrolPath>{
   readonly p:V
   readonly heart=.42
   yaw:number
   phase:number
   hit=-1
   readonly knock=new V()
   // How far the ground lies above the line from end to end, and how far it stands.
   private under=0
   private raised?:number
   constructor(readonly def:D,index=0,readonly stationary=false,private readonly height?:(x:number,n:number)=>number){
      this.phase=index*2.419+.091
      this.p=def.from.clone()
      this.yaw=Math.atan2(def.to.x-def.from.x,def.to.z-def.from.z)
   }
   get batted(){return this.knock.lengthSq()>0&&this.hit>=0}
   bonk(from:V,floor:Ground){bat(this,from,floor)}
   patrol(dt:number,floor:Ground,measure=true){
      if(this.hit>=0){this.hit+=dt;return}
      if(this.stationary)return
      const {from,to,pace}=this.def,{p}=this,{x,z}=p
      this.phase+=pace*dt
      p.lerpVectors(from,to,.5+.5*Math.sin(this.phase))
      if(measure)this.under=(this.height?this.height(p.x,-p.z):floor.surface(p.x,p.z,Math.max(from.y,to.y)+.32))-p.y
      this.raised=tread(this.raised??this.under,this.under,Math.hypot(p.x-x,p.z-z),dt)
      p.y+=this.raised
      const heading=Math.atan2(to.x-from.x,to.z-from.z)+(Math.cos(this.phase)<0?Math.PI:0)
      this.yaw+=clamp(wrap(heading-this.yaw),-dt*9,dt*9)
   }
}

export interface ContactShape{
   shield:{reach:number;height:number;front:number}
   stomp:{reach:number;above:number;below:number;inclusive?:boolean;requiresDefeat?:boolean;localSound?:boolean}
   body:{reach:number;bottom:number;top:number;guard:number}
}
export const fruit:ContactShape={
   shield:{reach:1.256,height:.746,front:.26},
   stomp:{reach:.773,above:.283,below:.654,localSound:false},
   body:{reach:.494,bottom:-.785,top:.491,guard:.11}
}
export const runner:ContactShape={...fruit,stomp:{...fruit.stomp,localSound:true},body:{...fruit.body,reach:.52}}
export const hopper:ContactShape={
   shield:{reach:1.3,height:.86,front:.22},
   stomp:{reach:.8,above:.26,below:.74},
   body:{reach:.57,bottom:-1,top:.56,guard:.1}
}
export const tin:ContactShape={
   shield:{reach:1.36,height:.9,front:.22},
   stomp:{reach:.86,above:.9,below:1.45,inclusive:true,requiresDefeat:true},
   body:{reach:.6,bottom:-1.2,top:1.1,guard:.1}
}
type Contact='bonk'|'stomp'|'guard'|'hurt'
export function encounter(h:Player,p:V,shape:ContactShape,lift=0):Contact|undefined{
   const dx=p.x-h.p.x,dz=p.z-h.p.z
   const reach=Math.max(shape.shield.reach,shape.stomp.reach,shape.body.reach)
   if(Math.abs(dx)>reach||Math.abs(dz)>reach)return
   const y=p.y+lift,d=Math.hypot(dx,dz),rise=h.p.y-y
   const {shield,stomp,body}=shape
   const front=dx*Math.sin(h.yaw)+dz*Math.cos(h.yaw)
   if(h.striking&&d<shield.reach&&Math.abs(rise)<shield.height&&front>=shield.front*d)return 'bonk'
   if(!h.grounded&&h.v.y<=0&&h.last.y>y+stomp.above&&rise<=stomp.below&&(d<stomp.reach||stomp.inclusive&&d===stomp.reach))return 'stomp'
   if(d<body.reach&&rise<body.top&&rise>body.bottom)return h.guard&&front>=body.guard*d?'guard':'hurt'
}
export function bounce(r:Battle,p:V,hold:boolean,defeated=true,sound=true){
   if(defeated){r.kills++;r.combo++}
   r.hero.leap('stomp',hold?9.31:7.68)
   r.hero.immune=Math.max(r.hero.immune,.26)
   if(sound)r.cue('stomp',p)
   if(r.combo>1)r.cue('combo',r.hero.p)
}

interface Roller<F extends Ground> extends Body{
   bonk(from:V,floor:F):void
   open?:boolean
   stagger?():void
   recoil?:number
}
export function meetRoller<F extends Ground>(r:Battle&{floor:F;hurt(p:V):void},e:Roller<F>,hold:boolean,shape=fruit){
   if(e.hit>=0)return
   const h=r.hero
   switch(encounter(h,e.p,shape)){
      case 'bonk':{
         const from=h.p.clone()
         from.y+=.511
         const ray=e.p.clone().sub(h.p).setY(0),dist=Math.hypot(ray.x,ray.z)
         ray.normalize()
         if(dist>.12&&r.floor.rock?.hit(from,ray,dist-.08))return
         e.bonk(h.p,r.floor)
         r.kills++
         r.cue('block',from.addScaledVector(ray,Math.min(dist,.697)))
         r.cue('stomp',e.p)
         break
      }
      case 'stomp':
         e.hit=0
         bounce(r,e.p,hold,true,shape.stomp.localSound!==false)
         break
      case 'guard':
         if(!h.immune&&h.bashAge>.266){
            h.push.copy(h.p).sub(e.p).setY(0).normalize().multiplyScalar(e.recoil??3.949)
            h.immune=.439
            e.stagger?.()
            r.cue('block',h.p)
         }
         break
      case 'hurt':
         if(!e.open)r.hurt(e.p)
   }
}

export interface Foe<R> extends Body{
   yaw:number
   lift:number
   readonly heart:number
   readonly away:boolean
   readonly peace:boolean
   readonly hard?:boolean
   step(r:R,dt:number):void
   calm():void
   bop(r:R):void
   pop(r:R):void
   toss(from:V):void
   touch(r:R):void
}
export function meetFoe<R extends Battle&{trail:{busy:boolean}}>(r:R,e:Foe<R>,hold:boolean,shape=hopper){
   if(e.hit>=0||e.away||e.peace)return
   const h=r.hero
   switch(encounter(h,e.p,shape,e.lift)){
      case 'bonk':
         e.toss(h.p)
         r.cue('block',e.p)
         break
      case 'stomp':
         e.bop(r)
         bounce(r,e.p,hold,!shape.stomp.requiresDefeat||e.hit>=0)
         break
      case 'guard':
         e.toss(h.p)
         r.cue('block',h.p)
         h.push.copy(h.p).sub(e.p).setY(0).normalize().multiplyScalar(3.2)
         break
      case 'hurt':
         if(!h.immune&&!r.trail.busy)e.touch(r)
   }
}
