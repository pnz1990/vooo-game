import {leaves} from '../banana/stage/gate'
import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {tick} from '../banana/game/run'
import {depot,domeAt,inDepot,loge,place,vents} from '../banana/stage/depot'
import {V,rng} from '../src/math'
import {enter,packer} from './packer'
import {roofer} from './roofer'
import type {Hand} from './foreman'

// Somebody who runs, jumps, glides, knocks and shoots at whatever he likes,
// for as long as he likes, and does not want to believe that it is shut.
function rage(h:Hand,seconds:number,seed:number,toward:()=>[number,number],look:(p:V)=>string|undefined){
   const r=rng(seed),{hero}=h.run
   for(let t=0;t<seconds;){
      const [x,n]=toward(),a=Math.atan2(x-hero.p.x,n+hero.p.z)+(r(0,1)>.3?r(-.7,.7):r(-3.1,3.1)),span=r(.2,1.6),dash=r(0,1)>.3,hold=r(0,1)>.2,shield=r(0,1)>.8,leap=r(0,1)>.35
      hero.immune=9;h.run.journal.hearts=3
      for(let k=0;k<span;k+=tick,t+=tick){
         const i=Math.round(k/tick);h.run.step({...neutral(),east:Math.sin(a),north:Math.cos(a),dash,hold,guard:shield,bonk:shield&&i%50===0,shoot:!shield&&i%70===3,jump:leap&&(i===0||i===34||i===70)} as never)
         const found=look(hero.p);if(found)return found+' at '+hero.p.toArray().map(v=>v.toFixed(1)).join()
      }
   }
}
const radius=(p:V)=>Math.hypot(p.x-depot.x,p.z+depot.n)
describe('the gates of the Shipping Hall',()=>{
   it.each([1,2,3])('lets nobody through while the gate is shut (%i)',seed=>{
      const h=roofer([109,4.5,12],'pendulum','shifted','roof')
      expect(rage(h,45,seed,()=>[125,depot.n],p=>p.x>113.5&&p.y<34&&Math.abs(p.z+depot.n)<9?'through the gate':undefined)).toBeUndefined()
   },40000)
   it('has a dome that nobody stands on, falls through or gets stuck on',()=>{
      const h=roofer([107,8,12],'pendulum','shifted','roof'),{hero}=h.run,home=hero.safe.clone();h.run.enemies.length=0
      for(let i=0;i<15;i++){
         const d=1+(i%5)*4.6,g=i*2.399;h.run.trail.reset();h.run.spill=undefined;h.run.journal.hearts=3
         hero.set(new V(depot.x+Math.sin(g)*d,domeAt(d)+3,-(depot.n+Math.cos(g)*d)),0);hero.grounded=false;hero.safe.copy(home)
         let inside=0;for(let t=0;t<9;t+=tick){h.run.step({...neutral(),hold:i%2===0,jump:i%2===0&&Math.round(t/tick)===8} as never);if(inDepot(hero.p.x,-hero.p.z,hero.p.y)&&hero.p.y<26)inside++}
         expect(inside,'fell in from '+d+' '+g).toBe(0)
         expect(hero.grounded&&radius(hero.p)<depot.r+2&&hero.p.y>depot.spring-1,'still up there from '+d+' '+g).toBe(false)
      }
   },20000)
   it.each([4,5])('lets nobody out of the fight, or up to the gallery before the wind blows (%i)',seed=>{
      const h=packer('gateOpen','metBanno','foughtBanno');enter(h);const b=h.run.jan
      const goals=[[112,depot.n],[150,16],[139,-14]] as [number,number][];let k=0
      expect(rage(h,60,seed,()=>goals[Math.floor(k++/9)%3],p=>b.high?undefined:p.x<leaves[1]?'out of the gate':p.y>loge.y-.5?'up on the gallery':radius(p)>depot.r+.3&&p.x>120?'through a wall':undefined)).toBeUndefined()
      expect(b.battling).toBe(true)
   },40000)
   it('goes on with as many cables as were left when somebody comes back',()=>{
      const h=packer('gateOpen','metBanno','foughtBanno');enter(h);const b=h.run.jan
      b.daze('wall',4);b.cut(b.plug());b.go_('wait',1);b.daze('wall',4);b.cut(b.plug());expect(b.hp).toBe(3)
      h.run.hero.immune=0;h.run.journal.hearts=1;h.run.hurt(b.p)
      for(let t=0;t<9&&(h.run.down>0||h.run.journal.hearts<1);t+=tick)h.run.step(neutral() as never)
      expect(h.run.journal.hearts).toBe(h.run.journal.maxHearts);expect(b.battling).toBe(false);h.wait(1)
      enter(h);expect(b.battling).toBe(true);expect(b.hp).toBe(3)
   })
   it('carries whoever holds the parasol up to the gallery, from every grate',()=>{
      for(const o of vents){
         const h=packer('gateOpen','metBanno','foughtBanno','mended','memory','container'),{hero}=h.run;hero.set(new V(o.x,depot.y+.02,-o.n),0);h.wait(.3)
         const g=Math.atan2(o.x-depot.x,o.n-depot.n),to=place(g,18.7);let up=false
         h.run.step({...neutral(),jump:true,hold:true} as never)
         for(let t=0;t<14&&!up;t+=tick){
            const high=hero.p.y>loge.y+1.2,d=Math.hypot(to.x-hero.p.x,to.n+hero.p.z)||1
            h.run.step({...neutral(),hold:true,jump:!h.run.glide.up&&!hero.grounded&&Math.round(t/tick)%30===0,east:high?(to.x-hero.p.x)/d:0,north:high?(to.n+hero.p.z)/d:0} as never)
            up=hero.grounded&&hero.p.y>loge.y-.1
         }
         expect(up,'from '+o.x.toFixed(0)+','+o.n.toFixed(0)+' '+hero.p.toArray().map(v=>v.toFixed(1))).toBe(true)
      }
   })
})
