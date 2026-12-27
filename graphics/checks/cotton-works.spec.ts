import {describe,expect,it} from 'vitest'
import {offTop,onTop,roll} from '../cotton/stage/land'
import {across,keys,lower,ways,wedges} from './cavern'
const all=ways()
const fresh=(flags:string[]=[])=>{const m=lower(flags);m.run.enemies.length=0;return {...m,ways:all}}
describe('the contraptions of the cave',()=>{
   it('lets him go everywhere on foot that one has to go to first',()=>{
      const {isle}=fresh();for(const o of isle.site.book.places)if((o.kind==='lantern'||o.kind==='crystal'||o.kind==='tablet')&&o.id!=='hillCrystal')expect(all.spots.some(s=>s.distanceTo(o.at)<3.4),o.id).toBe(true)
   })
   it('sets the hill rolling and carries him over it',()=>{const m=fresh();wedges(m);expect(m.run.roll.free).toBe(true);across(m);expect(m.run.journal.flags.has('works:hill')).toBe(true)},60000)
   it('teaches him the song of the steps',()=>{const m=fresh();keys(m);expect(m.run.journal.flags.has('works:steps')).toBe(true)},60000)
   it('does not wake its crystal as long as the hill stands still',()=>{const m=fresh();m.bot.walk(all,m.run.hero.p.clone().set(onTop.x,6,-onTop.n));for(let n=onTop.n+3;n<=offTop.n;n+=2)m.bot.go(roll.x,n,{near:.9,patience:6});m.bot.go(offTop.x,offTop.n,{near:1.5}).wait(2);expect(m.run.journal.flags.has('works:hill')).toBe(false)},60000)
})
