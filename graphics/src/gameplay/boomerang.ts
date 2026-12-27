import {V,clamp} from '../math'
import type {Archer,Mark} from './sling'

// A piece of the moon that comes back. It flies in a bow to where he aims, hits everything on its way out and on its way
// home, and whatever gem or heart it goes by comes along. There is only one of it: he waits until he has it again.
export const throws=15,speed=20,wide=.95
interface Fetched{id:string;kind:string;at:V}
export interface Thrower<M extends Mark> extends Archer{
   readonly book?:{items:Fetched[]}
   readonly gifts:Archer['gifts']&{fetch?(item:Fetched):boolean}
   readonly sling?:unknown
   readonly none?:M
}
const line=new V(),side=new V(),was=new V(),chest=new V()
export class Boomerang<M extends Mark=Mark>{
   readonly p=new V()
   /** Under way, and since when; on the way home; how long ago he caught it. */
   out=false
   home=false
   age=0
   caught=9
   turn=0
   /** Which way he threw it, as he looks. */
   look=0
   private readonly from=new V()
   private readonly to=new V()
   private span=1
   private bow=0
   private pace=0
   private mark?:M
   private readonly struck=new Set<string>()
   constructor(private readonly r:Thrower<M>,private readonly marks:()=>M[],private readonly strike:(m:M,at:V)=>void){}
   reset(){this.out=this.home=false;this.caught=9;this.struck.clear();this.mark=undefined}
   throw(look:number,m?:M){
      if(this.out)return
      const {r}=this,h=r.hero;this.out=true;this.home=false;this.age=0;this.struck.clear();this.mark=m
      this.look=look;this.from.copy(h.p).y+=1.15;this.from.x+=Math.sin(h.yaw)*.4;this.from.z+=Math.cos(h.yaw)*.4;this.p.copy(this.from)
      if(m){line.subVectors(m.at,this.from);const d=line.length();this.to.copy(m.at).addScaledVector(line,1.1/Math.max(1,d))}
      else{
         this.to.set(this.from.x+Math.sin(look)*throws*.85,this.from.y,this.from.z-Math.cos(look)*throws*.85)
         line.subVectors(this.to,this.from);const d=line.length(),wall=r.floor.rock?.hit(this.from,line.multiplyScalar(1/d),d)
         if(wall){this.to.copy(this.from).addScaledVector(line,Math.max(.2,wall.distance-.35))}
      }
      const d=this.from.distanceTo(this.to);this.span=Math.max(.16,d/speed);this.bow=m?Math.min(2.5,d*.20):Math.min(1.5,d*.12)
      r.cue('swing',this.from)
   }
   /** Everything between where it was and where it is. */
   private sweep(){
      const {p,r}=this;line.subVectors(p,was);const l=line.lengthSq()
      const off=(at:V)=>{const f=l>1e-6?clamp(side.subVectors(at,was).dot(line)/l):0;return Math.hypot(was.x+line.x*f-at.x,was.y+line.y*f-at.y,was.z+line.z*f-at.z)}
      for(const m of this.marks()){
         if(this.struck.has(m.id)||m.foe&&m.foe.hit>=0||off(m.at)>(m.foe?wide+.15:wide))continue
         this.struck.add(m.id);this.strike(m,p)
      }
      for(const o of r.book?.items??[]){
         if(o.kind==='star'||Math.abs(o.at.x-p.x)>3||Math.abs(o.at.z-p.z)>3||this.struck.has('item:'+o.id)||off(o.at)>1.6)continue
         this.struck.add('item:'+o.id);r.gifts.fetch?.(o)
      }
   }
   step(dt:number){
      this.caught+=dt;if(!this.out)return
      const {p,r,from:a,to:b}=this;this.age+=dt;this.turn+=dt*21;was.copy(p)
      chest.copy(r.hero.p).y+=1.0
      if(!this.home){
         const f=clamp(this.age/this.span),m=this.mark
         if(m&&(m.foe&&m.foe.hit<0||m.live))b.copy(m.at)
         line.subVectors(b,a);side.set(-line.z,0,line.x).normalize()
         p.lerpVectors(a,b,f).addScaledVector(side,this.bow*Math.sin(Math.PI*f)).y+=.05*line.length()*f*(1-f)
         this.sweep()
         if(f>=1){this.home=true;this.pace=speed*.45;this.bow=1.4;if(!m&&r.floor.rock)r.cue('pebbleTink',p);this.struck.clear();if(m)this.struck.add(m.id)}
         return
      }
      // Home it finds wherever he has gone, and through anything.
      line.subVectors(chest,p);const d=line.length(),go=(this.pace=Math.min(speed*1.5,this.pace+speed*2.6*dt))*dt
      if(d<=go+.25){this.out=false;this.home=false;this.caught=0;r.cue('uiMove',r.hero.p);return}
      side.set(-line.z,0,line.x).normalize();this.bow=Math.max(0,this.bow-dt*1.6)
      p.addScaledVector(line,go/d).addScaledVector(side,-this.bow*Math.min(1,d*.2)*7*dt)
      this.sweep()
   }
}
