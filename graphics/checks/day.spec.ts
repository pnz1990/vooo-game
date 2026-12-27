import {describe,it,expect} from 'vitest'
import {clockText,hourAt,islandLook,renderScale,secondsPerHour} from '../berry/game/day'
import {Journal} from '../src/gameplay/journal'
import {fresh} from '../src/state'
import {lights,setLight} from '../src/render/field'

describe('The island sky',()=>{
   it('keeps time over a save, midnight and a whole day',()=>{
      expect(secondsPerHour).toBe(30)
      const j=new Journal()
      j.clock=135.625
      const then=hourAt(j.clock)
      const restored=new Journal(JSON.parse(JSON.stringify(j.snapshot())))
      expect(hourAt(restored.clock)).toBeCloseTo(then)
      expect(hourAt(restored.clock+30)).toBeCloseTo(then+1)
      expect(hourAt(restored.clock+60)).toBeCloseTo(then-22)
      expect(hourAt(j.clock+720)).toBeCloseTo(then)
      expect(clockText(0)).toBe('12:00 am')
      expect(clockText(12.25)).toBe('12:15 pm')
   })
   it('keeps orbital and key light directions continuous at the date boundary',()=>{
      const f=lights(),a=fresh()
      setLight(f,{...a,hour:23.99999},1,true)
      const sun=f.sun.value.clone(),key=f.keyLight.value.clone()
      setLight(f,{...a,hour:0},1,true)
      expect(f.sun.value.distanceTo(sun)).toBeLessThan(.00001)
      expect(f.keyLight.value.distanceTo(key)).toBeLessThan(.00001)
      expect(f.day.value).toBe(0)
      setLight(f,{...a,hour:12},1,true)
      expect(f.day.value).toBe(1)
   })
   it('uses the chosen lab settings and allows a fixed high resolution',()=>{
      expect(islandLook).toMatchObject({wind:.2,glow:1,scale:1.25})
      expect(renderScale(0,.6)).toBe(.6)
      expect(renderScale(1,.5)).toBe(islandLook.scale)
   })
})
