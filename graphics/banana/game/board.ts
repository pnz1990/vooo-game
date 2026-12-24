import {damp} from '../../src/math'
import type {Orders} from '../../src/gameplay/player'
import {driven,driver,home,pitch,radius,sizes,slotOf,slots,teeth,ways,type Size,type Slot} from '../stage/wheels'
import type {Run} from './run'

// He stands before the board and hangs wheels on pegs. Teeth that meet turn
// each other, and that is all there is to it.
export interface Cog{size?:Size;x:number;y:number;teeth:number}
export const gap=(a:Cog,b:Cog)=>Math.hypot(a.x-b.x,a.y-b.y)-(a.teeth+b.teeth)*pitch/2
export interface Link{cog:Cog;from?:Cog;sense:number}
export class Board{
   manned=false
   // Where each wheel hangs, and which one he has in his hands.
   readonly at=new Map<Size,string>()
   hand?:Size
   cursor=slots[0]
   // How far the great belt has turned the first wheel.
   angle=0
   age=9
   // It would not go on: for the shake of a head.
   refused=9
   // How long he has been at it without getting any further, and how much
   // Pip has told him already.
   private puzzled=0
   private told=0
   private right=0
   private held=0
   private leant=false
   constructor(readonly r:Run){this.read()}
   has(size:Size){return this.r.journal.flags.has('wheel'+size)}
   get owned(){return sizes.filter(s=>this.has(s))}
   private read(){
      const saved=[...this.r.journal.flags].find(f=>f.startsWith('board:'))?.slice(6)??''
      this.at.clear()
      sizes.forEach((s,i)=>{const id=saved[i];if(this.has(s)&&id&&slotOf.has(id)&&!slotOf.get(id)!.rack&&![...this.at.values()].includes(id))this.at.set(s,id)})
      this.gather()
   }
   // What he has brought in waits on the rack.
   gather(){for(const s of this.owned)if(!this.at.has(s)&&this.hand!==s)this.at.set(s,this.free(home[s]))}
   private free(id:string){const taken=[...this.at.values()];return taken.includes(id)?slots.find(o=>o.rack&&!taken.includes(o.id))!.id:id}
   private save(){
      const {flags}=this.r.journal
      for(const f of [...flags])if(f.startsWith('board:'))flags.delete(f)
      flags.add('board:'+sizes.map(s=>this.at.get(s)??'-').join(''));this.r.dirty=true
   }
   reset(){this.leave();this.gather()}
   leave(){
      if(this.hand){this.at.set(this.hand,this.free(home[this.hand]));this.hand=undefined;this.save()}
      this.manned=false
   }
   on(slot:Slot){for(const [s,id] of this.at)if(id===slot.id)return s}
   private cog(size:Size,slot:Slot):Cog{return {size,x:slot.x,y:slot.y,teeth:teeth[size]}}
   get hung():Cog[]{return [...this.at].filter(([,id])=>!slotOf.get(id)!.rack).map(([s,id])=>this.cog(s,slotOf.get(id)!))}
   // Is there room for its teeth?
   fits(size:Size,slot:Slot){
      if(slot.rack)return true
      const c=this.cog(size,slot)
      return [driver,driven,...this.hung.filter(o=>o.size!==size&&(o.x!==slot.x||o.y!==slot.y))].every(o=>gap(c,o)>-.02)
   }
   // Everything that turns, from the great belt on, and which way round.
   get chain():Link[]{
      const out:Link[]=[{cog:driver,sense:1}],left:Cog[]=[driven,...this.hung]
      for(let i=0;i<out.length;i++)for(const c of [...left])if(Math.abs(gap(out[i].cog,c))<.02){out.push({cog:c,from:out[i].cog,sense:-out[i].sense});left.splice(left.indexOf(c),1)}
      return out
   }
   // 0 while the lift stands still, 1 down, -1 up.
   get pull(){return this.chain.find(l=>l.cog===driven)?.sense??0}
   // With the fourth wheel in the house, is it on a peg?
   get fourth(){const id=this.at.get('F');return !!id&&!slotOf.get(id)!.rack}
   get running(){return this.r.trail.docks.belts.speed.main/4.4}
   get prompt(){
      if(!this.manned)return 'Work on the gear board'
      const o=this.on(this.cursor)
      return this.hand?o?'Swap them':'Hang it up':o?'Take the wheel':''
   }
   press(){
      const {r,cursor:c}=this,o=this.on(c)
      if(!this.hand){
         if(!o){r.cue('pebbleTink',r.hero.p);return}
         this.at.delete(o);this.hand=o;this.age=0;r.cue('guard',r.hero.p);return
      }
      const size=this.hand
      if(o)this.at.delete(o)
      if(!this.fits(size,c)){
         if(o)this.at.set(o,c.id)
         this.refused=0;r.cue('block',r.hero.p)
         r.trail.once('tooBig','There is no room for its teeth on that peg. Try another one.',4);return
      }
      this.at.set(size,c.id);this.hand=o;this.age=0;r.cue('thud',r.hero.p);if(this.running>.5&&!c.rack&&this.chain.some(l=>l.cog.size===size))r.cue('zoomRev',r.hero.p)
      if(!o)this.save()
      if(!this.hand&&this.pull)this.pull>0?r.trail.mill.geared():r.trail.mill.risen()
      // It turns, and yet nothing has changed. That has to be said.
      if(size==='F'&&!c.rack&&this.pull>0)r.speak('It turns with the others, but the lift still goes down. All four have to pass it on, one to the next!',6)
   }
   private slide(x:number,y:number){
      let best:Slot|undefined,score=Infinity
      const l=Math.hypot(x,y)
      for(const s of slots){
         if(s===this.cursor)continue
         const dx=s.x-this.cursor.x,dy=s.y-this.cursor.y,d=Math.hypot(dx,dy),k=(dx*x+dy*y)/(d*l)
         if(k<.42)continue
         const v=d*(1+2.2*(1-k))
         if(v<score){score=v;best=s}
      }
      if(best){this.cursor=best;this.r.cue('uiMove',this.r.hero.p)}
   }
   // Whoever does not get any further is told first what it is about, and later
   // which wheel goes where.
   private help(dt:number){
      const {r}=this,four=this.has('F')&&!r.journal.flags.has('liftUp')
      if(four?this.pull<0:this.pull||this.owned.length<3)return
      const way=four?ways.four:ways.three,right=way.filter(([s,id])=>this.at.get(s)===id).length
      if(right>this.right)this.puzzled=0
      this.right=right;this.puzzled+=dt
      if(this.puzzled<(this.told?28:36)||r.sayFor>0)return
      this.puzzled=0
      r.speak(this.told++?way.find(([s,id])=>this.at.get(s)!==id)![2]:four?'Down there three wheels were enough. With four in one chain, the lift goes up!':'Teeth must touch teeth, all the way from the right to the left.',6)
   }
   step(dt:number,orders:Orders){
      this.age+=dt;this.refused+=dt
      this.angle+=.9*this.running*dt
      if(!this.manned)return
      const {r}=this,h=r.hero
      this.help(dt)
      if(orders.jump){this.leave();orders.jump=false;r.cue('uiBack',h.p);return}
      if(orders.interact){this.press();orders.interact=false;if(!this.manned)return}
      // He looks at a wall in the south: what is right for him is west.
      const x=orders.east,y=-orders.north,lean=Math.hypot(x,y)>.5
      this.held=lean?this.held+dt:0
      if(lean&&(!this.leant||this.held>.34)){this.slide(x,y);this.held=this.leant&&this.held>.34?.14:0}
      this.leant=lean
      // He walks along below what he is looking at.
      const to=Math.max(33.4,Math.min(43.2,this.cursor.x)),was=h.p.x
      h.p.x=damp(h.p.x,to,5.5,dt);h.p.z=damp(h.p.z,28.0,6,dt);h.last.copy(h.p)
      h.pace=Math.min(3,Math.abs(h.p.x-was)/dt);h.v.set((h.p.x-was)/dt,0,0);h.stride=Math.abs(h.p.x-was);h.yaw=0
   }
}
export {radius}
