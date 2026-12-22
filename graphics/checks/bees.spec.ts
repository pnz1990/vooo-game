import {describe,expect,it} from 'vitest'
import {burgle} from './burglar'

describe('The bees',()=>{
   it('are the only way to the bough with the knot',()=>{
      const r=burgle('bees',false,700000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(900)
   },150000)
   it('take the very same searcher across after the dinner bell',()=>{
      expect(burgle('bees',true,900000).holes).toHaveLength(1)
   },150000)
})
