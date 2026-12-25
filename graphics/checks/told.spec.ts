import {expect,it} from 'vitest'
import {told} from '../shell/bench'
import {spots} from '../shell/pad'

it('tells what every button of every pad does',()=>{
   for(const make of ['nintendo','xbox','sony'] as const){
      const rows=told(make).flat(),at=rows.flatMap(o=>o.at)
      expect([...at].sort()).toEqual([...spots].sort())
      for(const o of rows)expect(o.does.length,make+' '+o.name).toBeGreaterThan(3)
      expect(new Set(rows.map(o=>o.name)).size).toBe(rows.length)
      expect(rows.filter(o=>/Yes/.test(o.does))).toHaveLength(1);expect(rows.filter(o=>/Back/.test(o.does))).toHaveLength(1)
   }
   const by=Object.fromEntries(told('nintendo').flat().map(o=>[o.name,o.does]))
   expect(by.A).toBe('Interact · Yes');expect(by.B).toBe('Jump, twice in the air · Back');expect(by.L).toBe('Reset camera')
})
