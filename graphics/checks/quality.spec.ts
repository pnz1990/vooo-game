import {expect,it} from 'vitest'
import {gameScale} from '../src/render/style'

it.each(['','?native','?qa','?quality=high','?qa&quality=low'])('keeps gameplay at 75%% on %s',query=>{
   expect(gameScale(new URLSearchParams(query))).toBe(.75)
})

it('allows a native image for QA comparisons',()=>{
   expect(gameScale(new URLSearchParams('?qa&native'))).toBe(1)
})
