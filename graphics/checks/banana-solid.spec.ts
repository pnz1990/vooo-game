import {expect,test} from 'vitest'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {drawn} from '../banana/stage/drawn'
import {isBox} from '../src/gameplay/bodies'
import {V} from '../src/math'

// Whatever one can see is solid, and tools/solid-bake.mjs says how solid. When
// things have been moved about it has to be asked again; until then this says
// what is in the way of what.
const book=new Directory(),floor=new Floor(book)
test('all that is drawn solid has a body',()=>{
   expect(drawn.length).toBeGreaterThan(3000)
   for(const o of drawn){
      const ok=isBox(o)?o[1]>=o[0]&&o[3]>=o[2]&&o[5]>o[4]:o[2]>0&&o[4]>o[3]
      expect(ok,o.join()).toBe(true)
   }
})
test('no gem is walled in',()=>{
   const l:string[]=[]
   for(const o of book.items){
      // As far as he reaches for it, from wherever he can stand there.
      const p=new V(),reach=o.kind==='gem'?.73:.8
      let free=false
      for(let k=0;k<17&&!free;k++){
         const d=k?(k<9?.3:.62):0,a=k*Math.PI/4
         p.set(o.at.x+d*Math.sin(a),0,o.at.z+d*Math.cos(a))
         for(const y of [o.at.y-.5,o.at.y-1.1,o.at.y-.1]){p.y=Math.max(y,floor.land(p.x,p.z,o.at.y+.2));if(p.y<o.at.y+.28&&!floor.blocked(p)){free=d<reach;if(free)break}}
      }
      if(!free)l.push(`${o.id} at ${[o.at.x,-o.at.z,o.at.y].map(v=>v.toFixed(1))}`)
   }
   expect(l).toEqual([])
})
test('one can stand before everything there is to use',()=>{
   const l:string[]=[]
   for(const o of book.places){
      let free=0
      for(let k=0;k<16;k++){
         const a=k*Math.PI/8,d=o.kind==='songGate'?1.6:Math.max(1.05,(o.solid?.[0]??0)+.4),p=new V(o.at.x+d*Math.sin(a),0,o.at.z+d*Math.cos(a));p.y=Math.max(o.at.y-.3,floor.land(p.x,p.z,o.at.y+.5))
         if(Math.abs(p.y-o.at.y)<.6&&!floor.blocked(p))free++
      }
      if(free<3)l.push(`${o.kind} ${o.id} ${free} at ${[o.at.x,-o.at.z,o.at.y].map(v=>v.toFixed(1))}`)
   }
   expect(l).toEqual([])
})
