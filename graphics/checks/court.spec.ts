import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {scenes} from '../cherry/game/court'
import {phrases} from '../cherry/game/pitt'
import type {Orders} from '../cherry/game/run'
import {pillars} from '../cherry/stage/canopy'
import {about,angleOf,ball,carpet,carpetHalf,fenceTop,offCarpet,onBall,ring,roofAt,roofOver,tablet} from '../cherry/stage/court'
import {court,forecourt,threshold} from '../cherry/stage/terraces'
import {V} from '../src/math'
import {duel,highest,lastDance,openGate,walkUp} from './dancer'
import {Drifter} from './drifter'
import {fresh} from './orchard'
import {rise,xn} from './wings'

// Section six: ten notes, a carpet, a king with two heads, and a dance.
const up=(more:string[]=[],checkpoint='light5',completed=5)=>fresh(checkpoint,completed,[...highest,...more],6)
const still=()=>neutral() as Orders,at=(x:number,n:number,y:number)=>new V(x,y,-n)
const heard=['tablet','songGate'],begun=[...heard,'metPitt','foughtPitt'],won=[...begun,'king'],told=[...won,'memory'],healed=[...told,'container'],over=[...healed,'danced','home']
const floor=(a=.6,r=6)=>about(a,r,ball.y+.05)

