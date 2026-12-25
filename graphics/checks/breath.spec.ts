import {expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {begin} from './foreman'
import {fresh as cherry} from './orchard'
import {fresh as volcano} from './peak'
import {village,Villager} from './villager'

// In the moment after the last heart he can still open the pause page and go
// back to the last lantern, or let the leaf carry him off.
it('nobody goes on without a heart, whichever way he comes back',()=>{
   const runs={berry:new Villager(village(),{version:1,completed:1,checkpoint:'light1',flags:['awake']}).run,volcano:volcano('light1',1),cherry:cherry('light1',1),banana:begin('parasol').run}
   for(const [name,run] of Object.entries(runs)){
      const {hero:h,journal:j}=run
      for(const fall of [false,true]){
         for(let i=0;i<240;i++)run.step(neutral())
         j.hearts=1;h.immune=0
         run.hurt(h.p.clone(),fall)
         expect(j.hearts,name).toBe(0)
         for(let i=0;i<30;i++)run.step(neutral())
         run.reset()
         expect(j.hearts,name).toBe(j.maxHearts)
         for(let i=0;i<240;i++)run.step(neutral())
         expect(run.down<=0&&!run.spill,name).toBe(true)
         expect(j.hearts,name).toBe(j.maxHearts)
      }
   }
},30000)
