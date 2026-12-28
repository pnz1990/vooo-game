import {describe,expect,it} from 'vitest'
import {shelf} from '../cotton/stage/land'
import {showers} from '../cotton/parts/needles'
import {lower,spring,ways} from './cavern'
const all=ways()
const fresh=(flags:string[]=[])=>{const m=lower(flags);m.run.enemies.length=0;return {...m,ways:all}}
describe('up to the Coil and down again',()=>{
   it('goes up in the gum, learns the spell, winds the key and slides',()=>{
      const m=fresh(),{run,bot}=m,ow=run.hurt.bind(run);run.hurt=(a,b)=>{const j=run.journal.hearts;ow(a,b);if(run.journal.hearts<j)bot.said.push(`ow at ${bot.here} ${b?'fall':''}`)}
      const winding=spring(m);expect(run.journal.carries('bubble')).toBe(true);expect(bot.said.filter(t=>t.startsWith('ow'))).toEqual([])
      expect(run.great.has('coil')).toBe(true);expect(run.hero.p.y).toBeLessThan(3.4);expect(run.falls).toBe(0);expect(winding).toBeLessThan(40)
   },120000)
   it('lets nobody through the needles without a bubble',()=>{
      for(const y of [0,3])for(const [a] of showers){
         const m=fresh(['bubble']),{run,bot}=m;run.hero.p.set(a+2.5,shelf.y+.3+y,-(shelf.edge+2.4));bot.wait(.6)
         let far=99;for(let i=0;i<900;i++){run.journal.hearts=3;bot.step({east:-1,north:0,dash:true,jump:i%26===0,hold:true});if(run.hero.p.y>shelf.y-1)far=Math.min(far,run.hero.p.x)}
         expect(far,`shower at ${a}`).toBeGreaterThan(a-4)
      }
   },60000)
})
