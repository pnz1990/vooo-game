import { V,clamp,damp,smooth,wrap } from '../math'
import type {Deed} from './deeds'
import {swimming,type Swims,type Waters} from './water'
import {crash,sledding} from './sled'
// Structural collision contract. The player can walk on a heightfield,
// a moving deck or a full collision mesh without importing a chapter.
export interface Support{
   surface(x:number,z:number,limit?:number):number
   move(p:V,dx:number,dz:number):void
   ceiling?(x:number,z:number,y:number):number
   resolve?(p:V,last:V):number
   /** How well the ground there carries a sled, 0 to 1. */
   glide?(x:number,z:number):number
}

export interface Orders {
  east:number
  north:number
  dash:boolean
  soft:boolean
  jump:boolean
  hold:boolean
  interact:boolean
  guard:boolean
  bonk?:boolean;shoot?:boolean;look?:number
}
export const neutral=():Orders=>({east:0,north:0,dash:false,soft:false,jump:false,hold:false,interact:false,guard:false})
export type Leap='jump'|'doubleJump'|'boing'|'stomp'|'spring'|'hurt'|'land'
const drift=new V()
// What he leans into: which way it lies from him, how far from his middle its
// near side is, where the hands go, and how heavy it is, 0 to 1.
export interface Shove{x:number;z:number;gap:number;high:number;heft:number;old?:number}
export class Player {
   p=new V()
   v=new V()
   push=new V()
   // Told anew every step by whatever he pushes, before or after his own step.
   shove?:Shove
   // What his hands are at. He turns to it, goes up to it if he stands off, and
   // whoever pushes the stick meanwhile simply walks on.
   deed?:Deed
   last=new V()
   safe=new V()
   // How high he last stood. Whoever says what is next asks this, and it does
   // not change with every jump.
   stood=0
   yaw=-Math.PI+.013
   spin=0
   pace=0
   stride=0
   grounded=true
   guard=false
   bashAge=1
   brace=0
   private shieldHeld=false
   get lunge(){return smooth(.035,.137,this.bashAge)*smooth(.343,.164,this.bashAge)}
   get striking(){return this.guard&&this.bashAge>=.078&&this.bashAge<.227}
   hops=0
   // How many times he can jump before he has to come down again.
   leaps=2
   grace=0
   buffer=0
   air=0
   launch:Leap='land'
   liftAge=2
   touchdown=1
   shock=0
   stun=0
   immune=0
   footsteps=0
   calm=0
   // How little hold there is under his feet: 0 is firm ground, 1 is ice.
   slick=0
   // Something overhead that catches the air: how fast one drifts under it,
   // how soon, and where the air itself is going.
   sail?:{speed:number;rate:number;x:number;z:number}
   // Water he can swim in, and how he does: 0 not at all, 1 with his head out, 2 below. `wet` is how much of him is in
   // it, `stroke` counts what his arms and legs do.
   sea?:Waters
   swim:Swims=0
   wet=0
   stroke=0
   // The Anchor Hammer in his hand holds him on the ground, wherever that is.
   heavy=false
   // Does he own the sled, and how fast is it going? 0 while he is not on it.
   sledge=false
   sled=0
   constructor(readonly floor:Support,readonly event:(name:Leap|'swing'|'dive'|'sled')=>void){}
   set(at:V,yaw=-Math.PI){
      this.p.copy(at)
      this.safe.copy(at)
      this.last.copy(at);this.stood=at.y
      this.v.set(0,0,0);this.push.set(0,0,0)
      this.pace=this.stride=this.spin=this.hops=this.grace=this.buffer=this.air=0
      this.calm=this.stun=this.immune=this.shock=this.footsteps=0
      this.touchdown=this.liftAge=1
      this.shieldHeld=false;this.bashAge=1;this.brace=0
      this.grounded=true;this.guard=false;this.launch='land'
      this.sail=this.shove=this.deed=undefined;this.slick=0
      this.swim=0;this.wet=this.sled=0
      this.yaw=yaw
   }
   leap(kind:Leap,velocity:number){
      this.grounded=false
      this.launch=kind
      this.hops=kind==='doubleJump'?2:1
      this.buffer=this.grace=this.liftAge=this.air=0
      this.v.y=velocity
      this.event(kind)
   }
   private attend(o:Deed,dt:number,input:Orders):Orders{
     o.age+=dt
     const x=o.at.x-this.p.x,z=o.at.z-this.p.z,far=Math.hypot(x,z)
     if(o.age>o.span||!this.grounded||this.stun||input.jump||this.guard||o.age>.12&&Math.hypot(input.east,input.north)>.3){this.deed=undefined;return input}
     if(Math.hypot(input.east,input.north)>.05||far<.05)return input
     this.yaw+=wrap(Math.atan2(x,z)-this.yaw)*(1-Math.exp(-17*dt))
     // Only over ground he could walk on, and never far.
     const e=x/far,s=z/far,{p,floor}=this
     if(far<o.near+.05||far>2.4||o.age>.42||Math.abs(floor.surface(p.x+e*.4,p.z+s*.4,p.y+.3)-p.y)>.16)return input
     return {...input,east:e*.6,north:-s*.6,soft:false,dash:false}
   }
   step(dt:number,input:Orders,shield:boolean){
     const {v,p,last,floor}=this
     last.copy(p)
     if(this.sea&&swimming(this,dt,input,drift))return
     if(this.sledge&&sledding(this,dt,input)){input={...input,east:0,north:0,guard:false,bonk:false}}
     if(this.grounded)this.stood=p.y
     if(this.shove&&(this.shove.old=(this.shove.old??0)+1)>1)this.shove=undefined
     this.stun=Math.max(0,this.stun-dt)
     this.immune=Math.max(0,this.immune-dt)
     this.buffer=input.jump?.173:Math.max(0,this.buffer-dt)
     this.grace=this.grounded?.127:Math.max(0,this.grace-dt)
     const ready=shield&&this.grounded&&!this.stun
     const tap=input.bonk||input.guard&&!this.shieldHeld
     this.shieldHeld=!!input.guard
     this.bashAge=Math.min(1,this.bashAge+dt)
     if(ready&&tap&&this.bashAge>=.492&&!input.jump){
        this.bashAge=0
        this.event('swing')
     }
     this.guard=ready&&(input.guard||this.bashAge<.266)
     this.brace=damp(this.brace,this.guard?1:0,this.guard?26:13.8,dt)
     this.liftAge+=dt;this.touchdown+=dt
     if(this.deed)input=this.attend(this.deed,dt,input)
     const strength=this.stun?0:Math.min(1,Math.hypot(input.east,input.north))
     const {sail}=this,speed=(this.guard?1.836:sail?sail.speed:input.dash?6.56:input.soft?1.83:4.07)*(1-.36*this.wet)
     const desired=strength?speed/Math.max(1,Math.hypot(input.east,input.north)):0
     const rate=sail?sail.rate:this.grounded?(strength?16.3:22.66)*(1-.93*this.slick):(strength?9.4:5.8)
     if(!this.sled){
     v.x=damp(v.x,input.east*desired+(sail?.x??0),rate,dt)
     v.z=damp(v.z,-input.north*desired+(sail?.z??0),rate,dt)
     }
     const previous=this.yaw
     if(strength>.014){
        const heading=Math.atan2(input.east,-input.north)
        const dif=wrap(heading-this.yaw)
        this.yaw+=clamp(dif*(1-Math.exp(-19.4*dt)),-15*dt,15*dt)
     }
     this.spin=damp(this.spin,(this.yaw-previous)/dt,17.8,dt)
     // A tap just before touching down should start the next jump and
     // keep the second jump. This matters after a string of stomps.
     if(this.buffer>0&&!this.grounded&&v.y<-.25&&p.y-floor.surface(p.x,p.z,p.y+.04)<.142){
        this.grounded=true;this.grace=.125
     }
     if(this.buffer>0&&!this.stun){
        if(this.grace)this.leap('jump',7.58)
        else if(this.hops<this.leaps&&this.liftAge>.117){const hop=Math.max(2,this.hops+1);this.leap('doubleJump',7.18);this.hops=hop}
     }
     const dx=(v.x+this.push.x)*dt,dz=(v.z+this.push.z)*dt
     this.push.multiplyScalar(Math.exp(-6.71*dt))
     floor.move(p,dx,dz)
     const ground=floor.surface(p.x,p.z,p.y+.125)
     if(!this.grounded||ground<p.y-.129){
        if(this.grounded){this.hops=1;this.liftAge=1;this.air=0}
        this.grounded=false;this.air+=dt
        // On the ground of the sea a jump is long and slow.
        const gravity=(v.y<0?27.2:21.88)*(1-.66*this.wet)
        v.y=Math.max(-24+18.5*this.wet,v.y-gravity*dt)
        const cap=this.floor.ceiling?.(p.x,p.z,p.y)??Infinity
        p.y+=v.y*dt
        if(p.y>cap-1.369&&v.y>0){p.y=cap-1.369;v.y=0}
        if(p.y<=ground&&v.y<=0){
           this.shock=clamp(-v.y/10.1)
           this.grounded=true;this.hops=0;this.touchdown=0
           if(this.air>.092)this.event('land')
           this.air=0
        }
     }
     if(this.grounded){
        p.y=ground;v.y=0
     }
     const surface=this.floor.resolve?.(p,last)??0
     // Two opposing steep faces can support the capsule between them.
     // When the full downward step is blocked, give the player footing
     // to jump free instead of accumulating an impossible fall speed.
     const braced=!!this.floor.resolve&&v.y< -2.1&&p.y>=last.y-.0001
     if((surface>0||braced)&&v.y<=0&&!this.grounded){
        this.shock=clamp(-v.y/10.1)
        this.grounded=true;this.hops=0;this.touchdown=0
        if(this.air>.092)this.event('land')
        this.air=0
        v.y=0
     }else if(surface<0&&v.y>0)v.y=0
     if(crash(this,dt)){this.stun=.2;this.event('hurt')}
     this.stride=Math.hypot(p.x-last.x,p.z-last.z)
     this.pace=damp(this.pace,this.sled?0:Math.min(speed*1.12,this.stride/dt),24,dt)
     if(this.grounded&&!this.sled)this.footsteps+=this.stride
     this.calm=this.pace<.11&&this.grounded?this.calm+dt:0
   }
}
