import {describe,expect,it} from 'vitest'
import {burgle} from './burglar'

describe('The bees',()=>{
   // Two and six are the ones who once glided over from the top of the wind by
   // the eastern bough, when it still blew too high.
   it.each([1,2,6])('are the only way to the far bough, whoever tries (%i)',seed=>{
      const r=burgle('bees',false,700000,seed)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(900)
   },150000)
   it('take the very same searcher across after the dinner bell',()=>{
      expect(burgle('bees',true,900000).holes).toHaveLength(1)
   },150000)
})
