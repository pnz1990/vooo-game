import {describe,expect,it} from 'vitest'
import {burgle} from './burglar'

describe('The three wheels',()=>{
   it('are the only way to the eastern bough',()=>{
      const r=burgle('wheels',false,900_000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(900)
   },900_000)
   it('let such a searcher over once they spin',()=>{
      // One may have bad luck. The shut wheels have withstood each of these, too.
      expect([1,2,3].some(seed=>burgle('wheels',true,700000,seed).holes.length===1)).toBe(true)
   },900_000)
})
