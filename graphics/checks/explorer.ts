import {neutral} from '../src/gameplay/player'
import type {Orders,Run} from '../cherry/game/run'
import {stoneAt} from '../cherry/stage/terraces'
import {V,rng} from '../src/math'

// Somebody who never gives up. He remembers the best height he has had over
// every patch of the crown, starts over from any of them, and tries something
// else. All of it with the real rules, so what he finds is really there.
type Bag=Record<string,unknown>
const save=(o:object)=>{const s:Bag={};for(const [k,v] of Object.entries(o))if(v===undefined||v===null||typeof v!=='object'&&typeof v!=='function')s[k]=v;else if(v instanceof V)s[k]=v.clone();return s}
const load=(o:object,s:Bag)=>{const q=o as Bag;for(const [k,v] of Object.entries(s))if(v instanceof V&&q[k] instanceof V)(q[k] as V).copy(v);else q[k]=v}
interface State{hero:Bag;canopy:Bag;t:number;at:V;from?:State;tried:number;score:number}
export function explore(run:Run,starts:V[],goals:V[],found:(run:Run)=>string|undefined,{seed=1,ticks=600000,cell=1.5,sky=2.4,layer=3,low=82,wide=82,until=1}={}){
   const h=run.hero,{canopy,terraces}=run.trail,high=run.journal.completed>3,r=rng(seed),seen=new Map<string,State>(),list:State[]=[],holes:string[]=[]
   // Ground is remembered in small patches, the open air in large ones.
   const key=(p:V)=>{const c=h.grounded?cell:sky;return `${Math.round(p.x/c)},${Math.round(p.z/c)},${Math.floor(p.y/layer)},${h.grounded?1:0}`}
   const nearest=(p:V)=>Math.min(...goals.map(g=>Math.hypot(g.x-p.x,g.z-p.z)-Math.min(0,p.y-g.y)*3.4))
   const keep=(from?:State)=>{
      const k=key(h.p),old=seen.get(k)
      if(old&&old.at.y>=h.p.y-.12)return
      const s:State={hero:save(h),canopy:save(canopy),t:run.t,at:h.p.clone(),from,tried:0,score:nearest(h.p)}
      seen.set(k,s);list.push(s)
      // What was known about this patch before is of no more use.
      if(old)old.tried=1e6
   }
   const clean=()=>{run.trail.reset();run.spill=undefined;run.down=0;run.journal.hearts=3}
   const story=(s:State|undefined)=>{const l:string[]=[];for(let q=s,i=0;q&&i<60;q=q.from,i++)l.push(q.at.toArray().map((v,j)=>(j===2?-v:v).toFixed(0)).join());return l.reverse().join(' > ')}
   for(const a of starts){clean();h.set(a.clone().add(new V(0,.08,0)),0);for(let i=0;i<12;i++)run.step(neutral() as Orders);keep()}
   let spent=0
   while(spent<ticks&&holes.length<until){
      // Of a handful of places, the one that promises most and is least worn.
      // Near is not everything: many a way to a place begins by going away
      // from it. So he is keen at one time and only curious at another.
      const curious=r(0,1)<.5,worth=(q:State)=>(curious?0:q.score)+q.tried*2.2
      const some=()=>list[Math.floor(r(0,list.length-.001))]
      let s=some()
      for(let i=0;i<(curious?24:5);i++){const q=some();if(worth(q)<worth(s))s=q}
      s.tried++
      clean();load(h,s.hero);load(canopy,s.canopy);h.immune=9
      // Up on the terraces everything dances, so the time has to be right as well.
      if(high){run.t=s.t;terraces.spots.forEach((p,i)=>stoneAt(i>>1,i&1,run.t,p))}
      const g=goals[Math.floor(r(0,goals.length-.001))],way=Math.atan2(g.x-h.p.x,-(g.z-h.p.z))+(r(0,1)>.35?r(-1,1)**3*2.6:r(-3.14,3.14)),dash=r(0,1)>.7,hold=r(0,1)>.08,span=Math.round(r(24,150)),late=r(0,1)>.6
      let stood=h.grounded
      for(let i=0;i<span;i++){
         const o=neutral() as Orders;o.east=Math.sin(way);o.north=Math.cos(way);o.dash=dash||h.grounded;o.hold=hold
         if(h.grounded?i===0:!canopy.up&&h.v.y<(late?-1.5:.5)&&i%6===0)o.jump=true
         run.step(o);spent++
         // Below everything that leads up again, or lost in the open sky.
         if(run.spill||run.down||h.p.y<low||Math.hypot(h.p.x,h.p.z)>wide)break
         // He remembers where he comes down and where an attempt ends. If he
         // remembered every bit of sky he crosses, the one place that matters
         // would drown among thousands.
         if(h.grounded!==stood||i===span-1){stood=h.grounded;keep(s)}
         const what=found(run)
         if(what){holes.push(what+' at '+h.p.toArray().map((v,j)=>(j===2?-v:v).toFixed(1)).join()+' by '+story(s));break}
      }
   }
   return {holes,places:seen.size,spent}
}
