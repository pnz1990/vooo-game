import {legend} from '../berry/ui/legend'
import {describe,expect,it} from 'vitest'
import {neutral} from '../berry/game/player'
import {cherry} from '../cherry/ui/edition'
import {wares} from '../cherry/game/stall'
import {tick,type Orders,type Run} from '../cherry/game/run'
import {V} from '../src/math'
import {fresh} from './orchard'

const open=['sling','cloudBell','pondBell','highBell','orchardGate','rootDoor','caps','sealLight','sealGlow','bloom','parasol']
const wait=(run:Run,seconds:number)=>{for(let i=0;i<seconds/tick;i++){run.step(neutral() as Orders,tick);run.trail.guide=undefined}}
const rich=(coins=374)=>{const run=fresh('light1',5,open,6);run.coins=coins;return run}
describe('Moss, who trades',()=>{
   it('takes gems, never more than there are, and remembers across a save',()=>{
      const run=rich(100),{stall,journal:j}=run
      expect(stall.take('chart')).toBe('bought');expect(stall.purse).toBe(50)
      expect(stall.take('chart')).toBe('bought');expect(stall.purse).toBe(50)
      expect(stall.take('whistle')).toBe('poor');expect(stall.owns('whistle')).toBe(false);expect(stall.purse).toBe(50)
      expect(stall.take('sip')).toBe('needs')
      const again=fresh('light1',5,[...j.flags],5);again.coins=100
      expect(again.stall.purse).toBe(50);expect(again.stall.owns('chart')).toBe(true)
      expect(run.coins).toBe(100)
   })
   it('sells pie by the slice, only to the hungry',()=>{
      const run=rich(40),{stall,journal:j}=run
      expect(stall.take('pie')).toBe('full')
      for(let k=1;k<=3;k++){j.hearts=1;expect(stall.take('pie')).toBe('bought');expect(j.hearts).toBe(j.maxHearts);expect(stall.purse).toBe(40-12*k)}
      j.hearts=1;expect(stall.take('pie')).toBe('poor');expect(j.hearts).toBe(1)
      expect([...j.flags].filter(f=>f.startsWith('pies:'))).toEqual(['pies:3'])
   })
   it('dyes the scarf, and one may change back',()=>{
      const run=rich(),{stall}=run
      expect(stall.scarf.id).toBe('sky')
      expect(stall.take('rose')).toBe('worn');expect(stall.scarf.id).toBe('rose')
      expect(stall.take('fern')).toBe('worn');expect(stall.purse).toBe(324)
      expect(stall.take('rose')).toBe('worn');expect(stall.purse).toBe(324)
      expect(stall.take('sky')).toBe('worn');expect(stall.scarf.id).toBe('sky')
      run.journal.flags.add('cradleChest');expect(stall.take('comet')).toBe('worn');expect(stall.scarf.id).toBe('comet')
   })
   it('fills the flask for two falls',()=>{
      const run=rich(),{stall,gifts,journal:j}=run;j.flags.add('denChest')
      expect(gifts.dew).toBe(1);expect(stall.take('sip')).toBe('bought');expect(gifts.dew).toBe(2)
      for(const left of [1,0]){j.hearts=0;expect(gifts.sip()).toBe(true);expect(gifts.dew).toBe(left);expect(j.hearts).toBeGreaterThan(2)}
      expect(gifts.sip()).toBe(false)
      const lamp=run.book.get('lampLight');gifts.refill(lamp);expect(gifts.dew).toBe(2)
   })
   it('can afford everything once with the gems that lie about',()=>{
      const gems=rich().book.items.filter(o=>o.kind==='gem').length
      expect(wares.reduce((n,o)=>n+o.price,0)).toBeLessThanOrEqual(gems)
   })
   it('flies from any lit lantern to any other, lands on firm ground and gets nobody past a gate',()=>{
      const run=rich(),{gifts}=run
      expect(gifts.fly('lampLight')).toBe(false)
      run.journal.flags.add('ware:whistle')
      wait(run,.4)
      const lit=gifts.lit.map(o=>o.id);expect(lit.length).toBe(16)
      for(const id of lit){
         const o=run.book.get(id);wait(run,.3)
         expect(gifts.fly(id),id).toBe(true)
         expect(run.hero.p.distanceTo(o.at),id).toBeLessThan(4.2)
         wait(run,1)
         expect(run.hero.grounded,id).toBe(true);expect(run.spill,id).toBeUndefined()
         expect(run.floor.contact!.penetration(run.hero.p),id).toBeLessThan(.02)
      }
      const young=fresh('home',0,['ware:whistle','sling'],5);wait(young,.4)
      expect(young.gifts.lit).toEqual([]);for(const o of young.book.places)if(o.kind==='lantern')expect(young.gifts.fly(o.id)).toBe(false)
      young.journal.flags.add('lampLight');expect(young.gifts.lit.map(o=>o.id)).toEqual(['lampLight'])
   })
   it('stands in every part of the sky where one can walk up and talk',()=>{
      const run=rich(),stalls=run.book.places.filter(o=>o.kind==='stall')
      expect(stalls.map(o=>o.area)).toEqual([0,1,2,3,4])
      for(const o of stalls){
         const a=o.angle!,x=o.at.x+Math.sin(a)*1.45,z=o.at.z+Math.cos(a)*1.45,y=run.floor.surface(x,z,o.at.y+1)
         expect(Math.abs(y-o.at.y),o.id).toBeLessThan(.3)
         run.hero.set(new V(x,y,z),a+Math.PI);run.sayFor=0;wait(run,.4)
         expect(run.near?.id,o.id).toBe(o.id);expect(run.trail.prompt(run.near)).toBe('Trade with Moss')
         run.trail.interact(run.near!);expect(run.trading).toBe(true);run.trading=false
         // Nobody walks through the shell.
         for(let i=0;i<240;i++)run.step({...neutral(),east:o.at.x-run.hero.p.x,north:-(o.at.z-run.hero.p.z)} as Orders,tick)
         expect(Math.hypot(run.hero.p.x-o.at.x,run.hero.p.z-o.at.z),o.id).toBeGreaterThan(.6)
      }
   })
   it('writes chests and Star Seeds on the chart, all of them on the paper, until they are found',()=>{
      const run=rich();expect(run.gifts.marks).toEqual([])
      run.stall.take('chart')
      const all=run.gifts.marks.length;expect(all).toBe(run.book.places.filter(o=>o.kind==='chest'&&!run.journal.flags.has(o.id)).length+3)
      const {pins,words}=legend(run.gifts,at=>cherry.pin!(run as never,at)??[cherry.mapX(at.x),cherry.mapY(-at.z)],cherry.lamps)
      expect(pins.match(/class="mark"/g)).toHaveLength(all);expect(words).toContain('Star Seed');expect(pins).not.toMatch(/NaN|undefined/)
      run.journal.inventory.add('star1');run.journal.flags.add('nookChest');expect(run.gifts.marks).toHaveLength(all-2)
   })
})
