import {expect,it} from 'vitest'
import {brightest} from '../src/render/watch'

it('tells a black row from a dark one, and notices what is no number',()=>{
   const half=(...n:number[])=>Uint16Array.from(n).buffer
   expect(brightest(half(0,0,0,0x3c00,0,0,0,0x3c00),true)).toBe(0)
   expect(brightest(half(0,0x3800,0,0x3c00),true)).toBeCloseTo(.5)
   expect(brightest(half(0,0x7e00,0,0x3c00),true)).toBeNaN()
   expect(brightest(Uint8Array.of(0,0,0,255,0,51,0,255).buffer,false)).toBeCloseTo(.2)
})
