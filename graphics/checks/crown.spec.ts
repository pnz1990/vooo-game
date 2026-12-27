import {describe,expect,it} from 'vitest'
import {aloft,crown,hollow,seat} from '../cherry/stage/heartwood'
import {V} from '../src/math'
import {fresh} from './orchard'
import {flood,type Move} from './seek'

const been=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','sealLight','sealGlow','bloom','caps','farLight','beachLight','light2','sawTrunk','trunkLight']
const all=[...been,'rootDoor','paneNorth','windowWest','westLight','trunkWest','trunkEast','windowEast','crownDoor']
const up=(checkpoint:string,flags:string[],done=2)=>fresh(checkpoint,done,flags,3)
const label=(p:V)=>p.toArray().map(v=>v.toFixed(2)).join(' ')
const quick:Move[]=[[true,0,.25],[true,2,2],[true,3,2]]

describe('The door in the crown, and the deck above it',()=>{
   it('stays shut from below until both bells have rung',()=>{
      const run=up('trunkLight',[...been,'rootDoor','paneNorth','windowWest','windowEast','trunkWest'])
      let high=0
      flood(run,seat(176,6.4,79.5),p=>p.y>72&&hollow(p.x,-p.z,Math.min(p.y,crown.y),1.4),p=>{high=Math.max(high,p.y)},{grid:.8,turns:10,moves:quick})
      expect(high).toBeGreaterThan(79)
      expect(high).toBeLessThan(crown.y-1.2)
   },900_000)
   it('lets nobody off the deck but down the way he came',()=>{
      const run=up('light3',[...all,'light3'],3)
      let away='',high=0
      const g=flood(run,new V(aloft.x-.4,aloft.y,-(aloft.n-4.4)),p=>p.y>94,p=>{
         high=Math.max(high,p.y)
         if(p.y>aloft.y-.4&&(Math.abs(p.x-aloft.x)>aloft.w+.02||Math.abs(-p.z-aloft.n)>aloft.d+.02))away=label(p)
      },{grid:.7,turns:12,moves:quick})
      expect(g.patches).toBeGreaterThan(60)
      expect(away).toBe('')
      expect(high).toBeLessThan(aloft.y+4)
   },900_000)
})
