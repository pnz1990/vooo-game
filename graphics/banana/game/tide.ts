import {V,clamp,damp} from '../../src/math'
import {at,cave,chamber,deepIn,raftHalf,raftHigh,rafts,sluice,tide} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// The lake of syrup. While the sluice hangs open it runs out, and the bed of
// the lake lies bare except for what is always down there. Shut, it fills up
// again, and whatever is made of barrels and not tied down comes up with it.
export const float=.47,turns=1.7
export class Tide{
   level=tide.high
   // Whether the gate hangs on its rope, how far up it is, and how fast it
   // is on the way down.
   up=false
   gate=0
   private fall=0
   // How long ago the winch was turned, and the rope was cut.
   wound=9;cut=9
   readonly rafts:(Mover&{id:string;bob:number})[]
   constructor(readonly r:Run){
      this.rafts=rafts.map((o,i)=>({id:o.id,look:'none',x0:o.x-raftHalf,x1:o.x+raftHalf,n0:o.n-raftHalf,n1:o.n+raftHalf,y0:0,y1:0,vy:0,bob:i*2.1}))
      r.floor.movers.push(...this.rafts)
      this.reset()
   }
   reset(){this.up=false;this.gate=this.fall=0;this.level=tide.high;this.wound=this.cut=9;this.put(0)}
   free(id:string){return this.r.journal.flags.has(id)}
   get low(){return this.level<tide.low+.12}
   get high(){return this.level>tide.high-.12}
   get still(){return this.up?this.low:this.high}
   wind(){
      if(this.up)return
      this.up=true;this.wound=0;this.r.cue('zoomRev',at(25,-5,2))
   }
   chop(){
      if(!this.up)return
      this.up=false;this.cut=0;this.fall=0;this.r.cue('briar',at(sluice.rope.x,sluice.rope.n,2))
   }
   on(b:Mover){const h=this.r.hero,n=-h.p.z;return h.grounded&&h.p.x>b.x0&&h.p.x<b.x1&&n>b.n0&&n<b.n1&&Math.abs(h.p.y-b.y1)<.2}
   private put(dt:number){
      for(const b of this.rafts){
         const down=tide.low+float,on=this.on(b),lies=!this.free(b.id)
         b.bob+=dt
         const swim=lies?down:Math.max(down,this.level+float+.045*Math.sin(b.bob*1.5)*clamp((this.level-tide.low)*.6)-(on?.05:0)),was=b.y1
         b.y1=dt?damp(b.y1,swim,lies?60:7,dt):swim;b.y0=b.y1-raftHigh;b.vy=dt?(b.y1-was)/dt:0
         if(on)this.r.hero.p.y=b.y1
      }
   }
   step(dt:number){
      this.wound+=dt;this.cut+=dt
      if(this.up)this.gate=Math.min(1,this.gate+dt/turns)
      else if(this.gate>0){
         this.fall+=26*dt;this.gate=Math.max(0,this.gate-this.fall*dt/7)
         if(!this.gate){this.r.cue('thud',at(cave.x0+.4,6,.6));this.r.cue('splash',at(cave.x0+1,6,-1))}
      }
      const to=this.gate>.4?tide.low:tide.high,d=to-this.level
      this.level=Math.abs(d)<.004?to:this.level+clamp(d*1.5+Math.sign(d)*.12,-1.75,1.75)*dt
      this.put(dt)
   }
   // How high the syrup stands where he is, if there is any.
   under(x:number,n:number,y:number){
      if(!deepIn(x,n,y))return -Infinity
      if(n>cave.n0)return this.level
      return x>chamber.brink-.5&&x<chamber.x1?-.35:-1
   }
}
export const tetherAt=(id:string,out=new V())=>{const o=rafts.find(r=>r.id===id)!;return id==='raftA'?out.set(o.x+raftHalf+.5,tide.causeway+.5,-(o.n-.3)):id==='raftB'?out.set(o.x+raftHalf+.5,tide.causeway+.5,-(o.n-1.4)):out.set(o.x+raftHalf+.35,tide.causeway+.5,-(o.n+1))}
