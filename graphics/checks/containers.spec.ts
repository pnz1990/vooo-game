import {afterEach,describe,expect,it,vi} from 'vitest'
import {Journal as Berry,slot} from '../src/gameplay/journal'
import {Journal as Volcano} from '../volcano/game/journal'
import {Journal as Cherry} from '../cherry/game/journal'
import {Journal as Banana} from '../banana/game/journal'
import {Journal as Grape} from '../grape/game/journal'
import {Journal as Cotton} from '../cotton/game/journal'
import {rewardSeed} from '../src/gameplay/rewards'
import {V} from '../src/math'

function local(){
   const slots=new Map<string,string>()
   vi.stubGlobal('localStorage',{
      getItem:(key:string)=>slots.get(key)??null,
      setItem:(key:string,value:string)=>slots.set(key,value)
   })
   return slots
}
afterEach(()=>vi.unstubAllGlobals())

describe('Star Seed Heart Containers',()=>{
   for(const [name,Page,prefix] of [['berry',Berry,'seed'],['volcano',Volcano,'star'],['cherry',Cherry,'star'],['banana',Banana,'star'],['grape',Grape,'star'],['cotton',Cotton,'star']] as const){
      const group=[prefix+'1',prefix+'2',prefix+'3']
      it(name+' credits an incomplete legacy set once, across a save, in any order',()=>{
         local()
         for(const last of group){
            const first=group.filter(k=>k!==last)
            const journal=new Page({version:1,inventory:[...first,first[0],prefix+'4'],hearts:1})
            expect(journal.seeds).toBe(2)
            expect(journal.maxHearts).toBe(3)
            const cue=vi.fn(),speak=vi.fn()
            rewardSeed({journal,cue,speak},new V())
            expect(journal.hearts).toBe(1)
            journal.inventory.add(last)
            rewardSeed({journal,cue,speak},new V())
            expect(cue.mock.calls.map(c=>c[0])).toEqual(['itemGet','heartContainer'])
            expect(journal.hearts).toBe(4)
            journal.hearts=2
            journal.clock=94.25
            expect(journal.save()).toBe(true)
            const saved=Page.read()
            expect(saved.maxHearts).toBe(4)
            expect(saved.hearts).toBe(2)
            expect(saved.clock).toBe(94.25)
            expect(saved.restoredSeeds).toBe(false)
            saved.flags.add('container')
            expect(saved.maxHearts).toBe(5)
         }
      })
      it(name+' rewards an existing complete set independently from the guardian and respawns at the new limit',()=>{
         local()
         const j=new Page({version:1,flags:['container'],inventory:group,hearts:4,completed:1,checkpoint:'light1'})
         expect(j.restoredSeeds).toBe(true)
         expect(j.hearts).toBe(5)
         j.hearts=0
         j.save()
         const restored=Page.read()
         expect(restored.hearts).toBe(5)
         expect(restored.checkpoint).toBe('light1')
         expect(restored.restoredSeeds).toBe(false)
      })
   }
   it('uses only this save family, keeps each island’s own sets, and never adds the same hearts twice',()=>{
      const slots=local()
      for(const name of ['berry','volcano','cherry','banana','grape','cotton'] as const){
         const seed=name==='berry'?'seed':'star'
         slots.set(slot(name),JSON.stringify({version:1,inventory:[seed+'1',seed+'2',seed+'3'],flags:['container'],hearts:1}))
      }
      const j=Volcano.read()
      expect(j.maxHearts).toBe(15)
      expect(j.hearts).toBe(15)
      expect(j.seeds).toBe(3)
      j.hearts=6
      j.save()
      for(const Page of [Berry,Cherry,Volcano,Banana]){
         const page=Page.read()
         expect(page.maxHearts).toBe(15)
         expect(page.refresh()).toBe(false)
         expect(Page.read(true).maxHearts).toBe(3)
      }
      expect(Volcano.read().hearts).toBe(6)
      slots.delete(slot('berry'))
      expect(j.refresh()).toBe(true)
      expect(j.maxHearts).toBe(13)
      expect(j.hearts).toBe(6)
      expect(j.flags.has('container')).toBe(true)
   })
   it('does not pool partial sets or trust a capacity value as proof of an unlock',()=>{
      const slots=local()
      slots.set(slot('berry'),JSON.stringify({version:1,inventory:['seed1','seed1','seed2','star3']}))
      slots.set(slot('volcano'),JSON.stringify({version:1,inventory:['star3'],hearts:100,capacity:100}))
      slots.set(slot('cherry'),'{')
      expect(Volcano.read().hearts).toBe(3)
      expect(Cherry.read().seeds).toBe(0)
      expect(Cherry.read().maxHearts).toBe(3)
   })
})
