import {describe,expect,it} from 'vitest'
import {tick} from '../banana/game/run'
import {depot} from '../banana/stage/depot'
import {deck} from '../banana/game/banno'
import {deliver,enter,flags,fly,hall,packer,round,sneak,talk} from './packer'
import {roofer} from './roofer'

describe('the Shipping Hall',()=>{
   it('is shut until the fifth lantern burns, and opens with a look inside',()=>{
      const h=roofer([107,8,12],...flags.slice(0,-1));expect(hall(h).open).toBe(0);h.wait(2)
      expect(h.go(120,4.5,{patience:5})).toBe(false);expect(h.where[0]).toBeLessThan(113.3)
      const g=packer();for(let k=0;k<400&&!g.run.trail.scene;k++)g.step();expect(g.run.trail.scene?.id).toBe('gate');g.rest();g.wait(3);expect(hall(g).open).toBe(1)
   })
   it('lets one free the guardian cable by cable, and send everybody home',()=>{
      const h=packer(),b=()=>h.run.jan
      enter(h);expect(b().battling).toBe(true);expect(b().hp).toBe(5)
      round(h);round(h);round(h);expect(b().hp).toBe(2)
      sneak(h);h.wait(1);fly(h)
      expect(h.run.trail.scene?.id).toBe('flour');h.rest();expect(h.where[2]).toBeCloseTo(12,1)
      h.wait(1.4);talk(h);expect(h.run.journal.flags.has('memory')).toBe(true)
      expect(h.run.objective().hint).toBe('Pick up the Heart Container')
      const most=h.run.journal.maxHearts;h.go(b().gift.x,-b().gift.z,{near:.7});h.wait(.1);expect(h.run.journal.maxHearts).toBe(most+1)
      deliver(h)
      expect(h.run.trail.scene?.id).toBe('finale');h.rest();h.step()
      expect(h.run.showEnd).toBe(true);expect(h.run.journal.completed).toBe(6);expect(h.run.falls).toBe(0)
   },40000)
   it('has no way up to him but the warm air, and his deck carries whoever stands on it',()=>{
      const h=packer('gateOpen','metBanno','foughtBanno');enter(h);const b=h.run.jan
      b.hp=2;b.go_('search');b.cut(b.plug());for(let t=0;t<9&&b.act!=='hang';t+=tick)h.step()
      expect(b.act).toBe('hang');expect(b.p.y+deck).toBeGreaterThan(depot.y+9)
   })
})
