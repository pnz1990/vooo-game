import {damp} from '../../src/math'
import {along,loop,spine} from '../stage/tower'
import type {Mover} from './floor'
import type {Run} from './run'

// The chain of trays in the middle of the shaft. It goes up on one side, over
// the top, and down on the other, and it never stops for anybody.
export class Trays{
   readonly list:Mover[]
   run=0
   speed=0
   private readonly out={x:0,y:0}
   constructor(readonly r:Run){
      const {half:h,n}=spine
      this.list=Array.from({length:spine.trays},()=>({look:'none',x0:0,x1:0,n0:n-h,n1:n+h,y0:0,y1:0,vx:0,vn:0,vy:0,thin:true}))
      r.floor.movers.push(...this.list);this.reset()
   }
   get on(){return this.r.journal.flags.has('spineOn')}
   reset(){this.speed=this.on?spine.speed:0;this.put(0)}
   at(i:number){return spine.phase+this.run+i*loop/spine.trays}
   private put(dt:number){
      const h=this.r.hero,n=-h.p.z,{half}=spine
      this.list.forEach((b,i)=>{
         const on=dt>0&&h.grounded&&h.p.x>b.x0&&h.p.x<b.x1&&n>b.n0&&n<b.n1&&Math.abs(h.p.y-b.y1)<.16,x=(b.x0+b.x1)/2,y=b.y1
         const p=along(this.at(i),this.out)
         b.x0=p.x-half;b.x1=p.x+half;b.y1=p.y;b.y0=p.y-.22
         b.vx=dt?(p.x-x)/dt:0;b.vy=dt?(p.y-y)/dt:0
         if(on)h.p.y=p.y
      })
   }
   step(dt:number){
      this.speed=damp(this.speed,this.on?spine.speed:0,.8,dt)
      if(this.speed<.001)return
      this.run=(this.run+this.speed*dt)%loop;this.put(dt)
   }
}
