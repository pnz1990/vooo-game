import {clamp,damp} from '../../src/math'
import {levels,slabs} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// Three pieces of the hall floor that hang from one another over pulleys. A
// pebble on the target between two of them, and those two change places.
// Whoever stands on one goes along.
const first=[0,2,1] as const
export const slabThick=.5
export class Scales{
   readonly slabs:Mover[]
   // At which of the three heights each of them is, or is going to.
   at:number[]=[...first]
   private pace=[0,0,0]
   // How long ago each of the two targets was hit.
   readonly hit=[9,9]
   moves=0
   constructor(readonly r:Run){
      this.slabs=slabs.map(s=>({look:'none',...s,y0:0,y1:0,vy:0}))
      r.floor.movers.push(...this.slabs)
      const saved=[...r.journal.flags].find(f=>f.startsWith('floors:'))?.slice(7)
      if(saved&&[...saved].sort().join('')==='012')this.at=[...saved].map(Number)
      this.reset()
   }
   reset(){this.slabs.forEach((b,i)=>{b.y1=levels[this.at[i]];b.y0=b.y1-slabThick;b.vy=this.pace[i]=0})}
   get still(){return this.slabs.every((b,i)=>Math.abs(b.y1-levels[this.at[i]])<.01)}
   // Is he on one of them, or under it?
   on(i:number){const h=this.r.hero,b=this.slabs[i];return h.p.x>b.x0&&h.p.x<b.x1&&-h.p.z>b.n0&&-h.p.z<b.n1&&Math.abs(h.p.y-b.y1)<.3}
   private below(i:number){const h=this.r.hero,b=this.slabs[i];return h.p.x>b.x0-.3&&h.p.x<b.x1+.3&&-h.p.z>b.n0-.3&&-h.p.z<b.n1+.3&&h.p.y<b.y0-.4}
   swap(k:number){
      const {r}=this
      if(!r.journal.flags.has('feed')||!this.still){r.cue('pebbleTink',r.hero.p);return}
      const a=this.at[k];this.at[k]=this.at[k+1];this.at[k+1]=a
      this.hit[k]=0;this.moves++
      for(const f of [...r.journal.flags])if(f.startsWith('floors:'))r.journal.flags.delete(f)
      r.journal.flags.add('floors:'+this.at.join(''));r.dirty=true
      r.cue('zoomRev',r.book.get(k?'floorsB':'floorsA').at);r.cue('gate',r.book.get(k?'floorsB':'floorsA').at)
   }
   step(dt:number){
      const {r}=this,h=r.hero
      for(const k of [0,1])this.hit[k]+=dt
      if(this.still)return
      // Nothing comes down on anybody. They all wait until he is out of there.
      const stuck=this.slabs.some((b,i)=>levels[this.at[i]]<b.y1-.02&&this.below(i)&&b.y0<h.p.y+2.3)
      if(stuck)r.trail.once('under','Come out from under there! The floor will not come down on us.',3.4)
      this.slabs.forEach((b,i)=>{
         const to=levels[this.at[i]],d=to-b.y1,on=h.grounded&&this.on(i)
         this.pace[i]=stuck?0:damp(this.pace[i],clamp(d*2.6+Math.sign(d)*.3,-4.2,4.2),4.4,dt)
         const y=Math.abs(d)<.006?to:b.y1+this.pace[i]*dt
         if(y===to&&b.y1!==to){this.pace[i]=0;if(i===this.at.indexOf(0))r.cue('thud',h.p.clone().set((b.x0+b.x1)/2,to,-(b.n0+b.n1)/2))}
         b.y1=y;b.y0=y-slabThick;b.vy=this.pace[i]
         if(on)h.p.y=y
      })
   }
}
