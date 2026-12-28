import {damp,smooth,type V} from '../math'
import type {Sfx} from '../../../src/audio/audio'
import type {Orders,Player} from './player'

// The dancers' paper parasol comes out of a chest in the Cherry Sky, where the
// wind carries it. On every other island the air is still: it holds him up,
// and lets him down slowly, wherever he likes. Only where the song is still
// missing it does not even do that, so nobody floats past what an island has to
// tell. These are the numbers of still air, and they are the same in the
// Cherry Sky.
export const still={fall:-1.85,dive:-3.7,pace:6.35,rush:8.5,steer:2.3,open:15,shut:19}
// What the earth pulls with, up and down, and how fast the paper stops it.
export const pull=(v:V)=>v.y<0?27.2:21.88
export const brake=(v:V,goal:number)=>v.y<goal-4?6.4:4.2
// Nobody sails off the edge of an island. Far from every road the wind turns,
// and takes him back to the nearest of them.
export const reach=[11,17,22] as const
export type Way=readonly (readonly [number,number])[]
export function roadsOf(ways:readonly Way[]){
   const at:number[]=[]
   for(const w of ways)for(let i=1;i<w.length;i++){
      const [x,n]=w[i-1],dx=w[i][0]-x,dn=w[i][1]-n,steps=Math.max(1,Math.ceil(Math.hypot(dx,dn)))
      for(let k=0;k<=steps;k++)at.push(x+dx*k/steps,n+dn*k/steps)
   }
   const out={x:0,z:0,far:0}
   // Which way the nearest road is, and how far.
   return (p:V)=>{
      let best=Infinity
      for(let i=0;i<at.length;i+=2){
         const dx=at[i]-p.x,dz=-at[i+1]-p.z,d=dx*dx+dz*dz
         if(d<best){best=d;out.x=dx;out.z=dz}
      }
      out.far=Math.sqrt(best);out.x/=out.far||1;out.z/=out.far||1
      return out
   }
}
// A road that is a curve, as a line of points.
export const wayOf=(c:{length:number;at(s:number):V}):Way=>Array.from({length:Math.ceil(c.length)+1},(_,i)=>{const p=c.at(Math.min(c.length,i));return [p.x,-p.z] as const})
interface Glider{readonly hero:Player;cue(kind:Sfx,at:V):void}
export class Glide{
   up=false
   open=0
   age=0
   // Only the wind of the Cherry Sky blows him along.
   readonly blown=0
   private pressed=false
   constructor(readonly r:Glider,private readonly on:{has():boolean;sings():boolean;busy():boolean;home(p:V):{x:number;z:number;far:number};lift?(p:V):number;says(id:string,text:string):void}){}
   reset(){this.up=this.pressed=false;this.open=this.age=0;this.r.hero.sail=undefined}
   // Before his feet get to move: what the air does with him.
   step(dt:number,orders:Orders){
      const h=this.r.hero,{v}=h
      if(!this.on.has()||this.on.busy()){this.up=this.pressed=false;h.sail=undefined;this.open=damp(this.open,0,still.shut,dt);return}
      if(orders.jump)this.pressed=!h.grounded&&h.grace<=0
      const want=!h.grounded&&!h.stun&&!h.swim&&!h.wet&&!h.sled&&this.pressed&&orders.hold,rise=want?this.on.lift?.(h.p)??0:0
      if(want&&!this.up&&rise<=0&&!this.on.sings()){
         if(v.y<-4)this.on.says('stillAir','The air is too still for the parasol. Once the island sings again, it will carry us.')
         return
      }
      if(want&&!this.up&&v.y<.5){this.up=true;this.age=0;this.r.cue('swing',h.p)}
      if(!want)this.up=false
      this.open=damp(this.open,Number(this.up),this.up?still.open:still.shut,dt)
      if(!this.up){h.sail=undefined;return}
      this.age+=dt
      // The pull of the earth, given back. What is left is the air's.
      const goal=rise>0?rise:orders.dash?still.dive:still.fall
      v.y+=pull(v)*dt
      v.y=damp(v.y,goal,rise>0?3.2:brake(v,goal),dt)
      const {x,z,far}=this.on.home(h.p),turn=smooth(reach[0],reach[1],far)*7.6+smooth(reach[1]-1,reach[2],far)*5
      if(far>reach[0]+2)this.on.says('offing','The wind is turning us round. There is nothing out that way.')
      h.sail={speed:orders.dash?still.rush:still.pace,rate:still.steer,x:x*turn,z:z*turn}
      if(this.age>.1)this.on.says('float','We are flying! Let go of [jump], and we drop.')
   }
}
