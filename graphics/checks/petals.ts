import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {aloft,boards,brackets,brittle,floorY,fungus,gapOf,inGap,nest,off,plates,reachOf,scales,seat,vine,wayOf,type Gap} from '../cherry/stage/heartwood'
import {V} from '../src/math'
import type {Drifter} from './drifter'

// Section three, played with the same buttons as everything before it.
const xn=(p:V):[number,number]=>[p.x,-p.z]
export const spotOf=(deg:number,r:number,y:number)=>xn(seat(deg,r,y))
export const gapAt=(id:string,side:number,out:number)=>xn(inGap(gapOf.get(id)!,side,out,gapOf.get(id)!.y))
const slab=(c:Drifter,id:string)=>c.run.book.slabs.find(s=>s.id===id)!
export function enter(c:Drifter){
   const {run}=c
   c.go(.6,1.2,.8).interact()
   if(run.trail.climb.scene?.id!=='ascent')throw Error('the flower did not take him')
   c.until(()=>!run.trail.climb.scene,12)
}
// Stands before the amber until the beetle comes, and steps aside.
export function lure(c:Drifter,index:number,gap:Gap,stand:[number,number],aside:[number,number]){
   const {run}=c,b=run.beetles[index]
   c.go(...stand,.35)
   for(let tries=0;tries<9;tries++){
      c.until(()=>b.mood==='charge'||run.journal.flags.has(gap.id),20)
      if(run.journal.flags.has(gap.id))return
      c.wait(.04)
      c.leap(...aside,false,true)
      c.until(()=>b.mood!=='charge',3)
      if(run.journal.flags.has(gap.id))return
      c.go(...stand,.35)
   }
   throw Error('the beetle never broke '+gap.id)
}
// Into the wind, up, and over to a point.
export function lift(c:Drifter,to:[number,number],y:number,wait=y+.55){
   const {run}=c,h=run.hero
   c.log='lift to '+to.map(x=>x.toFixed(1))
   const flat=(x:number,n:number)=>Math.hypot(x-h.p.x,n+h.p.z)
   const toward=(o:Orders,x:number,n:number)=>{const d=Math.max(.001,flat(x,n));o.east=(x-h.p.x)/d*Math.min(1,d*2);o.north=(n+h.p.z)/d*Math.min(1,d*2)}
   for(let i=0;i<14/tick;i++){
      const mid=spotOf(0,0,h.p.y),r=reachOf(h.p.x,-h.p.z,h.p.y),o=neutral()
      if(h.p.y>wait-.2&&Math.abs(h.v.y)<1.6)break
      if(r>.4)toward(o,...mid)
      if(r>2.6&&h.p.y<floorY+1.4&&h.grounded&&r<3.2)o.jump=true
      c.beat(o)
      if(run.spill)throw Error('fell on the way up')
   }
   // Out to the rim of the wind, and off.
   let jumped=0
   for(let i=0;i<5/tick;i++){
      const o=neutral(),r=reachOf(h.p.x,-h.p.z,h.p.y);o.hold=true;o.dash=true;toward(o,...to)
      if(!jumped&&r>1.25){o.jump=true;jumped=i}
      c.beat(o)
      if(h.grounded){if(flat(...to)>2.4||Math.abs(h.p.y-y)>.5)throw Error('landed at '+h.p.toArray().map(x=>x.toFixed(1))+' instead of '+to.map(x=>x.toFixed(1))+','+y);return}
   }
   throw Error('never came down from the wind, at '+h.p.toArray().map(x=>x.toFixed(1)))
}
export function bottom(c:Drifter){
   const {run}=c,door=gapOf.get('rootDoor')!
   c.go(...spotOf(14,4.6,floorY)).wait(.2)
   c.go(...gapAt('rootDoor',.2,7.4),.4)
   for(let k=1;k<=4;k++)c.sling('rootDoor',inGap(door,0,9,door.y),()=>run.trail.climb.panes[0].cracks>=k||run.journal.flags.has('rootDoor')).wait(.4)
   c.until(()=>!run.trail.climb.scene,6)
}
export function shelvesUp(c:Drifter){
   lift(c,spotOf(76,6.2,54.7),54.7)
   for(const [i,[d,r]] of brackets.entries()){if(!i)c.go(...spotOf(88,6.2,54.7),.3);c.leap(...spotOf(d,r,56))}
   c.leap(...spotOf(166,6,61.3)).go(...spotOf(181,5.6,61.3))
   const pane=gapOf.get('paneNorth')!
   c.sling('paneNorth',inGap(pane,0,8,pane.y),()=>c.run.trail.climb.panes[1].cracks>0).wait(.5)
   c.sling('paneNorth',inGap(pane,0,8,pane.y),()=>c.run.journal.flags.has('paneNorth'))
}
export function weigh(c:Drifter){
   const {run}=c,near=slab(c,'panNear')
   c.go(...spotOf(209,5.8,61.3),.3)
   for(const [d,r,y] of brittle)c.leap(...spotOf(d,r,y))
   c.leap(...spotOf(286,6,64.9)).go(...spotOf(291,5.7,64.9),.3).leap(near.x,near.n,false)
   c.sling('honey',run.trail.climb.scales.at,()=>run.trail.climb.scales.drop<.5)
   c.until(()=>run.trail.climb.scales.f>.99,6).leap(...spotOf(311,6,69.95)).go(...spotOf(322,6,69.95))
   const w=gapOf.get('windowWest')!
   for(let i=0;i<3;i++)c.sling('windowWest',inGap(w,0,8,w.y),()=>run.trail.climb.panes[2].cracks>i||run.journal.flags.has('windowWest')).wait(.5)
}
export function barkRoad(c:Drifter){
   c.go(...gapAt('windowWest',0,9.6)).go(...gapAt('windowWest',.3,10.9)).go(...gapAt('windowWest',0,11.2),.25)
   if(!c.run.journal.flags.has('trunkWest'))c.wait(.9).shoot('trunkWest')
   c.go(...gapAt('windowWest',2.1,9.9),.3)
   for(const o of boards)c.leap(...spotOf(o.deg,9.9,o.y))
   c.leap(...xn(off(fungus))).go(...spotOf(258,reachOf(...xn(off(fungus)),72.7),72.7),.3)
   for(const s of plates.slice(0,3))c.leap(...xn(off(s)))
   c.leap(...xn(off(nest))).go(...spotOf(195.5,reachOf(...xn(off(nest)),71.7),71.7),.3)
   const a=vine.road.at(1.2);c.leap(a.x,-a.z).road(vine.road,false,.4,1.2,vine.road.length-.5)
   for(const s of plates.slice(3))c.leap(...xn(off(s)))
   c.leap(...gapAt('windowEast',-1.7,9.7))
}
export function eastWindow(c:Drifter){
   c.go(...gapAt('windowEast',0,11),.25)
   if(!c.run.journal.flags.has('trunkEast'))c.shoot('trunkEast')
   lure(c,1,gapOf.get('windowEast')!,gapAt('windowEast',0,8.7),gapAt('windowEast',-1.7,10.4))
}
export function crownUp(c:Drifter){
   const {run}=c
   c.until(()=>run.journal.flags.has('crownDoor')&&!run.trail.climb.scene,12)
   c.go(...gapAt('windowEast',0,8)).go(...spotOf(38,5.6,71.15),.3)
   ascend(c)
   const l=run.book.get('light3').at
   c.go(l.x+.9,-l.z,.6).wait(.3)
}
// From a ledge into the wind, and all the way out of the crown.
export function ascend(c:Drifter){
   const {run}=c,h=run.hero,to=(x:number,n:number,jump=false)=>{const o=neutral(),d=Math.max(.001,Math.hypot(x-h.p.x,n+h.p.z));o.east=(x-h.p.x)/d*Math.min(1,d*2);o.north=(n+h.p.z)/d*Math.min(1,d*2);o.dash=true;o.hold=true;o.jump=jump;return o}
   let k=0
   c.until(()=>run.trail.climb.borne>.2,4,()=>to(...spotOf(0,0,h.p.y),k++===6))
   c.until(()=>h.p.y>aloft.y+1.6,12)
   k=0
   c.until(()=>h.grounded,5,()=>to(aloft.x-.4,aloft.n-4.4,k++===20))
   if(Math.abs(h.p.y-aloft.y)>.3)throw Error('not on the deck in the crown: '+h.p.toArray())
}
export function hollowTrunk(c:Drifter){enter(c);bottom(c);shelvesUp(c);weigh(c);barkRoad(c);eastWindow(c)}
export {wayOf,aloft,scales}
