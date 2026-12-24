import {clamp} from '../../src/math'
import {lane,slopeOf,towers} from '../stage/plan'
import type {Orders} from '../../src/gameplay/player'
import type {Run} from './run'

// Barrels, two small ones and a big one, over and over. They come out of the
// cooper's shed on the east tower, roll down the lane, cross the other tower
// and burst on its far rail. The small ones are to be hopped over. For a big
// one it takes two jumps, or a bay beside the lane.
export const beat=60/108,wide=1.32,pace=6.4
export const sizes=[.52,.52,.9] as const
const road=slopeOf.get('lane')!,top=towers.east,foot=towers.two
export const exit=top.x1-3.2,end=foot.x0+.75
export interface Barrel{x:number;y:number;r:number;turn:number;hit:number;on:boolean;age:number}
const rest=[4,4,9]
export class Barrels{
   readonly list:Barrel[]=Array.from({length:12},()=>({x:0,y:0,r:.5,turn:0,hit:-1,on:false,age:0}))
   private wait=.4
   private turn=0
   private next=0
   constructor(readonly r:Run){this.fill()}
   get running(){return !this.r.journal.flags.has('eastSwitch')}
   // As if they had been rolling all along.
   private fill(){for(const b of this.list)b.on=false;this.wait=0;this.turn=0;if(this.running)for(let t=0;t<9;t+=1/30)this.roll(1/30,true)}
   reset(){this.fill()}
   static height(x:number){return x>=lane.to.x?top.y:x<=lane.from.x?foot.y:road.height(x-lane.from.x)}
   private roll(dt:number,quiet=false){
      if(this.running&&(this.wait-=dt)<=0){
         const b=this.list[this.next++%this.list.length]
         b.on=true;b.hit=-1;b.x=exit;b.r=sizes[this.turn%3];b.age=0;b.y=top.y
         this.wait+=rest[this.turn++%3]*beat
         if(!quiet)this.r.cue('barrelSpawn',this.spot(b))
      }
      for(const b of this.list){
         if(!b.on)continue
         b.age+=dt
         if(b.hit>=0){b.hit+=dt;if(b.hit>1.1)b.on=false;continue}
         const d=pace*dt
         b.x-=d;b.turn+=d/b.r;b.y=Barrels.height(b.x)
         if(b.x<end){b.hit=0;if(!quiet)this.r.cue('crumble',this.spot(b))}
      }
   }
   private spot(b:Barrel){return this.r.hero.p.clone().set(b.x,b.y+b.r,-63)}
   step(dt:number,orders:Orders){
      this.roll(dt)
      const {r}=this,h=r.hero,p=h.p,side=Math.abs(-p.z-63)
      if(side>wide+.24||p.x<foot.x0||p.x>top.x1||r.down||r.spill||r.trail.scene)return
      for(const b of this.list){
         if(!b.on||b.hit>=0)continue
         const dx=p.x-b.x,cy=b.y+b.r,over=p.y-cy
         if(Math.abs(dx)>b.r+.3||p.y>cy+b.r+.1||p.y+1.4<b.y)continue
         // From above it is a roller: one comes off it with a good leap.
         if(h.v.y<=0&&!h.grounded&&over>b.r*.42){h.leap('stomp',orders.hold?9.31:7.68);h.immune=Math.max(h.immune,.2);r.cue('boing',p);continue}
         const near=clamp(p.y+.7,p.y,p.y+1.4)-cy
         if(Math.hypot(dx,Math.max(0,Math.abs(near)-.7))>b.r+.2)continue
         if(h.guard&&Math.sin(h.yaw)>.4&&dx<0){
            // The shield holds. It costs him a few steps, and the barrel its hoops.
            b.hit=0;r.cue('block',p);r.cue('crumble',p);h.push.set(-(b.r>.6?8.4:4.6),0,0)
            continue
         }
         if(!h.immune){b.hit=0;r.cue('crumble',p);r.hurt(this.spot(b),false,6.6)}
      }
   }
}
