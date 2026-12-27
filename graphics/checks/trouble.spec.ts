import {expect,it} from 'vitest'
import {point} from '../src/gpu/trouble'

it('shows the point of a long complaint, for a phone can only show so much',()=>{
   const metal='Failed to compile the shader source, generated metal:\n#include <metal_stdlib>\n'+'float4 x;\n'.repeat(900)
   expect(point(metal+' - error program_source:412:9: error: no matching function for call to \'mix\'\n  mix(a,b,c)')).toMatch(/^program_source:412:9: error: no matching function/)
   expect(point(metal+' - error Compiler encountered an internal error')).toMatch(/^- error Compiler encountered/)
   expect(point('Buffer1 index[3] is missing')).toBe('Buffer1 index[3] is missing')
   expect(point('x'.repeat(900)).length).toBe(150)
})
