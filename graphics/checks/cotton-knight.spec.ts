import {describe,expect,it} from 'vitest'
import {high} from '../cotton/game/knight'
import {steps} from '../cotton/parts/stage'
import {fight,lower,out,ways} from './cavern'
const all=ways()
const ready=['works:hill','works:steps','works:coil','tablet','lullaby']
const open=(flags:string[]=[],more:object={})=>{const m=lower([...ready,...flags],'hubLight',more);m.run.enemies.length=0;return {...m,ways:all}}
describe('Sir Floofalot',()=>{
   it('comes up when the lullaby is played to all three crystals, and not before',()=>{
      const m=open(),{run,bot}=m,shoreAt=()=>run.hero.p.set(1.4,run.floor.surface(1.4,19.6,40)+.02,19.6)
      shoreAt();bot.wait(.3);expect(run.jan.inTune).toBe(true);expect(run.jan.up).toBe(0)
      const early=lower(ready.filter(f=>f!=='works:coil'));early.run.hero.p.copy(run.hero.p);early.bot.wait(.3);expect(early.run.jan.inTune).toBe(false)
      run.remember();expect(run.jan.song).toBe(true);bot.until(()=>!run.trail.scene,20);expect(run.jan.up).toBe(1)
   })
   it('can be danced with to the end, and then the sky opens',()=>{
      const m=open(['songGate']),{run,bot}=m
      run.hero.p.set(steps[0].x,run.floor.surface(steps[0].x,19.6,40)+.02,19.6);out(m);expect(run.hero.p.y).toBeGreaterThan(high-.2);fight(m)
      console.log('##',bot.seconds.toFixed(0)+' s','hearts',run.journal.hearts,'falls',run.falls)
      expect(run.journal.flags.has('home')).toBe(true);expect(run.stage.open).toBe(1)
   },120000)
   it('is as he was when one comes back',()=>{
      const a=open(['songGate','floofalot','memory','container']);a.bot.wait(4);a.bot.until(()=>a.run.trail.scene?.id==='finale'||a.run.showEnd,8)
      const b=open(['songGate','floofalot','memory','container','home']);b.bot.wait(1);expect(b.run.stage.open).toBe(1);expect(b.run.jan.dancing).toBe(true);expect(b.run.showEnd).toBeFalsy()
   })
})
