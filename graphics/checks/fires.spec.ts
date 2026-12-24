import {expect,it} from 'vitest'
import {V} from '../src/math'
import {braziers} from '../volcano/stage/lamps'
import {Floor} from '../volcano/game/floor'
import {Directory} from '../volcano/game/places'

// A basket of fire is no step. Whoever walks at it, or drops on it from
// above, ends up beside it.
it('keeps him out of every fire on the volcano',()=>{
   const floor=new Floor(new Directory())
   for(const o of braziers){
      const inside=(p:V)=>Math.hypot(p.x-o.x,p.z+o.n)<.35*o.s+.12
      let tried=0
      for(let i=0;i<16;i++)for(const up of [.02,1.12*o.s,1.9]){
         const a=i*Math.PI/8,s=Math.sin(a),c=Math.cos(a),y=floor.land(o.x+s*1.4,-o.n+c*1.4,o.y+1)
         if(Math.abs(y-o.y)>.6)continue
         tried++
         const p=new V(o.x+s*1.4,y+up,-o.n+c*1.4)
         for(let k=0;k<80;k++){floor.move(p,-s*.03,-c*.03);expect(inside(p),`${o.x.toFixed(1)} ${o.n.toFixed(1)} from ${i} at ${up}`).toBe(false)}
      }
      expect(tried).toBeGreaterThan(5)
   }
})
