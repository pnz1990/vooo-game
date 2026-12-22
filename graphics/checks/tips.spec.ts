import {readFileSync,readdirSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {neutral} from '../berry/game/player'
import {tick,type Orders} from '../cherry/game/run'
import {again,patience,tips} from '../cherry/game/tips'
import {lenses,spot} from '../cherry/stage/hollows'
import {V} from '../src/math'
import {fresh} from './orchard'

const dir=new URL('../cherry/game/',import.meta.url),sources=readdirSync(dir).filter(f=>f!=='tips.ts').map(f=>readFileSync(new URL(f,dir),'utf8')).join('\n')
const upper=['sling','cloudBell','pondBell','highBell','orchardGate','sawHollows']
describe('Pip helps whoever is stuck',()=>{
   it('has a tip only for goals there are, and says it in one breath',()=>{
      for(const [hint,tip] of Object.entries(tips)){
         expect(sources.includes("'"+hint+"'"),hint).toBe(true)
         // As it reads with a keyboard in hand.
         const said=tip.replace('[shield]','Q').replace('[shoot]','Press R or click').replace('[jump]','Space')
         expect(said,hint).not.toMatch(/\[|[a-z,] Press/)
         expect(said.length,said).toBeLessThanOrEqual(90)
         expect(tip).not.toBe(hint)
      }
   })
   it('waits half a minute, says how it is done, and leaves him in peace for a while',()=>{
      const run=fresh('light1',1,upper,2),h=run.hero,p=spot(94,16.6,35)
      run.enemies.length=0
      h.set(new V(p.x,run.floor.surface(p.x,p.z,36),p.z),0)
      const said:[number,string][]=[]
      let calls=0,last=''
      for(let i=0;i<120*(patience+again+12);i++){
         run.step(neutral() as Orders)
         if(run.sayFor>0&&run.message!==last){last=run.message;said.push([i*tick,last])}
         if(run.sayFor<=0)last=''
         if(run.tips.call){calls++;expect(run.tips.call.distanceTo(lenses[0].at)).toBeLessThan(1);run.tips.call=undefined}
      }
      const tip=tips['Turn the dewdrop until the light finds the fern'],times=said.filter(o=>o[1]===tip).map(o=>o[0])
      expect(times.length).toBe(2);expect(calls).toBe(2)
      expect(times[0]).toBeGreaterThan(patience-1);expect(times[0]).toBeLessThan(patience+10)
      expect(times[1]-times[0]).toBeGreaterThan(again-2)
   })
   it('shows where the next knock would send the light, and lets him hit the first drop from anywhere at the second',()=>{
      const run=fresh('light1',1,upper,2),h=run.hero,{depths}=run.trail,[a,b]=depths.glass,put=(deg:number,r:number)=>{const p=spot(deg,r,36);h.set(new V(p.x,run.floor.surface(p.x,p.z,36.5),p.z),0);for(let i=0;i<20;i++)run.step(neutral() as Orders)}
      run.enemies.length=0
      put(94,16.6)
      expect(depths.next(a)).toBe(lenses[0].aims[1].to)
      // The other one is dark, and dark drops send nothing anywhere.
      expect(depths.next(b)).toBeUndefined()
      depths.turn(a)
      expect(depths.next(a)).toBeUndefined()
      for(let i=0;i<120*7;i++)run.step(neutral() as Orders)
      expect(run.journal.flags.has('sawFern')).toBe(true)
      expect(depths.bridge).toBe(true)
      for(const deg of [154,166,176,184]){
         put(deg,19)
         expect(depths.where(),String(deg)).toBe('far')
         expect(depths.next(a),String(deg)).toBe(lenses[0].aims[2].to)
         const marks=run.trail.marks(),eye=h.p.clone().setY(h.p.y+1.18),mark=marks.find(m=>m.id==='lens1')!
         expect(mark.at.distanceTo(eye),String(deg)).toBeLessThan(mark.far??20)
      }
   })
})
