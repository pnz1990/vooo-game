import {describe,expect,it} from 'vitest'
import {burgle} from './burglar'

describe('The three wheels',()=>{
   it('are the only way to the eastern bough',()=>{
      const r=burgle('wheels',false,700000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(900)
   },150000)
   it('let the very same searcher over once they spin',()=>{
      expect(burgle('wheels',true,700000).holes).toHaveLength(1)
   },150000)
})
