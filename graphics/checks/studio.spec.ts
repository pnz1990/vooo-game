import {expect,it} from 'vitest'
import {PerspectiveCamera} from 'three'
import {parseShot,shotParams,clockName} from '../src/controls'
import {pose,viewFor,views} from '../src/views'
import {fresh} from '../src/state'
import {V} from '../src/math'

it('round trips framing, local settings and fixed time',()=>{
 for(const v of views){
   const a=new PerspectiveCamera(),b=new PerspectiveCamera()
   pose(a,v)
   const settings={...fresh(),...v.settings,wind:.72,exposure:-.4,aa:0}
   const take=parseShot(shotParams(v.name,settings,a,3.2))
   expect(take.name).toBe(v.name)
   expect(take.time).toBeCloseTo(3.2)
   expect({...fresh(),...v.settings,...take.settings}).toEqual(settings)
   pose(b,take)
   expect(a.position.distanceTo(b.position)).toBeLessThan(.00001)
   expect(a.getWorldDirection(new V()).distanceTo(b.getWorldDirection(new V()))).toBeLessThan(.00001)
 }
})
it('rejects invalid views and limits rendering cost in shared URLs',()=>{
 const q=parseShot(new URLSearchParams('view=X&scale=1e6&cam=1,2,3,4,5,6,NaN&__proto__=1&cloud=Infinity&hour=-3'))
 expect(q.name).toBe(viewFor().name)
 expect(q.settings).toEqual({scale:1.6,hour:0})
 expect(q.eye).toBeUndefined()
 expect(clockName(23.999)).toBe('00:00')
 expect(clockName(17.5)).toBe('17:30')
})
