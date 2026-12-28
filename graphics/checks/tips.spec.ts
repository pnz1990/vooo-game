// reads: berry/game berry/parts volcano/game volcano/parts cherry/game cherry/parts banana/game banana/parts grape/game grape/parts cotton/game cotton/parts
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {again,patience,tipFor} from '../src/gameplay/nudge'
import {tips} from '../cherry/game/tips'
import {tips as berryTips} from '../berry/game/tips'
import {tips as volcanoTips} from '../volcano/game/tips'
import {tips as bananaTips} from '../banana/game/tips'
import {tips as grapeTips} from '../grape/game/tips'
import {tips as cottonTips} from '../cotton/game/tips'
import {spoken} from '../shell/ui/words'
import {Directory} from '../berry/game/places'
import {Floor} from '../berry/game/floor'
import {Journal} from '../src/gameplay/journal'
import {Run} from '../berry/game/run'
import {lenses,spot} from '../cherry/stage/hollows'
import {V} from '../src/math'
import {fresh} from './orchard'

const written=(island:string)=>['game','parts'].map(folder=>new URL('../'+island+'/'+folder+'/',import.meta.url)).filter(dir=>existsSync(dir)).flatMap(dir=>readdirSync(dir).filter(f=>f.endsWith('.ts')&&f!=='tips.ts').map(f=>readFileSync(new URL(f,dir),'utf8'))).join('\n')
const upper=['sling','cloudBell','pondBell','highBell','orchardGate','sawHollows']
describe('Pip helps whoever is stuck',()=>{
   it.each([['berry',berryTips],['volcano',volcanoTips],['cherry',tips],['banana',bananaTips],['grape',grapeTips],['cotton',cottonTips]] as const)('has a tip only for goals there are on %s, and says it in one breath',(island,table)=>{
      const sources=written(island)
      for(const [hint,tip] of Object.entries(table)){
         // Some goals count: a tip for all of them ends in three dots.
         const start=hint.replace(/…$/,''),there=sources.includes("'"+start+(start===hint?"'":'')),seal=/^Find the (first|second|last) seal$/.test(hint)&&sources.includes("' seal'")
         expect(there||seal,hint).toBe(true)
         // As it reads with a keyboard, a pad or a phone in hand.
         for(const device of ['keys','pad','touch'] as const){
            const said=spoken(tip,device)
            expect(said,hint).not.toMatch(/[[\]]|[a-z,] (Press|Tap)/)
            expect(said.length,said).toBeLessThanOrEqual(device==='touch'?104:90)
         }
         expect(tip).not.toBe(hint)
      }
   })
   it('knows a goal that counts by how it begins',()=>{
      expect(tipFor(berryTips,'Jump twice to branch 3 of 4')).toBe(berryTips['Jump twice to branch …'])
      expect(tipFor(berryTips,'Jump the second stream')).toBe(berryTips['Jump the …'])
      expect(tipFor(volcanoTips,'Jump on the bright key  ·  2 of 3')).toBe(volcanoTips['Jump on the bright key…'])
      expect(tipFor(berryTips,'Explore Berry Island')).toBeUndefined()
   })
   it('helps on Berry Island too, and not while somebody is trading',()=>{
      const run=new Run(new Floor(new Directory()),new Journal({version:1,completed:1,checkpoint:'light1',flags:['awake']}))
      run.enemies.length=0
      const said=()=>run.message===berryTips['Open the royal chest']
      run.trading=true;for(let i=0;i<120*(patience+4);i++)run.step(neutral());expect(said()).toBe(false)
      run.trading=false;for(let i=0;i<120*(patience+12)&&!said();i++)run.step(neutral())
      expect(run.objective().hint).toBe('Open the royal chest');expect(said()).toBe(true);expect(run.tips.call).toBeDefined()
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
