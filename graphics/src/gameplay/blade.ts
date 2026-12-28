import {V,clamp,wrap} from '../math'
import type {Orders} from './player'
import type {Archer,Mark} from './sling'
import {roses} from './roses'
import {held} from './hands'

// The Thorn Sword grew in the cellar of the Banana Factory. It is swung with
// the same button that lets a pebble fly: whatever is close is cut, and for
// everything else there is the slingshot. So nobody ever has to choose.
export interface Cut{
   id:string;at:V
   // How close he has to be, and how far above or below him it may be.
   far?:number;tall?:number
   // Briars are as wide as a gate. Then `at` is the point of them next to him.
   cut(from:V):void
}
export interface Edge<M extends Mark>{
   armed():boolean
   busy():boolean
   marks():M[]
   slash(mark:M,at:V):void
   cuts?():Cut[]
   /** What only the Anchor Hammer breaks. Where nobody says so, it breaks what the sword cuts. */
   cracks?():Cut[]
}
export const length=2.05,wide=2.75,rhythm=.27,bite=.085,growth=.14
/** The Anchor Hammer is slow, and what it hits stays hit. */
export const heavy={rhythm:.62,bite:.24} as const
// With all three roses, a stroke at full hearts lets petals fly.
export interface Wave{p:V;dir:V;yaw:number;age:number;span:number;struck:Set<string>}
export const gale=12.5,flightTime=.72
interface Swordsman extends Archer{readonly journal:{hearts:number;readonly maxHearts:number}&NonNullable<Archer['journal']>}
const line=new V(),eye=new V()
export class Blade<M extends Mark=Mark>{
   // How long ago the last stroke began, to which side it went, and whether
   // it goes all the way round.
   age=9;side=1;round=false
   // What it would cut now.
   near?:{at:V;id:string}
   nearAge=0
   // Where something has just been cut, for the sparks.
   readonly struck={at:new V(),age:9}
   readonly waves:Wave[]=[]
   private done=true
   private queued=false
   constructor(readonly r:Swordsman,private readonly on:Edge<M>){}
   get armed(){return this.on.armed()}
   get hammer(){const j=this.r.journal as unknown as Parameters<typeof held>[0]&{carries?:unknown};return !!j?.carries&&held(j,'near')?.id==='anchor'}
   private things(){return (this.hammer?this.on.cracks??this.on.cuts:this.on.cuts)?.()??[]}
   private get pace(){return this.hammer?heavy:{rhythm,bite}}
   get swinging(){return this.age<.36}
   get roses(){let n=0;for(const id of roses)if(this.r.gifts.has(id))n++;return n}
   get reach(){return length+growth*this.roses}
   reset(){this.waves.length=0;this.age=9;this.done=true;this.queued=false;this.near=undefined}
   private cutAt(c:Cut){
      const h=this.r.hero.p,d=Math.hypot(c.at.x-h.x,c.at.z-h.z),dy=c.at.y-h.y
      return d<(c.far??2.1)&&dy>-(c.tall??1.2)&&dy<(c.tall??2.5)?d:Infinity
   }
   private foe(m:M,reach:number,all:boolean){
      if(!m.foe||m.foe.hit>=0)return Infinity
      const h=this.r.hero,x=m.foe.p.x-h.p.x,z=m.foe.p.z-h.p.z,d=Math.hypot(x,z)
      if(d>reach||Math.abs(m.foe.p.y-h.p.y)>1.5)return Infinity
      return all||d<1||x*Math.sin(h.yaw)+z*Math.cos(h.yaw)>-.2*d?d:Infinity
   }
   private seek(){
      let best:{at:V;id:string}|undefined,near=Infinity
      for(const c of this.things()){const d=this.cutAt(c);if(d<near){near=d;best=c}}
      for(const m of this.on.marks()){const d=this.foe(m,this.reach,true)+.2;if(d<near){near=d;best=m}}
      if(best?.id!==this.near?.id)this.nearAge=0
      this.near=best
   }
   private stroke(){
      const {r}=this,h=r.hero
      // The second one in a row goes all the way round, for whoever has found
      // out how.
      this.round=!this.hammer&&r.gifts.has('whirl')&&this.age<.62&&!this.round
      this.side=-this.side;this.age=0;this.done=false
      r.cue(this.round?'swing':'slash',h.p)
      const n=this.near
      if(!n)return
      const x=n.at.x-h.p.x,z=n.at.z-h.p.z,d=Math.hypot(x,z)
      if(d>.05)h.yaw+=wrap(Math.atan2(x,z)-h.yaw)*.8
      // Half a step into it.
      if(d>1.1&&h.grounded)h.push.set(x/d,0,z/d).multiplyScalar(clamp((d-1)*2.6,0,2.4))
   }
   private strike(){
      const {r}=this,reach=this.reach+(this.round?wide-length:0)
      let hit=false
      for(const m of this.on.marks())if(this.foe(m,reach,this.round)<Infinity){this.struck.at.copy(m.at);hit=true;this.on.slash(m,m.at)}
      const cuts=this.things().map(c=>[this.cutAt(c),c] as const).filter(([d])=>d<Infinity).sort((a,b)=>a[0]-b[0])
      if(cuts.length){const c=cuts[0][1];this.struck.at.copy(c.at);hit=true;c.cut(line.copy(r.hero.p))}
      if(hit)this.struck.age=0
      if(this.hammer){r.cue('hammer',r.hero.p);return}
      const h=r.hero
      if(this.roses<3||r.journal.hearts<r.journal.maxHearts)return
      const dir=new V(Math.sin(h.yaw),0,Math.cos(h.yaw)),far=gale*flightTime
      eye.copy(h.p).y+=.9
      const wall=r.floor.rock?.hit(eye,dir,far)
      this.waves.push({p:h.p.clone().addScaledVector(dir,.9),dir,yaw:h.yaw,age:0,span:Math.max(.08,((wall?wall.distance:far)-.9)/gale),struck:new Set()})
      if(this.waves.length>3)this.waves.shift()
      r.cue('tripleJump',h.p)
   }
   // It goes straight on, through everybody in its way.
   private blow(dt:number){
      for(let i=this.waves.length;i--;){
         const w=this.waves[i]
         w.age+=dt;w.p.addScaledVector(w.dir,gale*dt)
         if(w.age>w.span){this.waves.splice(i,1);continue}
         for(const m of this.on.marks()){
            if(!m.foe||m.foe.hit>=0||w.struck.has(m.id))continue
            const {p}=m.foe
            if(Math.hypot(p.x-w.p.x,p.z-w.p.z)>1.15||Math.abs(p.y-w.p.y)>1.4)continue
            w.struck.add(m.id);this.struck.at.copy(m.at);this.struck.age=0;this.on.slash(m,m.at)
         }
      }
   }
   // Before the slingshot: what this one takes, that one does not see.
   step(dt:number,orders:Orders){
      this.age+=dt;this.nearAge+=dt;this.struck.age+=dt
      const h=this.r.hero,free=this.armed&&!this.on.busy()&&!h.guard&&!h.stun
      if(free)this.seek();else this.near=undefined
      if(free&&orders.shoot&&(this.near||this.age<.5||this.hammer&&this.r.hero.wet>.5)){this.queued=true;orders.shoot=false}
      if(this.queued&&this.age>=this.pace.rhythm){this.queued=false;if(free)this.stroke()}
      if(!this.done&&this.age>=this.pace.bite){this.done=true;this.strike()}
      if(this.waves.length)this.blow(dt)
   }
}
