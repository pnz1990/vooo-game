import {describe,test,expect} from 'vitest'
import {FrameBudget} from '../src/render/quality'
import {islandLook,renderScale} from '../src/render/style'

const whole=islandLook.scale

function drive(q:FrameBudget,hz:number,n:number){
   let changes=0
   for(let i=0;i<n;i++)if(q.sample(1/hz))changes++
   return changes
}

describe('Frame pacing',()=>{
   test('keeps the requested detail at 60, 120 and 144 Hz',()=>{
      for(const hz of [60,120,144]){
         const q=new FrameBudget()
         expect(drive(q,hz,hz*15)).toBe(0)
         expect(q.scale).toBe(whole)
      }
   })
   test('ignores a single compile and skips the resume interval',()=>{
      const q=new FrameBudget()
      for(let i=0;i<450;i++)q.sample(i===64?1.68:1/60+Math.sin(i)*.00042)
      q.resume()
      q.sample(21)
      q.sample(NaN)
      q.sample(0)
      expect(drive(q,60,240)).toBe(0)
      expect(q.scale).toBe(whole)
   })
   test('persistent stalls lower auto within six frames, even below one fps',()=>{
      for(const hz of [30,15,5,.61]){
         const q=new FrameBudget()
         expect(drive(q,hz,6)).toBe(1)
         expect(q.scale).toBeLessThan(whole*.95)
         drive(q,hz,96)
         expect(q.scale).toBe(.5)
         // Who has chosen for himself gets what he has chosen.
         expect(renderScale(1,q.scale)).toBe(whole)
         expect(renderScale(2,q.scale)).toBe(.67)
      }
   })
   test('responds to repeated misses, recovers slowly and backs off after a failed trial',()=>{
      const q=new FrameBudget()
      for(let frame=0;frame<38;frame++)q.sample(frame%7===5?1/30:1/60)
      const limited=q.scale
      expect(limited).toBeLessThan(whole)
      expect(drive(q,60,180)).toBe(0)
      expect(drive(q,60,82)).toBe(1)
      expect(q.scale).toBeGreaterThan(limited)
      drive(q,30,10)
      expect(drive(q,60,600)).toBe(0)
      expect(q.scale).toBeLessThanOrEqual(limited)
      expect(drive(q,60,190)).toBeGreaterThan(0)
   })
})
