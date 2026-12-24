import {expect,it,vi} from 'vitest'
import {BoxGeometry} from 'three'
import {MillArt} from '../banana/render/mill'
import {paints} from '../banana/render/paints'
import type {Foundry} from '../banana/render/foundry'
import type {Realm} from '../banana/render/realm'
import {sizes} from '../banana/stage/wheels'
import {lights} from '../src/render/field'
import {Hand} from './foreman'

vi.stubGlobal('matchMedia',()=>({matches:false}))
// The rules once had four wheels for the gear board and the picture three, and
// nobody could find the fourth one.
it('draws every wheel that can hang on the gear board, wherever it hangs',()=>{
   const h=new Hand(),{journal,trail}=h.run,u=lights()
   const art=new MillArt({u,shades:{register(){}},sees:{inner:true}} as unknown as Foundry,h.run,{paint:paints(u),fittings:{crateShape:new BoxGeometry()}} as unknown as Realm)
   const seen=(s:string)=>art.root.children.some(o=>o.visible&&o.children[0]?.name==='Wheel '+s)
   art.render(0);for(const s of sizes)expect(seen(s),'no wheel '+s+' yet').toBe(false)
   for(const s of sizes){
      journal.flags.add('wheel'+s);trail.mill.board.gather();art.render(1)
      expect(seen(s),'wheel '+s).toBe(true)
   }
})
