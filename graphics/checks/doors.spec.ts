import {describe,expect,it} from 'vitest'
import {burgle} from './burglar'

describe('The Watcher’s Door',()=>{
   it('keeps the top of the world for whoever wakes the eye',()=>{
      const r=burgle('door',false,900_000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(400)
   },900_000)
   it('lets the very same searcher in once it is open',()=>{
      expect(burgle('door',true,500000).holes).toHaveLength(1)
   },900_000)
})
