import {V,TAU,clamp} from '../../src/math'
import {alley,at,cave,gantryY,plateHalf,plateRod,plates,tide} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// What hangs under the ceiling and swings. Two plates, which are ways across
// as soon as somebody has cut them down, and the vats in the alley, which
// swing all day long and mind nobody.
export const beat=4.3,hung=gantryY+3.5
export interface Vat{x:number;n:number;y:number;v:number;phase:number}
export const vatRod=3,vatSpan=2.6,vatR=.92
export class Swings{
   readonly plates:(Mover&{id:string;age:number;lean:number;n:number;x:number})[]
   readonly vats:Vat[]=alley.vats.map((x,i)=>({x,n:0,y:0,v:0,phase:i*2.15}))
   // Holes in the bed of the lake where hot syrup spits.
   readonly spouts=[57,50.4,43.8].map((x,i)=>({x,n:22.9,phase:i*.95,on:0}))
   t=0
   private grace=0
   constructor(readonly r:Run){
      this.plates=plates.map(o=>({id:o.id,look:'none',x0:0,x1:0,n0:0,n1:0,y0:0,y1:0,vx:0,vn:0,age:0,lean:0,x:o.x,n:o.n}))
      r.floor.movers.push(...this.plates)
      this.reset()
   }
   reset(){this.plates.forEach(b=>b.age=this.loose(b.id)?20:0);this.put(0);this.swing()}
   loose(id:string){return this.r.journal.flags.has(id)}
   let_go(id:string){
      const b=this.plates.find(o=>o.id===id)!
      this.r.journal.flags.add(id);this.r.dirty=true;b.age=0
      this.r.cue('briar',this.r.hero.p);this.r.cue('grind',at(b.x,b.n,gantryY))
   }
   on(b:Mover){const h=this.r.hero,n=-h.p.z;return h.grounded&&h.p.x>b.x0&&h.p.x<b.x1&&n>b.n0&&n<b.n1&&Math.abs(h.p.y-b.y1)<.16}
   private put(dt:number){
      this.plates.forEach((b,i)=>{
         const o=plates[i],on=dt>0&&this.on(b)
         let y=hung,off=0,v=0
         if(this.loose(b.id)){
            b.age+=dt
            const f=clamp(b.age/.55),w=TAU/beat,grow=clamp((b.age-.35)/2.4),a=(b.age-.35)*w
            off=Math.sin(a)*grow;v=Math.cos(a)*w*grow
            const l=Math.abs(off)*Math.hypot(o.dx,o.dn)
            y=hung+(gantryY-hung)*f*f+plateRod-Math.sqrt(plateRod*plateRod-l*l)+.10*Math.sin(b.age*13)*Math.exp(-Math.max(0,b.age-.55)*4)*Number(f>=1)
         }
         b.lean=off
         b.x=o.x+o.dx*off;b.n=o.n+o.dn*off;b.vx=o.dx*v;b.vn=o.dn*v
         b.x0=b.x-plateHalf;b.x1=b.x+plateHalf;b.n0=b.n-plateHalf;b.n1=b.n+plateHalf;b.y1=y;b.y0=y-.22
         if(on)this.r.hero.p.y=y
      })
   }
   private swing(){
      const w=TAU/3.7
      for(const o of this.vats){
         const a=this.t*w+o.phase,off=vatSpan*Math.sin(a)
         o.n=(alley.n0+alley.n1)/2+off;o.v=vatSpan*w*Math.cos(a);o.y=cave.top-.5-Math.sqrt(vatRod*vatRod-off*off)
      }
   }
   step(dt:number,low:boolean){
      const {r}=this,h=r.hero
      this.t+=dt;this.grace=Math.max(0,this.grace-dt)
      this.put(dt);this.swing()
      if(r.trail.busy||r.spill||r.down)return
      if(h.p.y>gantryY-1&&h.p.x>alley.x0&&h.p.x<alley.x1)for(const o of this.vats){
         const dx=h.p.x-o.x,dn=-h.p.z-o.n,d=Math.hypot(dx,dn),R=vatR+.24
         if(d>R||h.p.y>o.y+.8||h.p.y+1.45<o.y-.75||this.grace)continue
         // It weighs a ton, and it does not stop.
         this.grace=.7;r.cue('thud',h.p)
         r.hurt(this.at.set(h.p.x-dx*.3,h.p.y,h.p.z+Math.sign(o.v||1)),false,8.6)
      }
      for(const o of this.spouts){
         const f=((this.t+o.phase)%2.9)/2.9
         o.on=low?f<.24?f/.24*.12:f<.62?1:Math.max(0,1-(f-.62)*6):0
         if(o.on>.9&&!h.immune&&Math.hypot(h.p.x-o.x,-h.p.z-o.n)<.95&&h.p.y<tide.causeway+3)r.hurt(this.at.set(o.x,h.p.y,-o.n),false,4.6)
      }
   }
   private at=new V()
}
