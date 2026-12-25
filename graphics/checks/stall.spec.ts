import {Directory as Factory} from '../banana/game/places'
import {legend} from '../shell/ui/legend'
import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {cherry} from '../cherry/ui/edition'
import {wares} from '../src/gameplay/stall'
import {tick,type Orders,type Run} from '../cherry/game/run'
import {V} from '../src/math'
import {fresh} from './orchard'
import {fresh as climb} from './peak'
import {belongs} from '../src/gameplay/wares'
import {areas as berryRoads} from '../berry/game/route'
import {closest,type Section} from '../src/gameplay/atlas'
import {areas as volcanoRoads} from '../volcano/game/route'
import {crestRoad} from '../berry/stage/cascade'
import {divide,dell} from '../berry/stage/highlands'
import {shoulder} from '../volcano/stage/mountain'
import {Run as Berry} from '../berry/game/run'
import {Floor as Hills} from '../berry/game/floor'
import {Directory as Gardens} from '../berry/game/places'
import {Journal as Page} from '../src/gameplay/journal'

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
      const upTo=(from:number)=>wares.filter(o=>o.from<=from).reduce((n,o)=>n+o.price,0)
      expect(upTo(2)).toBeLessThanOrEqual(gems)
      expect(upTo(3)).toBeLessThanOrEqual(gems+new Factory().items.filter(o=>o.kind==='gem').length)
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
// The same snail on the other two islands. Berry Island is walked over its
// bare hills here; the mountain with all its rock.
const meadow=(completed=7,flags:string[]=[])=>new Berry(new Hills(new Gardens()),new Page({version:1,completed,checkpoint:completed?'light1':'home',flags:['awake','shield','melodica','sprout','garden','sun','moon','cloud',...flags]}))
type Shop=Pick<Run,'stall'|'hero'|'journal'|'near'|'trading'|'sayFor'|'message'>&{step(o:Orders,dt:number):void;floor:{surface(x:number,z:number,y?:number):number};trail:{prompt(o?:unknown):string;interact(o:unknown):void};book:{places:{id:string;kind:string;at:V;area:number;angle?:number}[]}}
describe('Moss, on every island',()=>{
   it.each([['Berry Island',()=>meadow(),4],['Strawblaze Volcano',()=>climb('light1',5,['ember','tablet','west','east','crucible']),4]] as const)('stands on %s where one can walk up and talk',(_,make,count)=>{
      const run=make() as unknown as Shop,stalls=run.book.places.filter(o=>o.kind==='stall')
      ;(run as unknown as {enemies:unknown[]}).enemies.length=0
      expect(stalls).toHaveLength(count)
      for(const o of stalls){
         const a=o.angle!,x=o.at.x+Math.sin(a)*2.6,z=o.at.z+Math.cos(a)*2.6,y=run.floor.surface(x,z,o.at.y+1)
         expect(Math.abs(y-o.at.y),o.id).toBeLessThan(.7)
         run.hero.set(new V(x,y,z),a+Math.PI)
         for(let i=0;i<300;i++)run.step({...neutral(),east:Math.sin(a+Math.PI),north:-Math.cos(a+Math.PI)} as Orders,tick)
         expect(run.near?.id,o.id).toBe(o.id)
         // Up to the counter, and not through the shell.
         expect(Math.hypot(run.hero.p.x-o.at.x,run.hero.p.z-o.at.z),o.id).toBeGreaterThan(.6)
         expect(run.trail.prompt(run.near)).toBe('Trade with Moss')
         run.trail.interact(run.near);expect(run.trading).toBe(true);run.trading=false
      }
   })
   it('never stands in the road',()=>{
      const flat=(l:readonly Section[])=>l.flatMap(o=>[o.route,...o.branches]),crossing=[crestRoad,divide,dell].map(c=>Array.from({length:Math.floor(c.length*2)},(_,i)=>{const p=c.at(i/2);return [p.x,-p.z] as const}))
      for(const [run,roads] of [[meadow(),[...flat(berryRoads),...crossing]],[climb('light1',5),[...flat(volcanoRoads),Array.from({length:Math.floor(shoulder.length*2)},(_,i)=>{const p=shoulder.at(i/2);return [p.x,-p.z] as const})]]] as const)
         for(const o of (run as unknown as Shop).book.places)if(o.kind==='stall')expect(Math.min(...roads.map(r=>closest(r,o.at.x,-o.at.z))),o.id+' '+o.at.x).toBeGreaterThan(1.7)
   })
   it('brings something new to every island, and never takes back what is his',()=>{
      const on=(reach:number,flags:string[]=[])=>{const run=meadow(7,flags);run.journal.reach=reach;return run.stall.shelf.map(o=>o.id)}
      expect(on(0)).toEqual(['pie','chart','fern'])
      expect(on(1)).toEqual(['pie','chart','whistle','fern','ember'])
      expect(on(2)).toEqual(wares.filter(o=>o.from<3).map(o=>o.id))
      expect(on(3)).toEqual(wares.map(o=>o.id))
      expect(on(0,['ware:whistle','ware:rose'])).toEqual(['pie','chart','whistle','fern','rose','sky'])
      const run=meadow();run.coins=500;run.journal.reach=0
      expect(run.stall.take('whistle')).toBe('needs');expect(run.stall.purse).toBe(500)
   })
   it('introduces itself once, greets him on every new island, and has one thing to say about the wind',()=>{
      const run=meadow();run.coins=40
      const hear=(r:{stall:{hello():unknown;says:string}})=>{r.stall.hello();return r.stall.says}
      expect(hear(run)).toMatch(/I am Moss/);expect(hear(run)).toMatch(/grey wind/);expect(hear(run)).toMatch(/Back again/)
      // On the next island it is met again, but needs no name.
      const next=climb('light1',5,[...run.journal.flags].filter(belongs))
      expect(hear(next)).toMatch(/sea floor/);expect(hear(next)).not.toMatch(/I am Moss|grey wind/)
   })
})
it('the gems of every island are enough for what is new there',()=>{
   const count=(run:{book:{items:{kind:string}[]}})=>run.book.items.filter(o=>o.kind==='gem').length
   for(const [i,run] of [meadow(),climb('light1',5),rich()].entries())expect(wares.filter(o=>o.from===i).reduce((n,o)=>n+o.price,0),String(i)).toBeLessThanOrEqual(count(run as never))
})
