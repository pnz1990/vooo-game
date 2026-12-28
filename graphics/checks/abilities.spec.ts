import {describe,expect,it} from 'vitest'
import {choices,held,hold} from '../src/gameplay/hands'
import {holds} from '../src/gameplay/breath'
import {V} from '../src/math'
import {Bot} from './bot'
import {Strand,height} from './strand'

// Whatever he learns on the last four islands, tried out where there is nothing else.
const at=(gifts:string[]=[],x=0,n=0,y=height(x,n))=>{const run=new Strand(gifts);run.hero.set(new V(x,y,-n),0);return {run,bot:new Bot(run as never),h:run.hero}}
describe('Swimming',()=>{
   it('walks in, floats with his head out, and walks out again',()=>{
      const {run,bot,h}=at()
      bot.wait(5,{north:-1})
      expect(h.swim).toBe(1);expect(h.p.y).toBeCloseTo(-.98,0);expect(run.falls).toBe(0)
      bot.wait(9,{north:1})
      expect([h.swim,h.grounded]).toEqual([0,true]);expect(run.falls).toBe(0)
   })
   it('goes down while guard is held, hangs there, and comes up with jump',()=>{
      const {bot,h}=at(['gills'],0,-24,-.9)
      bot.wait(2,{guard:true});expect(h.swim).toBe(2);expect(h.p.y).toBeLessThan(-4)
      const y=h.p.y;bot.wait(2);expect(Math.abs(h.p.y-y)).toBeLessThan(1.1)
      bot.wait(3,{hold:true});expect(h.swim).toBe(1)
      bot.step({jump:true,hold:true,north:1},20);expect(h.swim).toBe(0);expect(h.p.y).toBeGreaterThan(-.3)
   })
   it('has air for so long, and is carried back when it is used up',()=>{
      const {run,bot,h}=at()
      bot.wait(4,{north:-1}).wait(1.5,{north:-1,guard:true})
      bot.wait(holds+1.5,{guard:true});expect(run.falls).toBe(1)
      bot.wait(4);expect(h.p.y).toBeGreaterThan(-1.2);expect(run.breath.full).toBeGreaterThan(.9)
   })
   it('needs none with the Sea Pearl, nor with the bubble round him',()=>{
      const {run,bot}=at(['gills'],0,-24,-3);bot.wait(holds+6,{guard:true});expect([run.falls,run.breath.full]).toEqual([0,1])
      const b=at(['bubble'],0,-24,-3);b.run.bubble.cast();b.bot.wait(holds+6,{guard:true});expect([b.run.falls,b.run.breath.full]).toEqual([0,1])
   })
   it('walks on the ground down there with the hammer, and no current moves him then',()=>{
      const {run,bot,h}=at(['gills','anchor'],0,-19,-8);run.current=2
      bot.wait(3);expect([h.swim,h.grounded]).toEqual([0,true]);const x=h.p.x
      bot.wait(2);expect(Math.abs(h.p.x-x)).toBeLessThan(.2)
      run.journal.flags.delete('anchor');bot.wait(2,{hold:true});expect(h.p.x-x).toBeGreaterThan(1.5)
   })
   it('never leaves him in the ground when the water comes and goes',()=>{
      const {run,bot,h}=at(['gills'],0,-4)
      for(const tide of [4,0,6,-3,3,0]){run.tide=tide;bot.wait(3,{north:-.3});expect(h.p.y).toBeGreaterThan(height(h.p.x,-h.p.z)-.05);expect(Number.isFinite(h.p.y)).toBe(true)}
   })
})
describe('The sled',()=>{
   const order={north:-1,guard:true,dash:true}
   it('carries him down a slope faster than he runs, and stops on the level',()=>{
      const {bot,h}=at(['sled'],0,56);let top=0
      bot.until(()=>{top=Math.max(top,h.sled);return h.sled>0},2,()=>order).until(()=>{top=Math.max(top,h.sled);return -h.p.z<28},9,()=>order)
      expect(top).toBeGreaterThan(9);bot.wait(6,{guard:true});expect(h.sled).toBe(0)
   })
   it('is only for whoever has learnt it, and lets go with the shield',()=>{
      const a=at([],0,56);a.bot.wait(2,order);expect(a.h.sled).toBe(0)
      const b=at(['sled'],0,56);b.bot.wait(1.2,order);expect(b.h.sled).toBeGreaterThan(0);b.bot.wait(.4);expect(b.h.sled).toBe(0)
   })
})
describe('Songs and spells',()=>{
   it('sends an echo out, which arrives later further away',()=>{
      const {run,bot}=at(['echo']);run.sing('echo');const near=new V(5,1,0),far=new V(50,1,0),never=new V(200,1,0)
      bot.wait(.6);expect(run.echo.since(near)).toBeGreaterThan(0);expect(run.echo.since(far)).toBeUndefined()
      bot.wait(2);expect(run.echo.shows(far)).toBeGreaterThan(.5);expect(run.echo.since(never)).toBeUndefined()
      bot.wait(16);expect(run.echo.shows(near)).toBe(0)
   })
   it('learns a song by playing it, and says so to the island',()=>{
      const {run}=at();for(const s of ['summit','tide','deep'])run.sing(s)
      expect(run.heardOf).toEqual(['summit','tide','deep']);expect(run.journal.carries('tide')).toBe(true)
   })
   it('casts the spell on his lips, and lets it rest',()=>{
      const {run,bot}=at(['bubble','gleam']);hold(run.journal,'gleam')
      expect(run.cast()).toBe(true);bot.wait(.4);expect(run.gleam.lights(new V(4,1,0))).toBe(true)
      expect(run.cast()).toBe(false);bot.wait(7);expect(run.cast()).toBe(true)
      hold(run.journal,'bubble');run.cast();expect(run.bubble.up).toBe(true)
   })
   it('lights the lamp where it is dark, and looks through the goggles when told to',()=>{
      const {run,bot,h}=at(['lamp','goggles']);bot.wait(1);expect(run.sight.lamp).toBe(0)
      h.set(new V(-30,1,0),0);bot.wait(1.5);expect(run.sight.lamp).toBeGreaterThan(.9)
      expect(run.sight.toggle()).toBe(true);bot.wait(1);expect(run.sight.truth).toBeGreaterThan(.9)
      expect(at().run.sight.toggle()).toBe(false)
   })
})
describe('What he has on him',()=>{
   it('is one thing of a kind, and on his back one or none',()=>{
      const {journal:j}=at(['sling','boomerang','sword','anchor','parasol']).run
      expect((['far','near','back'] as const).map(h=>held(j,h)?.id)).toEqual(['sling','sword','melodica'])
      hold(j,'anchor');hold(j,'parasol');expect([held(j,'near')?.id,held(j,'back')?.id]).toEqual(['anchor','parasol'])
      hold(j,'parasol');expect(held(j,'back')).toBeUndefined()
      hold(j,'melodica');expect(held(j,'back')?.id).toBe('melodica');expect(choices(j,'back').length).toBe(2)
   })
})