describe('The King’s Court',()=>{
   it('can be played from the last lantern to the end of the level',()=>{
      const run=up(),c=new Drifter(run),max=run.journal.maxHearts
      openGate(c);walkUp(c)
      const {took}=duel(c,{slow:.25})
      expect(took).toBeGreaterThan(25)
      lastDance(c)
      expect([...run.journal.flags]).toEqual(expect.arrayContaining(over))
      expect(run.journal.checkpoint).toBe('court')
      expect(run.journal.maxHearts).toBe(max+1)
      expect(run.journal.hearts).toBe(max+1)
      expect(run.falls).toBe(0)
      // The sun is just going down when the picture stands still.
      const hour=(9+run.journal.clock/30)%24
      expect(hour).toBeGreaterThan(17.6);expect(hour).toBeLessThan(18.6)
      expect(run.t).toBeGreaterThan(70)
   },30000)
   it('lets somebody with three hearts win, with pebbles or with the shield',()=>{
      for(const style of ['pebble','shield'] as const)for(const slow of [.2,.4]){
         const run=up(begun),c=new Drifter(run)
         run.journal.hearts=3
         run.hero.set(floor(),0)
         const r=duel(c,{slow,style,limit:110})
         expect(run.jan.awake,style).toBe(true)
         expect(run.journal.hearts,style+' '+slow).toBeGreaterThan(0)
         expect(run.falls,style).toBe(0)
         expect(r.took,style).toBeGreaterThan(20)
         if(style==='shield')expect(r.bonks).toBeGreaterThan(0)
      }
   },40000)
   it('hurts whoever just stands there, and starts again from the lantern',()=>{
      const run=up(begun),h=run.hero
      run.journal.hearts=3;h.set(floor(),0)
      let hits=0,was=3,first=0,last=0
      for(let i=0;i<120*90&&run.down<=0;i++){
         run.step(still())
         const now=run.journal.hearts
         if(now<was){hits++;first||=run.t;expect(was-now).toBe(1);if(last)expect(run.t-last).toBeGreaterThan(1);last=run.t}
         was=now
      }
      expect(hits).toBe(3)
      // He has had time to see what is coming before the first blow.
      expect(first).toBeGreaterThan(1.4)
      for(let i=0;i<120*6;i++)run.step(still())
      expect(run.journal.hearts).toBe(run.journal.maxHearts)
      expect(h.grounded).toBe(true)
      expect(run.jan.hp).toBe(phrases)
      // Talking and arriving are not repeated: up the carpet, and on it goes.
      const c=new Drifter(run)
      walkUp(c)
      expect(run.jan.battling).toBe(true)
      duel(c,{limit:110})
   },30000)
   it('goes on from every half-done save',()=>{
      const from=(list:string[],checkpoint:string,play:(c:Drifter)=>void)=>{
         const run=up(list,checkpoint),c=new Drifter(run),label=list.at(-1)??'the lantern'
         c.wait(.5)
         expect(run.hero.grounded&&run.falls===0,label).toBe(true)
         expect(run.floor.haven(run.hero.p,new V()),label).toBe(true)
         expect(run.objective().hint,label).toBeTruthy()
         try{play(c)}catch(e){throw Error(label+': '+e)}
         expect(run.falls,label).toBe(0)
         expect([...run.journal.flags],label).toEqual(expect.arrayContaining(over))
         expect(run.journal.checkpoint,label).toBe('court')
      }
      const climb=(c:Drifter)=>{const {run}=c;for(let s=0;s<carpet.length;s+=1.4){const p=carpet.at(s);c.go(p.x,-p.z,.6)}c.go(...xn(floor(.6,6)),.6);expect(run.falls).toBe(0)}
      const rest=(c:Drifter)=>{walkUp(c);duel(c);lastDance(c)}
      from([],'light5',c=>{openGate(c);rest(c)})
      from(['tablet'],'light5',c=>{c.go(threshold.x,threshold.n-1.5,.4);c.run.remember(true);c.until(()=>!c.run.trail.scene,12);rest(c)})
      from(heard,'light5',rest)
      from([...heard,'metPitt'],'light5',rest)
      from(begun,'light5',rest)
      from(won,'light5',c=>{climb(c);lastDance(c)})
      const dance=(c:Drifter)=>{climb(c);c.go(c.run.jan.gift.x,-c.run.jan.gift.z,.5,8).wait(.1);for(const o of ring)c.go(o.at.x,-o.at.z,.5,8);c.until(()=>c.run.showEnd,24)}
      from(told,'light5',dance);from(healed,'light5',dance)
   },60000)
   it('says where to go next, in every corner of it',()=>{
      const spots:[string,V][]=[['lantern',at(121,32,forecourt.y+.3)],['tablet',at(tablet.x+1.4,tablet.n-1,forecourt.y+.3)],['gate',at(threshold.x,threshold.n-1.4,forecourt.y+.3)],['carpet',carpet.at(6).clone().add(new V(0,.1,0))],
         ['lawn',at(...xn(about(3,9.4,0)),ball.y+.1)],['floor',floor()],['roof',about(2,5,roofAt(...xn(about(2,5,0)))+.1)],['air',at(110,30,176)],['far below',at(-60,-74,38)]]
      const steps=[[],['tablet'],heard,begun,won,told,healed,over]
      for(const list of steps)for(const [name,p] of spots){
         const run=up(list),label=name+' after '+(list.at(-1)??'nothing')
         run.hero.set(p,0)
         const o=run.objective()
         expect(o.hint,label).toBeTruthy()
         expect(Number.isFinite(o.at.x+o.at.y+o.at.z),label).toBe(true)
      }
   })
   it('opens for the whole waltz, and for nothing else',()=>{
      const tries=(list:string[],x:number,n:number,limit=6)=>{
         const run=fresh('light5',limit===6?5:4,[...highest.filter(f=>limit===6||f!=='light5'),...list],limit),c=new Drifter(run)
         run.hero.set(at(x,n,forecourt.y+.3),0);c.wait(.3)
         return {run,c}
      }
      // Knocking does not help, and a tune nobody has taught him neither.
      let o=tries([],threshold.x,threshold.n-1.5)
      o.c.interact().wait(1);o.run.remember(true);o.c.wait(1)
      expect(o.run.journal.flags.has('songGate')).toBe(false)
      // Too far away to be heard, or before the last lantern burns.
      o=tries(['tablet'],threshold.x,threshold.n-1.5,5)
      expect(o.run.jan.inTune).toBe(false)
      o=tries(['tablet'],threshold.x+1,threshold.n-9.4)
      expect(o.run.jan.inTune).toBe(false)
      o=tries(['tablet'],threshold.x,threshold.n-1.5)
      o.run.remember(true)
      expect(o.run.trail.scene?.id).toBe('unroll')
      o.c.until(()=>!o.run.trail.scene,12)
      expect(o.run.journal.flags.has('songGate')).toBe(true)
   })
   it('rolls out a carpet that carries him all the way',()=>{
      const run=up(heard),c=new Drifter(run)
      c.wait(4)
      for(const side of [0,-.8,.8]){
         run.hero.set(at(threshold.x,threshold.n-1,forecourt.y+.3),0)
         for(let s=.6;s<carpet.length-.4;s+=1){
            const p=carpet.at(s),q=carpet.at(Math.min(carpet.length,s+.1)),dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1
            c.go(p.x-dz/l*side,-(p.z+dx/l*side),.4)
            const h=run.hero.p,off=offCarpet(h.x,-h.z)
            if(off<carpetHalf&&s>2&&s<carpet.length-2)expect(Math.abs(h.y-carpet.at(carpet.near(h.x,-h.z).station).y),'at '+s).toBeLessThan(.12)
            if(run.trail.scene||run.jan.phase!=='alone')break
         }
         expect(run.falls).toBe(0)
      }
      // While the gate is shut there is nothing there to stand on.
      const shut=up(['tablet']),p=carpet.at(carpet.length*.5)
      expect(shut.floor.surface(p.x,p.z,p.y+.4)).toBeLessThan(p.y-3)
   },15000)
   it('keeps whoever is thrown about on the island',()=>{
      // Thrown against the cord from every side, he stays inside of it.
      for(let k=0;k<24;k++){
         const run=up(over),h=run.hero,a=k*Math.PI/12
         h.set(about(a,7.6,ball.y+.3),0)
         for(let i=0;i<30;i++)run.step(still())
         h.push.set(Math.cos(a)*5.4,0,-Math.sin(a)*5.4)
         for(let i=0;i<150;i++)run.step(still())
         expect(run.falls,'at '+Math.round(a*57.3)).toBe(0)
         expect(run.spill,'at '+Math.round(a*57.3)).toBeFalsy()
         expect(h.p.y,'at '+Math.round(a*57.3)).toBeGreaterThan(court.y-1.4)
      }
      expect(fenceTop).toBeLessThan(1.31)
   },20000)
   it('puts him back on the court after a fall, and the duel waits for him',()=>{
      const run=up(begun),h=run.hero,c=new Drifter(run)
      h.set(floor(),0);c.wait(.4)
      expect(run.jan.battling).toBe(true)
      run.jan.hp=2
      h.set(at(court.x-22,court.n+8,court.y-1),0);h.safe.copy(floor(.8,7))
      for(let i=0;i<120*10&&!run.spill;i++)run.step(still())
      expect(run.spill).toBeTruthy()
      for(let i=0;i<120*4;i++)run.step(still())
      expect(h.grounded&&Math.abs(h.p.y-ball.y)<.6).toBe(true)
      expect(run.jan.hp).toBe(2)
      expect(run.jan.battling).toBe(true)
   },15000)
   it('dances only from blossom to blossom, and leads him towards the evening',()=>{
      const run=up(healed),c=new Drifter(run),q=run.trail.court
      // Out of turn nothing happens.
      run.hero.set(ring[4].at.clone().add(new V(0,.05,0)),0);c.wait(.4)
      expect(q.row).toBe(0)
      const before=run.journal.clock
      for(const [i,o] of ring.entries()){
         c.go(o.at.x,-o.at.z,.5,8)
         expect(q.row).toBe(i+1)
         // The king is on the way to the other side of the pole.
         if(i<ring.length-1){c.wait(1.2);const a=angleOf(run.jan.p)-angleOf(run.hero.p);expect(Math.cos(a),'note '+i).toBeLessThan(-.5)}
      }
      expect(run.journal.clock-before).toBeGreaterThan(60)
      expect(run.trail.scene?.id).toBe('finale')
      const seen=run.trail.scene!
      c.until(()=>run.showEnd,scenes.finale.span+3)
      expect(seen.age).toBeGreaterThanOrEqual(seen.span)
      expect(onBall(run.hero.p.x,-run.hero.p.z)).toBe(true)
   },15000)
   it('has a last star on its roof, and a wind that goes there',()=>{
      const run=up(over,'court'),c=new Drifter(run),star=run.book.get('starRoof').at
      c.wait(.5)
      expect(run.hero.grounded).toBe(true)
      expect(run.jan.phase).toBe('friend')
      rise(c,pillars.find(o=>o.id==='courtWell')!,roofAt(court.x+7,court.n)+3)
      c.until(()=>run.hero.grounded&&roofOver(run.hero.p.x,-run.hero.p.z,run.hero.p.y),14,()=>{const o=still(),p=run.hero.p,d=Math.hypot(star.x-p.x,star.z-p.z);o.east=(star.x-p.x)/d;o.north=(p.z-star.z)/d;return o})
      c.go(star.x,-star.z,.7,12)
      c.wait(.4)
      expect(run.journal.inventory).toContain('star3')
      expect(run.falls).toBe(0)
   },15000)
   it('has nothing on it that cannot be reached',()=>{
      const run=up(over,'court'),{floor:f,book}=run,contact=f.contact!,lost:string[]=[]
      for(const o of book.items){
         if(o.area!==5||roofOver(o.at.x,-o.at.z,o.at.y))continue
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r,y=f.surface(x,z,o.at.y+.6)
            if(o.at.y-y<2.2&&contact.penetration(new V(x,y+.03,z))<.06)near=true
         }
         if(!near)lost.push(o.id)
      }
      expect(lost).toEqual([])
   })
})
