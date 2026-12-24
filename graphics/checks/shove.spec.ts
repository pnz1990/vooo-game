import {beforeAll,expect,it,vi} from 'vitest'
import {V} from '../src/math'
import {Vooo} from '../src/cast/vooo'
import {Gait} from '../src/motion/gait'
import {Floor} from '../volcano/game/floor'
import {Journal} from '../volcano/game/journal'
import {Run} from '../volcano/game/run'
import {book,solids} from './peak'
import {neutral} from '../src/gameplay/player'

const tick=1/120
beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
it('lays both hands on the big stone, leans into it, sets his feet behind him, and lets go again',()=>{
   const run=new Run(new Floor(book,solids),new Journal()),model=new Vooo({wind:{value:.5}}),gait=new Gait(model,run),{hero:h}=run,r=model.rig
   const stone=run.trail.stones[0],line=stone.line;stone.set(.4)
   const from=stone.p.clone().addScaledVector(line,-1.3);from.y=run.floor.surface(from.x,from.z,from.y+1)
   h.set(from,Math.atan2(line.x,line.z));gait.reset(h)
   const palm=(i:number)=>r.limbs[i].hand.localToWorld(new V(0,-.05,0)),pose=()=>{gait.pose(h,run.t,tick);model.node.position.copy(h.p);model.node.rotation.y=h.yaw;model.node.updateMatrixWorld(true)}
   // Before he gets there his arms hang.
   pose();expect(h.shove).toBeUndefined();expect(r.heave).toBe(0)
   const go={...neutral(),east:line.x,north:-line.z};let through=-Infinity,off=0,seen=0,head=0
   for(let i=0;i<170;i++){
      run.step(go);pose()
      if(!h.shove||r.heave<.98)continue
      seen++
      for(const k of [0,1]){
         const p=palm(k),gap=Math.hypot(p.x-stone.p.x,p.z-stone.p.z)-.70
         through=Math.max(through,-gap);off=Math.max(off,gap);expect(p.y-h.p.y).toBeGreaterThan(.6)
      }
      const brow=r.head.getWorldPosition(new V()).sub(h.p),feet=r.limbs.map(l=>l.ankle.getWorldPosition(new V()).sub(h.p).dot(line))
      head=Math.max(head,brow.dot(line));expect(brow.dot(line)-(feet[0]+feet[1])/2).toBeGreaterThan(.2)
   }
   expect(seen).toBeGreaterThan(40);expect(stone.along).toBeGreaterThan(.9)
   // On it, neither in it nor in the air before it, and his face not in it.
   expect(through).toBeLessThan(.09);expect(off).toBeLessThan(.12);expect(head).toBeLessThan(.2)
   for(let i=0;i<90;i++){run.step(neutral());pose()}
   expect(h.shove).toBeUndefined();expect(r.heave).toBe(0)
})
