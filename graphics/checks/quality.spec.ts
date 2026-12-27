import {describe,test,expect,vi} from 'vitest'
import {FrameBudget,paintedAt,settledOn,wonted} from '../src/render/quality'
import {islandLook,renderScale} from '../src/render/style'

const whole=islandLook.scale

function drive(q:FrameBudget,hz:number,n:number){
   let changes=0
   for(let i=0;i<n;i++)if(q.sample(1/hz))changes++
   return changes
}

describe('Frame pacing',()=>{
   test('begins where this device ended the last time, and lower on a phone it has never seen',()=>{
      const kept=new Map<string,string>()
      vi.stubGlobal('localStorage',{getItem:(k:string)=>kept.get(k)??null,setItem:(k:string,v:string)=>{kept.set(k,v)}})
      expect(wonted(false)).toBe(whole);expect(wonted(true)).toBe(.67)
      settledOn(.6000001)
      expect(wonted(false)).toBe(.6);expect(wonted(true)).toBe(.6)
      for(const odd of ['7','-1','much','']){kept.set('vooo.sharp.v1',odd);expect(wonted(false)).toBe(whole)}
      vi.stubGlobal('localStorage',{getItem(){throw Error('private')},setItem(){throw Error('private')}})
      settledOn(.7);expect(wonted(false)).toBe(whole)
      vi.unstubAllGlobals()
   })
   test('a phone always gets the light picture, or less if it cannot keep up',()=>{
      const light=renderScale(3,1)
      for(const chosen of [0,1,2,3])expect(paintedAt(chosen,whole,true)).toBe(light)
      expect(paintedAt(1,.55,true)).toBe(.55);expect(paintedAt(0,.8,false)).toBe(.8);expect(paintedAt(1,.8,false)).toBe(whole)
      const q=new FrameBudget(.5,light)
      drive(q,60,60*60);expect(q.scale).toBeCloseTo(light,1);expect(q.scale).toBeLessThanOrEqual(light)
   })
   test('a small screen that keeps up gets all of it in the end',()=>{
      const q=new FrameBudget(.75)
      drive(q,60,60*60);expect(q.scale).toBe(whole)
   })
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
         expect(renderScale(2,q.scale)).toBe(1)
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
