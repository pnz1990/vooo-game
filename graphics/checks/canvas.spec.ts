import {expect,it} from 'vitest'
import {colourTarget} from '../src/render/film'

it('gives the depth of a picture its new size at once',()=>{
   const t=colourTarget(1,1,true)
   t.setSize(1366,773)
   expect(t.depthTexture!.image).toMatchObject({width:1366,height:773})
   expect(t.texture.image).toMatchObject({width:1366,height:773})
   expect(()=>colourTarget(4,4).setSize(8,8)).not.toThrow()
})
