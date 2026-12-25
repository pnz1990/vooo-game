import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {bees,east,eye,gateAt,inKnot,knot,nest,northEast,pillars,south,southEast,standOf,stepAt,wheels,windRoad,type Pillar} from '../cherry/stage/canopy'
import type {Bough} from '../cherry/stage/crown'
import {aloft} from '../cherry/stage/heartwood'
import type {V} from '../src/math'
import type {Drifter} from './drifter'

// Section four: on foot over the boughs, and under a parasol between them.
export const xn=(p:V):[number,number]=>[p.x,-p.z]
export const earned=['sling','cloudBell','pondBell','highBell','orchardGate','sealLight','sealGlow','bloom','sawTrunk','rootDoor','paneNorth','windowWest','windowEast','trunkWest','trunkEast','crownDoor']
const flat=(c:Drifter,x:number,n:number)=>Math.hypot(x-c.p.x,n+c.p.z)
const toward=(c:Drifter,o:Orders,x:number,n:number,k=1)=>{const d=Math.max(.001,flat(c,x,n)),s=Math.min(1,d*k);o.east=(x-c.p.x)/d*s;o.north=(n+c.p.z)/d*s}
const at=(id:string):[number,number,number]=>{const o=standOf.get(id)!;return [o.x,o.n,o.y]}
export function along(c:Drifter,b:Bough,from:number,to:number,dash=false){
   const n=Math.ceil(Math.abs(to-from)/2)
   for(let i=1;i<=n;i++)c.go(...xn(b.on(from+(to-from)*i/n)),.5,8,dash)
   return c
}
// Under the parasol to a point, and down on it.
export function glide(c:Drifter,[x,n,y]:[number,number,number],{near=1.1,limit=26,leap=true,slack=.7,dash=false,via=[] as [number,number][]}={}){
   const {run}=c,h=run.hero
   c.log='glide to '+[x,n,y].map(v=>v.toFixed(1))
   let up=h.grounded&&leap?0:2
   for(let i=0;i<limit/tick;i++){
      const o=neutral(),d=flat(c,x,n)+(via.length?99:0),[u,w]=via[0]??[x,n]
      if(via.length&&flat(c,u,w)<3)via.shift()
      toward(c,o,u,w,.8);o.hold=true
      if(up===0){o.jump=true;o.dash=true;up=1}
      else if(up===1){o.dash=true;if(h.v.y<.4){o.jump=true;up=2}}
      else{
         o.dash=dash
         // Right above it, he lets go.
         if(d<near&&h.p.y-y<14)o.hold=false
         else if(!run.trail.canopy.up&&h.v.y<0&&!h.grounded)o.jump=true
      }
      c.beat(o)
      if(run.spill||h.p.y<y-9)throw Error('fell on the way to '+[x,n,y].map(v=>v.toFixed(1))+', at '+h.p.toArray().map(v=>v.toFixed(1)))
      if(h.grounded&&up===2&&i>30){
         if(flat(c,x,n)>near+1.6||Math.abs(h.p.y-y)>slack)throw Error('landed at '+h.p.toArray().map(v=>v.toFixed(1))+' instead of '+[x,n,y].map(v=>v.toFixed(1)))
         return c
      }
   }
   throw Error('still in the air at '+h.p.toArray().map(v=>v.toFixed(1))+' on the way to '+[x,n,y].map(v=>v.toFixed(1)))
}
// Into a wind flower and up until high enough.
export function rise(c:Drifter,o:Pillar,y:number){
   const {run}=c,h=run.hero
   c.log='rise in '+o.id
   if(h.grounded)c.go(o.x,o.n,.6)
   c.until(()=>!h.grounded,3)
   return c.until(()=>h.p.y>y,20)
}
export function southBough(c:Drifter){
   c.go(aloft.x,aloft.n-aloft.d+.3,.5)
   along(c,south,south.near(1.3,-13).s,south.near(-5.6,-36.4).s)
   const l=c.run.book.get('perchLight').at,p=c.run.book.get('parasol').at
   c.go(l.x+.9,-l.z-.6,.5)
   c.go(p.x+.5,-p.z+1.2,.5).interact()
   if(!c.run.journal.flags.has('parasol'))throw Error('no parasol')
   c.wait(.4)
}
export function gulf(c:Drifter){
   const o=pillars[0],p=southEast.on(southEast.near(17.4,-17).s)
   // From the end of the bough straight into the wind.
   const h=c.run.hero
   c.log='into the gulf'
   let up=0
   c.until(()=>c.run.trail.canopy.pillar===o,14,()=>{const q=neutral();toward(c,q,o.x,o.n);q.hold=true;q.dash=!up||up===1;if(!up){q.jump=true;up=1}else if(up===1&&h.v.y<.4){q.jump=true;up=2}return q})
   c.until(()=>h.p.y>o.top-1.2,16)
   glide(c,[p.x,-p.z,p.y],{leap:false})
}
export function pinwheels(c:Drifter){
   along(c,southEast,southEast.near(17.4,-17).s,southEast.near(20.4,-19.8).s)
   for(const o of wheels.slice(0,2))c.sling(o.id,o.at,()=>c.run.journal.flags.has(o.id)).wait(.5)
   along(c,southEast,southEast.near(20.4,-19.8).s,southEast.near(32.4,-30.2).s)
   const o=wheels[2]
   c.sling(o.id,o.at,()=>c.run.journal.flags.has(o.id))
   c.until(()=>!c.run.trail.scene&&c.run.t>0,8)
}
export function galeRide(c:Drifter){
   const {run}=c,h=run.hero,w=windRoad.getPointAt(.03)
   c.log='onto the wind road'
   let up=0
   c.until(()=>run.trail.canopy.blown>.6,8,()=>{const q=neutral();toward(c,q,w.x,-w.z);q.hold=true;q.dash=up<2;if(!up){q.jump=true;up=1}else if(up===1&&h.v.y<.4){q.jump=true;up=2}return q})
   c.until(()=>run.trail.canopy.along>.965,24)
   glide(c,at('dock'),{leap:false})
}
export function eastBough(c:Drifter){
   along(c,east,east.near(46,-8).s,east.near(24.4,-7.2).s)
   if(!c.run.journal.flags.has('eastLight'))throw Error('the lamp on the eastern bough stays dark')
   const b=c.run.book.get('dinnerBell')
   along(c,east,east.near(24.4,-7.2).s,east.near(22.4,-6.8).s)
   c.sling('dinnerBell',b.at,()=>c.run.journal.flags.has('dinnerBell')).wait(3.4)
}
export function beeline(c:Drifter){
   const {run}=c,h=run.hero
   c.go(...xn(east.on(east.near(24.6,-7).s,-1.1)),.3)
   const land=northEast.on(northEast.near(19.4,13).s)
   c.log='over the bees'
   let next=0,jumped=0
   c.until(()=>next===3&&h.grounded,16,()=>{
      const o=neutral(),was=next
      if(next<3&&h.launch==='boing'&&h.liftAge<.05&&h.v.y>9)next=[...bees.keys()].reduce((a,b)=>run.trail.canopy.bees[b].p.distanceTo(h.p)<run.trail.canopy.bees[a].p.distanceTo(h.p)?b:a,0)+1
      if(was!==next)jumped=2
      const [x,n]=next<3?[run.trail.canopy.bees[next].p.x,-run.trail.canopy.bees[next].p.z]:xn(land)
      toward(c,o,x,n,2.2);o.dash=true
      if(!jumped){o.jump=true;jumped=1}
      else if(jumped===1&&h.v.y<.4&&!h.grounded){o.jump=true;jumped=2}
      return o
   })
   if(Math.abs(h.p.y-land.y)>1.2)throw Error('missed the bough: '+h.p.toArray().map(v=>v.toFixed(1)))
}
export function watcher(c:Drifter){
   const {run}=c
   rise(c,pillars[2],pillars[2].top-1)
   glide(c,at('lookout'),{leap:false})
   c.go(standOf.get('lookout')!.x+.9,standOf.get('lookout')!.n+1.2,.4)
   c.sling('eye',eye.at,()=>run.trail.canopy.awake>0)
   const from=run.t,door=inKnot(gateAt-1.3,0,knot.floor)
   glide(c,[door.x,-door.z,door.y],{near:.8,slack:.9})
   for(const a of [gateAt,-1.5,.5,2.5])c.go(...xn(inKnot(a,0,0)),.45,6,true)
   if(!run.journal.flags.has('watcher'))throw Error('the door did not let him in')
   return run.t-from
}
export function topOf(c:Drifter){
   for(let f=.03;f<1;f+=.045)c.go(...xn(stepAt(f)),.5,8)
   const l=c.run.book.get('light4').at
   c.go(nest.x,nest.n,.5).go(l.x-.8,-l.z-.8,.5).wait(.3)
   if(c.run.journal.completed!==4)throw Error('the last lantern stays dark')
}
export function canopy(c:Drifter){southBough(c);gulf(c);pinwheels(c);galeRide(c);eastBough(c);beeline(c);watcher(c);topOf(c)}
