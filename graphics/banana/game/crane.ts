import {clamp,damp} from '../../src/math'
import type {Orders} from '../../src/gameplay/player'
import {boxed,cellAt,cells,runway,upper} from '../stage/plan'
import type {Mover} from './floor'
import type {Run} from './run'

// The crane in the yard. He stands at its console and steers a magnet over
// painted squares. Whatever lies on top of a square can be lifted, and set
// down on any other. Nothing he does here can go wrong for good.
export interface Box extends Mover{i:number;j:number;level:number;tint:number}
export const most=3,high=runway.y-1.9
const first:[number,number,number][]=[[5,3,0],[0,1,0],[3,0,0],[3,0,1]]
type Phase='idle'|'down'|'up'
export class Crane{
   readonly boxes:Box[]
   manned=false
   // Where the magnet hangs, in squares and in metres.
   x=cellAt(2,1).x;n=cellAt(2,1).n;y=high
   vx=0;vn=0
   // It swings a little when it is hurried.
   swayX=0;swayN=0
   private rateX=0;private rateN=0
   phase:Phase='idle'
   held?:Box
   private goal=high
   private wasX=0;private wasN=0
   moves=0
   age=9
   constructor(readonly r:Run){
      const saved=[...r.journal.flags].find(f=>f.startsWith('crane:'))?.slice(6),at=saved&&/^([0-5][0-4][0-2]){4}$/.test(saved)?first.map((_,k)=>[...saved.slice(k*3,k*3+3)].map(Number)):first
      this.boxes=first.map((_,k)=>({look:'none',x0:0,x1:0,n0:0,n1:0,y0:0,y1:0,i:at[k][0],j:at[k][1],level:at[k][2],tint:k}))
      for(const b of this.boxes){this.set(b);r.floor.movers.push(b)}
   }
   get cell(){
      const i=clamp(Math.round((this.x-cells.x)/cells.size),0,cells.wide-1),j=clamp(Math.round((this.n-cells.n)/cells.size),0,cells.deep-1)
      return {i,j,...cellAt(i,j)}
   }
   stack(i:number,j:number){return this.boxes.filter(b=>b!==this.held&&b.i===i&&b.j===j).sort((a,b)=>a.level-b.level)}
   private set(b:Box){
      const {x,n}=cellAt(b.i,b.j),y=upper+b.level*boxed.tall
      b.x0=x-boxed.half;b.x1=x+boxed.half;b.n0=n-boxed.half;b.n1=n+boxed.half;b.y0=y;b.y1=y+boxed.tall
   }
   private save(){
      const {flags}=this.r.journal
      for(const f of [...flags])if(f.startsWith('crane:'))flags.delete(f)
      flags.add('crane:'+this.boxes.map(b=>''+b.i+b.j+b.level).join(''));this.r.dirty=true
   }
   // Whoever is taken away while something hangs there lets it down first.
   leave(){
      if(this.held)this.drop(this.held)
      this.manned=false;this.phase='idle';this.goal=high
   }
   reset(){this.leave();this.y=high;this.vx=this.vn=this.swayX=this.swayN=this.rateX=this.rateN=0}
   private drop(b:Box){
      const {i,j}=this.cell,free=(a:number,c:number)=>this.stack(a,c).length<most
      let at={i,j}
      if(!free(i,j))for(let k=0;k<cells.wide*cells.deep;k++){const a=k%cells.wide,c=Math.floor(k/cells.wide);if(free(a,c)){at={i:a,j:c};break}}
      b.level=this.stack(at.i,at.j).length;b.i=at.i;b.j=at.j;this.held=undefined;this.set(b);this.save()
   }
   // Is there a way up on the roof, as it stands now? Two high somewhere, and a
   // step up to it. See the check, which climbs it.
   get stairs(){
      return this.boxes.some(b=>b.level===1&&this.near(b)&&this.boxes.some(c=>c.level===0&&(c.i!==b.i||c.j!==b.j)&&this.stack(c.i,c.j).length===1&&Math.abs(c.i-b.i)+Math.abs(c.j-b.j)===1))
   }
   private near(b:Box){return b.j===cells.deep-1&&b.i<=4}
   get prompt(){
      if(!this.manned)return 'Work the crane'
      if(this.phase!=='idle')return ''
      const {i,j}=this.cell,n=this.stack(i,j).length
      return this.held?n<most?'Let go':'':n?'Lift it':''
   }
   press(){
      const {r}=this,{i,j}=this.cell
      if(!this.manned||this.phase!=='idle')return
      const n=this.stack(i,j).length
      if(this.held?n>=most:!n){r.cue('pebbleTink',r.hero.p);return}
      this.phase='down';this.goal=upper+(n+Number(!!this.held))*boxed.tall+.12
      r.cue('zoomRev',r.hero.p)
   }
   step(dt:number,orders:Orders){
      const {r}=this
      this.age+=dt
      if(this.manned){
         if(orders.jump&&this.phase==='idle'){
            this.manned=false;orders.jump=false
            r.cue('uiBack',r.hero.p)
         }else if(orders.interact){this.press();orders.interact=false}
      }
      const busy=this.phase!=='idle',go=this.manned&&!busy,east=go?orders.east:0,north=go?orders.north:0,{cell}=this
      // It rolls to the middle of the next square by itself.
      const want=(push:number,at:number,to:number)=>Math.abs(push)>.25?clamp(push,-1,1)*6.2:clamp((to-at)*4.4,-2.6,2.6)
      this.vx=damp(this.vx,want(east,this.x,cell.x),5.2,dt);this.vn=damp(this.vn,want(north,this.n,cell.n),5.2,dt)
      const last=cellAt(cells.wide-1,cells.deep-1)
      this.wasX=this.x;this.wasN=this.n
      this.x=clamp(this.x+this.vx*dt,cells.x,last.x);this.n=clamp(this.n+this.vn*dt,cells.n,last.n)
      const ax=(this.x-this.wasX)/dt,an=(this.n-this.wasN)/dt
      this.rateX+=(-this.swayX*13-this.rateX*2.2-.09*(ax-this.pastX)/dt)*dt;this.rateN+=(-this.swayN*13-this.rateN*2.2-.09*(an-this.pastN)/dt)*dt
      this.pastX=ax;this.pastN=an
      this.swayX=clamp(this.swayX+this.rateX*dt,-.2,.2);this.swayN=clamp(this.swayN+this.rateN*dt,-.2,.2)
      if(busy){
         // Nothing is lifted askew.
         const there=Math.abs(this.x-cell.x)<.03&&Math.abs(this.n-cell.n)<.03
         if(this.phase==='down'){
            if(there)this.y=Math.max(this.goal,this.y-11*dt)
            if(this.y<=this.goal){
               if(this.held){const b=this.held;this.drop(b);this.moves++;r.cue('thud',r.hero.p);this.crush(b)}
               else{const s=this.stack(cell.i,cell.j),b=s[s.length-1];if(b){this.held=b;r.cue('guard',r.hero.p)}}
               this.phase='up';this.goal=high;this.age=0
            }
         }else{
            this.y=Math.min(high,this.y+9*dt)
            if(this.y>=high){this.y=high;this.phase='idle'}
         }
      }
      const b=this.held
      if(b){b.x0=this.x-boxed.half;b.x1=this.x+boxed.half;b.n0=this.n-boxed.half;b.n1=this.n+boxed.half;b.y1=this.y-.12;b.y0=b.y1-boxed.tall}
   }
   private pastX=0;private pastN=0
   // A guard under a container is a flat guard.
   private crush(b:Box){
      for(const e of this.r.enemies)if(e.hit<0&&e.p.x>b.x0-.3&&e.p.x<b.x1+.3&&-e.p.z>b.n0-.3&&-e.p.z<b.n1+.3&&Math.abs(e.p.y-b.y0)<1)e.pop(this.r)
   }
}
