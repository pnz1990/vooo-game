import {describe,expect,it} from 'vitest'
import {burgle} from './burglar'

// The other half of what `bees` asks.
describe('The bees, once more',()=>{
   it.each([6])('are the only way to the far bough, whoever tries (%i)',seed=>{
      const r=burgle('bees',false,700000,seed)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(900)
   },900_000)
   it('take the very same searcher across after the dinner bell',()=>{
      expect(burgle('bees',true,900000).holes).toHaveLength(1)
   },900_000)
})
