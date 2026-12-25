import {describe,expect,it} from 'vitest'
import {V} from '../src/math'
import {neutral,type Orders} from '../src/gameplay/player'
import {Directory} from '../berry/game/places'
import {Floor} from '../berry/game/floor'
import {Journal} from '../src/gameplay/journal'
import {Run,tick} from '../berry/game/run'
import {pull,squall} from '../src/gameplay/gifts'
import {berry as berryEdition} from '../berry/ui/edition'
import {volcano} from '../volcano/ui/edition'
import {Directory as Peak} from '../volcano/game/places'
import {Floor as Slope} from '../volcano/game/floor'
import {Journal as Log} from '../volcano/game/journal'
import {Run as Climb} from '../volcano/game/run'
import {solids} from './peak'

const presents=['bell','magnet','flask','storm','comet'].map(g=>'gift:'+g),wares=['ware:whistle','ware:chart']
const everywhere=['shield','melodica','sprout','solo','tablet','garden','sun','moon','cloud','veil1','veil2','wind1','wind2','wind3']
const berry=(flags:string[],completed=7)=>new Run(new Floor(new Directory()),new Journal({version:1,completed,checkpoint:completed?'light1':'home',flags:['awake',...everywhere,...flags]}))
const mountain=(flags:string[])=>new Climb(new Slope(new Peak(),solids),new Log({version:1,completed:5,checkpoint:'light1',flags:['awake','ember','tablet','isletLight','footLight','organLight',...flags]}))
type Any=Pick<Run,'hero'|'gifts'|'journal'|'spill'|'down'|'t'|'message'|'coins'>&{step(o:Orders,dt:number):void;book:{items:{id:string;kind:string;at:V;area:number}[];places:{id:string;kind:string;at:V;area:number}[]};enemies:{p:V;hit:number}[];hurt(from:V,fall?:boolean):void}
const wait=(run:Any,seconds:number,more:Partial<Orders>={})=>{for(let i=0;i<seconds/tick;i++)run.step({...neutral(),...more},tick)}
describe.each([['Berry Island',berry as (f:string[])=>unknown,7],['Strawblaze Volcano',mountain as (f:string[])=>unknown,8]] as const)('What Vooo carries, on %s',(_,make,lamps)=>{
   const start=(flags:string[])=>make(flags) as Any
   it('the leaf takes him to every lantern he has lit, and sets him down on firm ground',()=>{
      const bare=start([]);wait(bare,.4);expect(bare.gifts.fly('light1')).toBe(false)
      const run=start(wares);wait(run,.4)
      const lit=run.gifts.lit.map(o=>o.id);expect(lit).toHaveLength(lamps)
      for(const id of lit){
         wait(run,.3)
         expect(run.gifts.fly(id),id).toBe(true)
         const o=run.book.places.find(p=>p.id===id)!
         expect(run.hero.p.distanceTo(o.at),id).toBeLessThan(4.6)
         wait(run,1)
         expect(run.hero.grounded,id).toBe(true);expect(run.spill,id).toBeUndefined()
      }
   })
   it('gems come flying to the blossom, and only to the blossom',()=>{
      for(const flags of [[],presents]){
         const run=start(flags);wait(run,.2)
         const p=run.hero.p,item=run.book.items.find(o=>o.kind==='gem')!,before=run.coins
         item.at.set(p.x+pull*.6,p.y+.6,p.z)
         wait(run,1.2)
         expect(run.journal.inventory.has(item.id)).toBe(flags.length>0)
         expect(run.coins-before).toBeGreaterThanOrEqual(Number(flags.length>0))
      }
   })
   it('the flask catches him once, and the next lantern fills it',()=>{
      const run=start(presents),home=run.hero.p.clone();wait(run,2)
      run.journal.hearts=1;run.hurt(run.hero.p.clone().add(new V(1,0,0)))
      expect(run.journal.hearts).toBe(3);expect(run.down).toBe(0);expect(run.gifts.dew).toBe(0)
      run.hero.set(home);wait(run,1)
      expect(run.gifts.dew).toBe(1)
      const bare=start([]);wait(bare,2);bare.journal.hearts=1;bare.hurt(bare.hero.p.clone().add(new V(1,0,0)))
      expect(bare.down).toBeGreaterThan(0)
   })
   it('a bonk with the storm in the shield throws whoever is near, and nobody without it',()=>{
      for(const flags of [[],presents]){
         const run=start(flags);wait(run,2)
         const e=run.enemies.find(o=>o.hit<0)!
         run.hero.set(e.p.clone().add(new V(-squall*.6,.1,0)),-Math.PI/2)
         for(let i=0;i<40;i++)run.step({...neutral(),guard:true,bonk:i===1} as Orders,tick)
         expect(e.hit>=0,flags.join()).toBe(flags.length>0)
      }
   })
   it('the chart marks what is left, and the bell rings for it',()=>{
      const run=start([...presents,...wares]),chests=run.book.places.filter(o=>o.kind==='chest'&&!run.journal.flags.has(o.id)).length
      expect(chests).toBeGreaterThan(2)
      expect(run.gifts.marks.filter(o=>!o.star)).toHaveLength(chests);expect(run.gifts.marks.filter(o=>o.star)).toHaveLength(3)
      expect(start([]).gifts.marks).toEqual([])
   })
})
it('every lantern has a name to be called by on the map',()=>{
   for(const [run,book] of [[berry([]),berryEdition],[mountain([]),volcano]] as const)
      for(const o of (run as unknown as Any).book.places)if(o.kind==='lantern')expect(book.lamps?.[o.id],o.id).toBeTruthy()
})
