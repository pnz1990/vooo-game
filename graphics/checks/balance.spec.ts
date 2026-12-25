import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {air,buffet} from '../cherry/actors/balance'
import {tick,type Orders} from '../cherry/game/run'
import {seat} from '../cherry/stage/heartwood'
import {fresh} from './orchard'

describe('On the wind',()=>{
   it.each([60,24])('he never hangs still, and never turns over, at %i pictures a second',fps=>{
      const run=fresh('trunkLight',2,['sling','cloudBell','pondBell','highBell','orchardGate','bloom','sawTrunk','rootDoor','paneNorth'],3),h=run.hero
      run.enemies.length=0
      h.set(seat(0,0,60),0);h.grounded=false
      let t=run.t,most=0,calm=0,longest=0,last=0
      const frame=()=>{for(let k=0;k<Math.round(120/fps);k++)run.step(neutral() as Orders);t+=Math.round(120/fps)*tick;buffet(run,t)}
      for(let i=0;i<fps*3;i++)frame()
      expect(run.trail.climb.borne).toBeGreaterThan(1)
      for(let i=0;i<fps*20;i++){
         frame()
         const tip=Math.hypot(air.x,air.z),fast=Math.hypot(air.vx,air.vz)
         expect(Number.isFinite(tip+fast+air.phase)).toBe(true)
         most=Math.max(most,tip);calm=fast<.06?calm+1/fps:0;longest=Math.max(longest,calm)
         expect(Math.abs(tip-last)).toBeLessThan(.3);last=tip
      }
      expect(most).toBeGreaterThan(.3);expect(most).toBeLessThan(.85)
      expect(longest).toBeLessThan(.4)
      // Back on his feet all of that is over.
      h.set(run.book.get('trunkLight').at.clone(),0)
      for(let i=0;i<fps*1.5;i++)frame()
      expect(air.on+air.shaft+Math.abs(air.x)+Math.abs(air.z)).toBeLessThan(.01)
   })
})
