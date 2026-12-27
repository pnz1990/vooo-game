import {describe,expect,it} from 'vitest'
import {scale} from './burglar'

describe('The grand stair',()=>{
   it('is the only way on from the bell house',()=>{
      const r=scale('stair',false,900_000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(900)
   },900_000)
   it('is found at once when it has been called',()=>{
      expect(scale('stair',true,400000).holes).toHaveLength(1)
   },900_000)
   it('ends at the king’s door, and nobody climbs over it',()=>{
      const r=scale('king',false,900_000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(700)
   },900_000)
   it('is easily passed by the same searcher once the waltz has opened it',()=>{
      expect(scale('king',true,600000).holes).toHaveLength(1)
   },900_000)
})
