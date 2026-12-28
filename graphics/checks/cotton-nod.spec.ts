import {describe,expect,it} from 'vitest'
import {nest} from '../cotton/parts/climb'
import {lasts} from '../cotton/parts/mobile'
import {ground,meadow} from '../cotton/stage/land'
import {bed,gate,houses} from '../cotton/stage/village'
import {V} from '../src/math'
import {clouds_,herd,lower,seed,wake,ways} from './cavern'
const all=ways()
const fresh=(flags:string[]=[],at='nodLight',more:object={})=>{const m=lower(flags,at,more);m.run.enemies.length=0;return {...m,ways:all}}
describe('Nod and the meadow',()=>{
   it('lets one walk to everybody, to the tablet and round the houses',()=>{
      const m=fresh();for(const id of ['praline','nougat','tablet','dragee','nonpareil']){const o=m.run.book.get(id).at;m.bot.walk(all,o,{near:1.6})}
      for(const h of houses)expect(all.path(m.bot.p,new V(h.x+(60-h.x)*.38,ground(h.x+(60-h.x)*.38,h.n+(5-h.n)*.38),-(h.n+(5-h.n)*.38)),1.4).length).toBeGreaterThan(0)
   })
   it('has a bed that throws one up to the gems over it',()=>{
      const m=fresh(),{run,bot}=m;bot.walk(all,new V(bed.x-3,ground(bed.x-3,bed.n),-bed.n),{near:.8}).step({...bot.towards(bed.x,bed.n),jump:true,hold:true}).wait(.35,{...bot.towards(bed.x,bed.n),hold:true})
      let high=0;bot.watch=()=>{high=Math.max(high,run.hero.p.y-ground(bed.x,bed.n))};bot.until(()=>run.journal.flags.has('bed'),12,()=>bot.flat(bed.x,bed.n)>.3?bot.towards(bed.x,bed.n):{}).wait(1.2,{});expect(high).toBeGreaterThan(3.4)
   })
   it('can bring seven sheep through the gate, and somebody falls asleep',()=>{
      const m=fresh(),{run,bot}=m;herd(m);expect(run.flock.done).toBe(true)
      console.log('## sheep',bot.seconds.toFixed(0));seed(m,'star1')
   },120000)
   it('is easier in the rain, when they all come along',()=>{
      const m=fresh(['rain'],'meadowLight'),{run,bot}=m,f=run.flock;run.weather.rain();bot.walk(all,new V(meadow.x-2,ground(meadow.x-2,meadow.n),-meadow.n),{near:1}).wait(2)
      for(let k=0;k<5&&!f.done;k++){run.weather.rain();bot.go(gate.x-1.6,gate.n-1.6,{near:.6}).wait(5)}
      console.log('## rain sheep',f.counted,bot.seconds.toFixed(0));expect(f.counted).toBeGreaterThan(4)
   },60000)
   it('has seven stars that shine together for whoever throws the moon',()=>{
      const m=fresh([],'hubLight'),{run}=m;run.journal.flags.add('hand:boomerang');run.journal.flags.add('moon')
      expect(run.journal.carries('boomerang')).toBe(true);const took=wake(m)
      expect(run.mobile.done).toBe(true);expect(took).toBeLessThan(lasts+20);seed(m,'star2')
   },60000)
   it('has a stair of clouds up to a bed, and none of it in the rain',()=>{
      const m=fresh([],'hillLight'),{run,bot}=m;run.hero.p.set(-28,run.floor.surface(-28,9,40)+.02,9);bot.wait(.3)
      clouds_(m)
      expect(bot.p.y).toBeGreaterThan(nest.y-1.5);seed(m,'star3');expect(run.falls).toBe(0)
      const w=fresh(['rain'],'hillLight');w.run.weather.rain();w.run.hero.p.set(-28,w.run.floor.surface(-28,9,40)+.02,9);w.bot.wait(4);expect(w.run.climb.movers.every(c=>!c.on)).toBe(true)
   },60000)
})
