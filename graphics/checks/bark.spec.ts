import {describe,expect,it} from 'vitest'
import {balconies,balconyOf,gapSpot,hollow,inGap,seat,wayOf} from '../cherry/stage/heartwood'
import type {V} from '../src/math'
import {fresh} from './orchard'
import {flood,type Move} from './seek'

// The Hollow Trunk again: what is shut stays shut, for the most stubborn of
// players, too.
const been=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','sealLight','sealGlow','bloom','caps','farLight','beachLight','light2','sawTrunk','trunkLight']
const all=[...been,'rootDoor','paneNorth','windowWest','westLight','trunkWest','trunkEast','windowEast','crownDoor']
const up=(checkpoint:string,flags:string[],done=2)=>fresh(checkpoint,done,flags,3)
const label=(p:V)=>p.toArray().map(v=>v.toFixed(2)).join(' ')
const quick:Move[]=[[true,0,.25],[true,2,2],[true,3,2]]

describe('The bark and the shaft',()=>{
   it('has one way from balcony to balcony, and it runs round the back',()=>{
      const run=up('westLight',all.slice(0,-3)),east=balconyOf.get('balconyEast')!
      let short=99,best=''
      const far=(p:V)=>{const d=wayOf(p.x,-p.z,p.y);return d>108&&d<284}
      flood(run,inGap(balconies[0].gap,0,9.6,69.95),p=>p.y>60&&!hollow(p.x,-p.z,p.y)&&!far(p),p=>{
         const {out,side}=gapSpot(east.gap,p.x,-p.z)
         // High enough to clear the rail over there. How far is it still?
         if(p.y<east.y+.95||out<6)return
         const l=Math.hypot(Math.max(Math.abs(side)-east.half,0),Math.max(out-east.to,0))
         if(l<short){short=l;best=label(p)}
      },{grid:.55,turns:12,moves:quick})
      expect(short,best).toBeGreaterThan(1.6)
   },90000)
   it('has no way out while the amber holds, and no short cut past the honey',()=>{
      const run=up('trunkLight',[...been,'rootDoor'])
      let high=0,out=''
      flood(run,seat(70,6,54.75),p=>p.y>50,p=>{
         high=Math.max(high,p.y)
         if(p.y>52&&!hollow(p.x,-p.z,p.y,1.1))out=label(p)
      },{grid:.75,turns:10,moves:quick})
      expect(out).toBe('')
      // The sill of the window lies at 69.95.
      expect(high).toBeLessThan(69.8)
   },90000)
})
