import {neutral,type Orders,type Player} from '../src/gameplay/player'
import {tick} from '../shell/motion'
import {V} from '../src/math'

// Can he get there? First on foot, over the whole island at once: small steps
// with the island's own ground and walls. What is left over after that is
// tried from the nearest places he did get to, with every jump he has.
export interface Isle{
   hero:Player
   floor:{surface(x:number,z:number,limit?:number):number;move(p:V,dx:number,dz:number):void;resolve?(p:V,last:V):number}
   trail:{reset():void};spill?:unknown;down:number;journal:{hearts:number};sounds:unknown[]
   step(o:Orders):void
}
const key=(p:V,g:number)=>Math.round(p.x/g)*4000000+Math.round(p.z/g)*2000+Math.round(p.y/.7)
/** Everything he can walk to, and how one gets from one place to the next. */
export class Ways{
   readonly spots:V[]=[]
   readonly next:number[][]=[]
   /** The way on foot between two places, as points to walk to. Nobody walks along the very edge of the water, or in it, who can help it. */
   path(from:V,to:V,near=1.1){
      // The nearest place may be a patch on a rock that leads nowhere on foot. Then it sets out from the one after.
      const dead=new Set<number>()
      for(let k=0;k<12;k++){const line=this.seek(from,to,near,dead);if(line)return line}
      throw Error(`no way on foot from ${from.toArray().map(v=>v.toFixed(1))} to ${to.toArray().map(v=>v.toFixed(1))}`)
   }
   private seek(from:V,to:V,near:number,dead:Set<number>){
      const {spots,next}=this,nearest=(p:V)=>{let b=0,d=Infinity;spots.forEach((s,i)=>{if(next[i].length<3||dead.has(i))return;const e=(s.x-p.x)**2+(s.z-p.z)**2+4*(s.y-p.y)**2;if(e<d){d=e;b=i}});return b}
      const a=nearest(from),was=new Int32Array(spots.length).fill(-1),far=new Float32Array(spots.length).fill(Infinity),open=[a];was[a]=a;far[a]=0
      const goal=(i:number)=>Math.hypot(spots[i].x-to.x,spots[i].z-to.z)<near&&Math.abs(spots[i].y-to.y)<1.2
      let end=-1
      // Shortest first, in rounds of half a metre: the steps are all nearly the same length.
      const rounds:number[][]=[open]
      for(let r=0;r<rounds.length&&end<0;r++)for(const i of rounds[r]??[]){
         if(Math.round(far[i]*2)<r)continue
         if(goal(i)){end=i;break}
         for(const j of next[i]){const d=far[i]+spots[i].distanceTo(spots[j])+.6*Math.max(0,spots[i].y-spots[j].y-1.5)+(spots[j].y<.03?12:spots[j].y<.2?2.4:0);if(d<far[j]-.01){far[j]=d;was[j]=i;const q=Math.max(r+1,Math.round(d*2));for(let k=rounds.length;k<=q;k++)rounds.push([]);rounds[q].push(j)}}
      }
      if(end<0){far.forEach((d,i)=>{if(d<Infinity)dead.add(i)});return undefined}
      const line:V[]=[];for(let i=end;i!==a;i=was[i])line.unshift(spots[i])
      return line
   }
}
export function onFoot(run:Isle,starts:V[],{grid=.75,wet=-.3,far=130,sink=30}={}){
   const {floor}=run,ways=new Ways(),seen=new Map<number,number>(),queue=ways.spots,last=new V()
   for(const s of starts){seen.set(key(s,grid),queue.length);queue.push(s)}
   for(let i=0;i<queue.length;i++){
      const at=queue[i],to:number[]=ways.next[i]=[]
      for(let k=0;k<8;k++){
         const a=k*Math.PI/4,p=at.clone(),n=5,d=grid*1.04/n
         let ok=true
         for(let j=0;j<n&&ok;j++){
            last.copy(p)
            floor.move(p,Math.sin(a)*d,Math.cos(a)*d)
            const y=floor.surface(p.x,p.z,p.y+.125)
            if(y<p.y-sink){ok=false;break}
            p.y=y
            floor.resolve?.(p,last)
            if(p.distanceToSquared(last)<1e-6)ok=false
         }
         if(p.y<wet||Math.hypot(p.x,p.z)>far)continue
         // Somebody else's spot in the same square may lie behind a fence: then this one stands for itself.
         const id=key(p,grid),same=(q:V)=>{
            if(q.distanceToSquared(p)<.04)return true
            const g=p.clone();for(let j=0;j<8;j++){floor.move(g,(q.x-p.x)/8,(q.z-p.z)/8);const y=floor.surface(g.x,g.z,g.y+.125);if(y<g.y-sink)return false;last.copy(g);g.y=y}
            return Math.hypot(q.x-g.x,q.z-g.z)<.12
         }
         let j=seen.get(id);if(j!==undefined&&!same(queue[j]))j=seen.get(id+.5)
         if(j===undefined){j=queue.length;seen.set(seen.has(id)?id+.5:id,j);queue.push(p)}
         if(j!==i)to.push(j)
      }
   }
   return ways
}
/** Tries to come within `near` of a goal, from the places he can already stand on. */
export function byJumping(run:Isle,from:readonly V[],goal:V,{near=.8,high=1.6,starts=14,within=11,rounds=2,turns=5}={}){
   const h=run.hero,hit=(p:V)=>Math.hypot(p.x-goal.x,p.z-goal.z)<near&&goal.y>p.y-.35&&goal.y<p.y+high
   if(from.some(hit))return 0
   let ring=from.filter(p=>Math.hypot(p.x-goal.x,p.z-goal.z)<within&&goal.y-p.y<high+2.2)
   const known=new Set(ring.map(p=>key(p,.6)))
   for(let round=1;round<=rounds;round++){
      ring.sort((a,b)=>a.distanceToSquared(goal)-b.distanceToSquared(goal));ring=ring.slice(0,starts*round)
      const next:V[]=[]
      for(const at of ring)for(let k=0;k<turns;k++)for(const [dash,second,wait] of [[true,.4,0],[true,-5,0],[false,.4,0],[true,9,0]] as const){
         run.trail.reset();run.spill=undefined;run.down=0;h.set(at,0);h.immune=9;run.sounds.length=0
         const off=(k%2?1:-1)*Math.ceil(k/2)*.45
         let jumped=false;void wait
         for(let i=0;i<2.2/tick;i++){
            const o=neutral(),a=Math.atan2(goal.x-h.p.x,-(goal.z-h.p.z))+(k?off:0),d=Math.hypot(goal.x-h.p.x,goal.z-h.p.z)
            if(d>.15){o.east=Math.sin(a);o.north=Math.cos(a)}
            o.dash=dash;o.hold=true;o.jump=i===0
            if(i>0&&!jumped&&second<8&&h.v.y<second){o.jump=true;jumped=true}
            run.step(o);run.journal.hearts=3
            if(run.spill)break
            if(hit(h.p))return round
            if(h.grounded&&i>6){const id=key(h.p,.6);if(!known.has(id)){known.add(id);next.push(h.p.clone())}break}
         }
      }
      ring=next
   }
   return -1
}
