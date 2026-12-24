import {expect} from 'vitest'
import {tick} from '../banana/game/run'
import {depot,place,vents} from '../banana/stage/depot'
import {orders} from '../banana/game/depot'
import type {Banno} from '../banana/game/banno'
import {jump,roofer,sail} from './roofer'
import type {Hand} from './foreman'

// Somebody who stands before the big gate and is going to win.
export const flags=['pendulum','shifted','roof','stayA','stayB','stayC','draft','tablet','whistle','light4','light5']
export function packer(...more:string[]){
   const h=roofer([107,8,12],...flags,...more)
   h.run.journal.completed=5;h.run.journal.checkpoint='light5';h.run.trail.reset();h.run.hero.immune=0;h.wait(.2)
   return h
}
export const hall=(h:Hand)=>h.run.trail.depot
export function enter(h:Hand){
   if(!h.run.journal.flags.has('gateOpen')){for(let k=0;k<400&&!h.run.trail.scene;k++)h.step();h.rest()}
   h.wait(3.2)
   expect(h.go(112,4.5)).toBe(true);expect(h.go(120,4.5)).toBe(true);expect(h.go(126,4.5)).toBe(true)
   h.rest();talk(h)
}
export const talk=(h:Hand)=>{for(let k=0;k<200&&!h.run.jan.story;k++)h.step();if(h.run.jan.story)h.run.jan.proceed();h.step()}
const off=(h:Hand,b:Banno)=>Math.hypot(h.run.hero.p.x-b.p.x,h.run.hero.p.z-b.p.z)
const polar=(h:Hand)=>{const p=h.run.hero.p;return {g:Math.atan2(p.x-depot.x,-p.z-depot.n),r:Math.hypot(p.x-depot.x,-p.z-depot.n)}}
// Run to the cable on his back, and cut it.
function slash(h:Hand,b:Banno,t0=b.hp){
   for(let t=0;t<6&&b.hp===t0&&b.dizzy;t+=tick){
      const q=b.plug(),{p}=h.run.hero,d=Math.hypot(q.x-p.x,q.z-p.z),dx=p.x-b.p.x,dz=p.z-b.p.z,front=dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw)
      // Round his side, not through him.
      const s=Math.sign(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw))||1,to=front>-.6?{x:b.p.x+Math.cos(b.yaw)*s*2.3-Math.sin(b.yaw)*.9,z:b.p.z-Math.sin(b.yaw)*s*2.3-Math.cos(b.yaw)*.9}:{x:q.x-Math.sin(b.yaw)*.5,z:q.z-Math.cos(b.yaw)*.5}
      h.step({...h.towards(to.x,-to.z),dash:true,hold:true,shoot:d<2.4&&Math.floor(t/tick)%36===0,look:Math.atan2(q.x-p.x,q.z-p.z)})
   }
}
// Off to the side as soon as he comes.
function dodge(h:Hand,b:Banno,o:{fists?:boolean}={}){
   const {hero}=h.run,p=hero.p,s=Math.sin(b.lane.yaw),c=Math.cos(b.lane.yaw),x=p.x-b.lane.from.x,z=p.z-b.lane.from.z,side=x*c-z*s
   if(o.fists){
      const f=b.fists.filter(f=>f.state==='out').sort((q,w)=>q.p.distanceTo(p)-w.p.distanceTo(p))[0],look=Math.atan2((f?.p.x??b.p.x)-p.x,(f?.p.z??b.p.z)-p.z)
      if(b.act==='fists'){h.step({guard:true,look});return}
   }
   const mark=hall(h).boxes.find(q=>(q.state==='mark'||q.state==='fall')&&Math.hypot(q.p.x-p.x,q.p.z-p.z)<1.7)
   if(mark){const l=Math.hypot(p.x-mark.p.x,p.z-mark.p.z)||1;h.step({east:(p.x-mark.p.x)/l,north:-(p.z-mark.p.z)/l,dash:true,hold:true});return}
   if(b.act==='charge'||b.act==='turn'&&b.f>.68||b.act==='notice'&&b.f>.6){
      const w=Math.abs(side)<3.4?Math.sign(side)||1:0
      // Not against the wall.
      const tx=p.x+c*w*3,tz=p.z-s*w*3
      h.step(w?{...h.towards(tx,-tz),dash:true,hold:true}:{});return
   }
   // Somewhere in the middle, a few steps away from him.
   const {r}=polar(h),d=off(h,b)
   if(d<5.4)h.step({east:(p.x-b.p.x)/d*.9,north:-(p.z-b.p.z)/d*.9,hold:true});else if(r>12)h.step({...h.towards(depot.x,depot.n),hold:true});else h.step()
}
export function round(h:Hand,patience=70){
   const b=h.run.jan,was=b.hp
   for(let t=0;t<patience&&b.hp===was;t+=tick){
      if(b.dizzy)slash(h,b,was);else dodge(h,b,{fists:was<=4})
   }
   expect(b.hp,`cable ${6-was} after ${Math.round(h.seconds)} s, ${b.act}, at ${h.where}, ${h.said.slice(-3)}`).toBe(was-1)
}
export function sneak(h:Hand,patience=90){
   const b=h.run.jan,was=b.hp
   for(let t=0;t<patience&&b.hp===was;t+=tick){
      if(b.act!=='search'){if(b.dizzy)slash(h,b,was);else dodge(h,b);continue}
      const q=b.plug(),{p}=h.run.hero,d=Math.hypot(q.x-p.x,q.z-p.z),mine=polar(h).g,his=Math.atan2(b.p.x-depot.x,-b.p.z-depot.n)
      // Behind him, in the direction he comes from, and then up close.
      if(d<2.3){h.step({shoot:true,look:Math.atan2(q.x-p.x,q.z-p.z)});h.step({},20);continue}
      const back=((mine-his)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI,o=back>0&&back<2?{x:q.x,n:-q.z}:place(mine+.5*(back<0?-1:1),14)
      h.step({...h.towards(o.x,o.n),dash:true,hold:true})
   }
   expect(b.hp,`in the dark, ${b.act}, at ${h.where}, ${h.said.slice(-3)}`).toBe(was-1)
}
export function fly(h:Hand){
   const b=h.run.jan,{hero}=h.run
   for(let k=0;k<4&&b.hp;k++){
      for(let t=0;t<8&&b.act!=='hang';t+=tick)h.step()
      const p=hero.p,o=[...vents].sort((a,c)=>Math.hypot(a.x-p.x,a.n+p.z)-Math.hypot(c.x-p.x,c.n+p.z))[0]
      expect(h.go(o.x,o.n,{patience:12,near:.7}),'to the grate from '+h.where).toBe(true)
      jump(h,o.x,o.n);sail(h,o.x,o.n,()=>hero.p.y>27.6,14)
      sail(h,b.p.x+.9,-b.p.z+.9,()=>hero.grounded,9)
      if(hero.p.y<b.p.y+1)continue
      for(let j=0;j<4&&b.hp;j++){h.step({shoot:true});h.wait(.4)}
   }
   expect(b.hp,'on top of him, '+h.where+h.said.slice(-3)).toBe(0)
}
export function deliver(h:Hand){
   const {hero}=h.run,d=hall(h)
   for(let t=0;t<170&&!h.run.trail.scene;t+=tick){
      const b=d.boxes.filter(q=>q.order!==undefined&&q.state==='lie').sort((a,c)=>a.p.distanceTo(hero.p)-c.p.distanceTo(hero.p))[0]
      if(!b){h.step();continue}
      const near=Math.hypot(b.p.x-hero.p.x,b.p.z-hero.p.z)
      if(near>1.7){h.step({...h.towards(b.p.x,-b.p.z),hold:true});continue}
      h.step({shoot:d.aligned(b)&&Math.floor(t/tick)%40===0})
   }
   for(const o of orders)expect(h.run.journal.flags.has(o.id),o.id).toBe(true)
}
