import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {centre,dangerRadius} from '../cherry/game/pitt'
import {carpet,ring,tablet} from '../cherry/stage/court'
import {threshold} from '../cherry/stage/terraces'
import type {Drifter} from './drifter'
import {higher} from './waltz'

// Section six: ten notes, a carpet, a king with two heads, and a dance.
export const highest=[...higher,'stepsLight','sawTwin','crane','flown','bellLight','grandStair','trunkLight','westLight','light3','light4','light5']
const flat=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z)
export function openGate(c:Drifter){
   const {run}=c
   c.go(tablet.x+1.3,tablet.n-.8,.4)
   c.until(()=>run.near?.id==='tablet',2).interact()
   if(!run.journal.flags.has('tablet')||!run.teaching)throw Error('the tablet says nothing')
   run.teaching=false
   c.go(threshold.x,threshold.n-1.5,.4)
   if(!run.jan.inTune)throw Error('the gate does not listen')
   run.remember(true)
   c.until(()=>!run.trail.scene,12)
   if(!run.journal.flags.has('songGate'))throw Error('the gate stays shut')
}
export function walkUp(c:Drifter){
   const {run}=c
   c.go(threshold.x,threshold.n+.8,.4)
   for(let s=1;s<carpet.length;s+=1.4){if(run.trail.scene||run.jan.phase!=='alone')break;const p=carpet.at(s);c.go(p.x,-p.z,.6)}
   c.until(()=>run.jan.phase!=='alone',4,()=>{const o=neutral(),p=run.jan.p,d=flat(c.p,p);o.east=(p.x-c.p.x)/d;o.north=(c.p.z-p.z)/d;return o})
   c.until(()=>!run.trail.scene,14)
   if(run.jan.story)run.jan.proceed()
}
// A player who knows the rules, sees everything `slow` seconds late, and
// looks for the best way out a few times a second.
export class Fencer{
   shots=0;bonks=0
   private seen:{t:number;state:string}={t:0,state:''}
   private jumped=-9
   private bonked=-9
   private think=0
   private plan={x:0,z:0,dash:false}
   constructor(readonly c:Drifter,readonly slow=.22,readonly style:'pebble'|'shield'='pebble'){}
   // How dangerous is it to be at (x,z) in `ahead` seconds?
   private danger(x:number,z:number,ahead:number){
      const {run}=this.c,k=run.jan,p={x,z},r=flat(p,centre)
      let bad=Math.max(0,r-7.3)*6
      const near=(q:{x:number;z:number},far:number,w:number)=>{const d=flat(p,q);if(d<far)bad+=w*(1.2+(far-d)/far)}
      if(k.phase!=='fight')return bad
      const f=k.f+ahead/k.bar
      if(k.figure==='crouch'||k.figure==='leap')near(k.target,dangerRadius+.45,k.figure==='leap'?9:4)
      for(const b of k.bombs)if(b.state==='lie'||b.state==='fly')near(b.state==='fly'?b.to:b.p,1.5+.35,b.state==='lie'?4+4*b.age:1.5)
      for(const [turn,q] of [[k.turn,f],[k.next?.turn,f-1]] as const){
         if(!turn||q<-.55)continue
         // The whole way he will sweep, and most of all where he will be.
         const e=q<0?0:Math.max(0,Math.min(1,(q-.04)/.62)),s=e*e*(3-2*e)
         if(q<.68){
            for(let i=0;i<=5;i++){const a=turn.a0+turn.dir*turn.sweep*(s+(1-s)*i/5);near({x:turn.at.x+Math.sin(a)*2,z:turn.at.z+Math.cos(a)*2},1.05,i===0?9:3.4)}
         }
         near(turn.at,.9,1)
      }
      for(const o of k.heads)near(o.p,.95,1)
      return bad
   }
   order():Orders{
      const {run}=this.c,{jan:k,hero:h}=run,o=neutral() as Orders,d=flat(h.p,k.p)
      const state=k.phase+k.figure+(k.next?.figure??'')+k.hp
      if(state!==this.seen.state)this.seen={t:run.t,state}
      const awake=run.t-this.seen.t>this.slow
      const go=(x:number,z:number,dash=false)=>{const l=Math.hypot(x,z);if(l<.05)return;o.east=x/l;o.north=-z/l;o.dash=dash},to=(p:{x:number;z:number},dash=false)=>go(p.x-h.p.x,p.z-h.p.z,dash)
      o.look=Math.atan2(k.crown.p.x-h.p.x,h.p.z-k.crown.p.z)
      o.hold=!h.grounded&&h.v.y>0
      if(k.phase==='loose'){
         if(!awake)return o
         const near=flat(k.heads[0].p,h.p)<flat(k.heads[1].p,h.p)?k.heads[0]:k.heads[1]
         to(near.p,d>2.4)
         if(h.grounded&&d<2.1){o.jump=true;this.jumped=run.t}
         else if(!h.grounded&&h.hops<2&&h.v.y<1&&h.p.y<k.p.y+1.7&&run.t-this.jumped>.2){o.jump=true;this.jumped=run.t}
         return o
      }
      if(k.phase!=='fight'){if(k.drop.alive)to(k.drop.p);return o}
      // The shock on the floor.
      const age=run.t-k.wave,wave=.9+5.2*age,far=flat(h.p,k.quake)
      if(age>0&&age<1.2&&h.grounded&&far>wave-.1&&far-wave<1.1){o.jump=true;return o}
      if(awake&&run.trail.aim?.id==='crown'&&(k.hp>2||k.dizzy)&&h.grounded){o.shoot=true;this.shots++;return o}
      const swing=k.turn&&k.heads[1-k.turn.pivot]
      if(this.style==='shield'&&k.hp<3&&swing&&k.f>.06&&k.f<.66&&flat(swing.p,h.p)<1.7&&run.t-this.bonked>.6){to(swing.p);o.guard=o.bonk=true;this.bonked=run.t;this.bonks++;return o}
      const bomb=k.bombs.filter(b=>b.state==='lie').sort((a,b)=>flat(a.p,h.p)-flat(b.p,h.p))[0]
      if(bomb&&this.style==='shield'&&bomb.age<.75){
         const x=bomb.p.x-k.p.x,z=bomb.p.z-k.p.z,l=Math.hypot(x,z),bx=bomb.p.x+x/l*.95,bz=bomb.p.z+z/l*.95
         if(Math.hypot(bx-h.p.x,bz-h.p.z)>.35)go(bx-h.p.x,bz-h.p.z,true)
         else{to(bomb.p);if(run.t-this.bonked>.6){o.guard=o.bonk=true;this.bonked=run.t;this.bonks++}}
         return o
      }
      if(this.style==='shield'&&k.hp<3&&k.turn&&k.f>.7&&k.next?.turn&&awake){to(k.next.turn.end);return o}
      if(run.t>=this.think){
         this.think=run.t+.12
         let best=Infinity
         for(let i=-1;i<16;i++)for(const v of i<0?[0]:[4,6.4]){
            const a=i*Math.PI/8,x=Math.sin(a)*v,z=Math.cos(a)*v
            let cost=0
            for(const q of [.15,.35,.6,.9])cost+=this.danger(h.p.x+x*Math.min(q,.62),h.p.z+z*Math.min(q,.62),q)
            const ex=h.p.x+x*.6,ez=h.p.z+z*.6,r=Math.hypot(ex-k.p.x,ez-k.p.z)
            cost+=Math.abs(r-4.2)*.25+(i<0?0:.15)+(v>5?.2:0)+(k.drop.alive?Math.hypot(ex-k.drop.p.x,ez-k.drop.p.z)*.4:0)
            if(cost<best){best=cost;this.plan={x,z,dash:v>5}}
         }
      }
      if(awake||this.plan.dash)go(this.plan.x,this.plan.z,this.plan.dash)
      return o
   }
}
export function duel(c:Drifter,{slow=.22,style='pebble' as 'pebble'|'shield',limit=240,each=()=>{}}={}){
   const {run}=c,f=new Fencer(c,slow,style),start=run.t
   for(let i=0;i<limit/tick&&!run.jan.awake;i++){c.beat(f.order());each()}
   if(!run.jan.awake)throw Error('still '+run.jan.hp+' phrases to go')
   return {took:run.t-start,shots:f.shots,bonks:f.bonks}
}
export function lastDance(c:Drifter){
   const {run}=c,{court}=run.trail
   c.until(()=>!!run.jan.story,8);run.jan.proceed()
   c.go(run.jan.gift.x,-run.jan.gift.z,.5,8).wait(.1)
   if(!run.journal.flags.has('container'))throw Error('no heart container')
   for(const o of ring.slice(court.row))c.go(o.at.x,-o.at.z,.5,8)
   if(!run.journal.flags.has('danced'))throw Error('danced only '+court.row+' notes')
   c.until(()=>run.showEnd,24)
}
