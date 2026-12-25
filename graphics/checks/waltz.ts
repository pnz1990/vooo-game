import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {alight,bells,byCrane,crane,eyes,forecourt,grand,landing,mount,pairs,spring,steps,stone,stoneAt,tier,way} from '../cherry/stage/terraces'
import {nest} from '../cherry/stage/canopy'
import {V} from '../src/math'
import type {Drifter} from './drifter'
import {earned,glide,xn} from './wings'

// Section five: over the dancing stones, round the whole tree on the back of
// a crane, three bells, and the grand stair.
export const higher=[...earned,'parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell','sawEye','watcher']
const flat=(c:Drifter,x:number,n:number)=>Math.hypot(x-c.p.x,n+c.p.z)
const toward=(c:Drifter,o:Orders,x:number,n:number,k=1)=>{const d=Math.max(.001,flat(c,x,n)),s=Math.min(1,d*k);o.east=(x-c.p.x)/d*s;o.north=(n+c.p.z)/d*s}
export function firstTerrace(c:Drifter){
   c.go(nest.x+1.2,nest.n+1.6,.5)
   glide(c,[steps.x-1.6,steps.n-1.6,steps.y],{near:1.4,slack:.9})
   const l=c.run.book.get('stepsLight').at
   c.go(l.x+1.1,-l.z+.9,.5).wait(.2)
   if(!c.run.journal.flags.has('stepsLight'))throw Error('the first lamp stays dark')
}
// From the shore onto the first stone, and from pair to pair.
export function dance(c:Drifter){
   const {run}=c,{terraces}=run.trail,h=run.hero,p=new V()
   c.go(steps.x+way[0]*6.6,steps.n+way[1]*6.6,.4)
   for(let i=0;i<=pairs.length;i++){
      // Which stone of the next pair will be low, and near, in a moment?
      const next=()=>[0,1].map(k=>({k,d:stoneAt(i,k,run.t+.5,p).distanceTo(h.p),up:p.y-h.p.y})).sort((a,b)=>a.d-b.d)[0]
      if(i<pairs.length){
         c.until(()=>{const o=next();return o.d<4.6&&o.up<1.2&&o.up>-1.8},20)
         const k=i*2+next().k,at=()=>terraces.spots[k]
         c.log=`onto stone ${k}`
         let up=0
         c.until(()=>terraces.on===k&&up>0,3,()=>{const o=neutral();toward(c,o,at().x,-at().z,2.4);o.hold=true;if(!up){o.jump=true;up=1}else if(up===1&&h.v.y<.3){o.jump=true;up=2}return o})
      }else{
         const x=steps.x+way[0]*33.2,n=steps.n+way[1]*33.2
         c.until(()=>flat(c,x,n)<5.4,20).leap(x,n)
      }
   }
}
export function twinEyes(c:Drifter){
   const {run}=c,{terraces}=run.trail,side=(s:number,a=7.4,b=4.4)=>xn(byCrane(a,b*s))
   c.go(...side(1),.5)
   c.sling('eye1',eyes[1].at,()=>terraces.lids[1]>0)
   const from=run.t
   c.go(...xn(byCrane(10.6,0)),.7,6,true).go(...side(-1),.6,6,true)
   c.sling('eye0',eyes[0].at,()=>terraces.awake)
   const took=run.t-from
   c.until(()=>!run.trail.scene,8)
   return took
}
export function crown(c:Drifter){
   const {run}=c,h=run.hero,{terraces}=run.trail
   c.go(...xn(byCrane(5.6,5.6)),.7).go(...xn(byCrane(1,5)),.7).go(...xn(mount),.5).interact()
   if(!terraces.ride)throw Error('she did not take him')
   const from=run.t
   c.until(()=>!terraces.ride&&h.grounded,40)
   if(h.p.distanceTo(alight)>1.6)throw Error('she let him off at '+h.p.toArray())
   return run.t-from
}
export function peal(c:Drifter){
   const {run}=c,{terraces}=run.trail,l=run.book.get('bellLight').at
   c.go(l.x-1.1,-l.z-1.1,.5).wait(.2)
   if(!run.journal.flags.has('bellLight'))throw Error('the lamp in the bell house stays dark')
   c.sling('bellHigh',bells[0].at,()=>terraces.row===1).wait(.5)
   c.sling('bellMiddle',bells[1].at,()=>terraces.row===2).wait(.5)
   c.go(spring.x+.4,spring.n-1.6,.4).go(spring.x,spring.n,.6)
   c.until(()=>!!run.trail.ride,2).until(()=>!run.trail.ride&&run.hero.grounded,6)
   if(Math.abs(run.hero.p.y-tier.y)>.2)throw Error('not on the ledge')
   c.sling('bellLow',bells[2].at,()=>terraces.row===3)
   c.until(()=>!run.trail.scene&&terraces.called>.99,14)
}
export function grandStair(c:Drifter){
   const {run}=c
   glide(c,[alight.x+.4,-alight.z+1.8,alight.y],{near:1.2,slack:.8})
   c.go(86.4,16.2,.4)
   for(let s=.6;s<grand.length;s+=2)c.go(...xn(grand.at(Math.min(grand.length,s))),.5,8)
   const l=run.book.get('light5').at
   c.go(l.x-1.4,-l.z-.8,.5).wait(.3)
   if(run.journal.completed!==5)throw Error('the last lantern stays dark')
}
export function terraces(c:Drifter){firstTerrace(c);dance(c);twinEyes(c);crown(c);peal(c);grandStair(c)}
export {crane,forecourt,landing,stone,tick}
