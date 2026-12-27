import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import type {Orders} from '../cherry/game/run'
import {mouth,terrace,vestibule} from '../cherry/stage/isles'
import {V} from '../src/math'
import {fresh} from './orchard'
import {flood} from './seek'

const still=()=>neutral() as Orders
describe('Holding the Orchard Gate shut',()=>{
   it('lets nobody past, however he jumps at it',()=>{
      const run=fresh('lampLight',0,['sling','sawGate'])
      let past:V|undefined
      const near=(p:V)=>Math.hypot(p.x-mouth.x,-p.z-mouth.n)<6.5&&p.y>terrace.y-2.6&&-p.z>-41
      const found=flood(run,new V(terrace.x,terrace.y,-terrace.n),near,p=>{if(Math.abs(p.x-mouth.x)<5&&-p.z>mouth.n+.3&&p.y<43)past??=p.clone()},{grid:.6,turns:10})
      expect(past?.toArray()).toBeUndefined()
      expect(run.journal.completed).toBe(0)
      expect(found.left).toBe(0)
      expect(found.patches).toBeGreaterThan(120)
   },900_000)
   it('opens for two bells and not for one',()=>{
      for(const bells of [['pondBell'],['highBell'],['pondBell','highBell']]){
         const run=fresh('pondLight',0,['sling'])
         for(const id of bells)run.trail.ring(run.book.get(id))
         expect(run.journal.flags.has('orchardGate')).toBe(bells.length===2)
      }
   })
   it('ends the released road at the curtain',()=>{
      const run=fresh('light1',1,['sling','pondBell','highBell'],1)
      let north=-99
      for(let i=0;i<120*6;i++){
         run.step({...still(),east:.4*Math.sin(i*.03),north:1,dash:true,jump:i%70===0||i%70===30,hold:i%70<50})
         north=Math.max(north,-run.hero.p.z)
      }
      expect(north).toBeLessThan(vestibule.to-1.2)
      expect(run.message).toContain('still asleep')
   })
})
