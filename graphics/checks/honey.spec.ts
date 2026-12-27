import {describe,expect,it} from 'vitest'
import {hollow,seat} from '../cherry/stage/heartwood'
import type {V} from '../src/math'
import {fresh} from './orchard'
import {flood,type Move} from './seek'

// Up the shelves and the loose bark to the honey, but not past it.
const been=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','sealLight','sealGlow','bloom','caps','farLight','beachLight','light2','sawTrunk','trunkLight']
const label=(p:V)=>p.toArray().map(v=>v.toFixed(2)).join(' ')
const quick:Move[]=[[true,0,.25],[true,2,2],[true,3,2]]

describe('The bark and the shaft',()=>{
   it('has no way out while the amber holds, and no short cut past the honey',()=>{
      const run=fresh('trunkLight',2,[...been,'rootDoor'],3)
      let high=0,out=''
      flood(run,seat(70,6,54.75),p=>p.y>50,p=>{
         high=Math.max(high,p.y)
         if(p.y>52&&!hollow(p.x,-p.z,p.y,1.1))out=label(p)
      },{grid:.75,turns:10,moves:quick})
      expect(out).toBe('')
      // The sill of the window lies at 69.95.
      expect(high).toBeLessThan(69.8)
      // And the shelves and flakes on the way up do hold him.
      expect(high).toBeGreaterThan(65)
   },900_000)
})
