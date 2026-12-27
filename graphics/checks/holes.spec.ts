import {expect,it} from 'vitest'
import {holes} from '../src/gpu/programs'

// The pass that asks how far away everything is only wants the shape of a paint.
const paint=(main:string,more='')=>`var<private> P:vec3f;
fn leaf(p:vec3f)->f32{if(p.x>1.){return 1.;}else{return p.y;}}
fn grain(p:vec3f)->f32{return leaf(p)*2.;}
fn light(p:vec3f)->vec3f{return p*3.;}
${more}
fn main_(){${main}}`
it('runs a paint up to its last hole, and only what that asks for',()=>{
   const cut=holes(paint('let a=grain(P);if(a<.4){discard;}let b=1.;{let c=2.;if(c<b){discard;}}gl_FragColor=vec4f(light(P),1.);'))
   expect(cut).toContain('fn grain');expect(cut).toContain('fn leaf');expect(cut).toContain('if(c<b)')
   expect(cut).not.toContain('light');expect(cut).not.toContain('gl_FragColor')
   expect(cut.split('{').length).toBe(cut.split('}').length)
})
it('keeps the other half of a choice',()=>{
   const cut=holes(paint('if(P.x<0.){discard;}else if(P.y<0.){discard;}\nelse{P.z=1.;}gl_FragColor=vec4f(1.);'))
   expect(cut).toContain('P.z=1.');expect(cut).not.toContain('gl_FragColor')
})
it('leaves a paint alone that cuts its holes elsewhere',()=>{
   const text=paint('veil(P);gl_FragColor=vec4f(light(P),1.);','fn veil(p:vec3f){if(p.x<0.){discard;}}')
   expect(holes(text)).toBe(text)
})
