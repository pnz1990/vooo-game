import {describe,expect,it} from 'vitest'
import {bale,corner} from '../cotton/stage/land'
import {held,hold} from '../src/gameplay/hands'
import {lasts,rests} from '../src/gameplay/bubble'
import {throws} from '../src/gameplay/boomerang'
import {V} from '../src/math'
import {lower,ways} from './cavern'
const all=ways()
const fresh=(flags:string[]=[],foes=false)=>{const m=lower(flags);if(!foes)m.run.enemies.length=0;return m}
type M=ReturnType<typeof fresh>
const on=({run}:M,x:number,n:number)=>new V(x,run.floor.surface(x,-n,40),-n)
const put=(m:M,x:number,n:number)=>{m.run.hero.p.copy(on(m,x,n));m.run.hero.v.setScalar(0);m.bot.wait(.2)}
describe('the cloud, the song and the moon',()=>{
   it('runs from whoever runs, and comes to whoever stands still',()=>{
      const m=fresh(),{run,bot}=m;put(m,corner.x,corner.n-11)
      const c=run.drizzle
      for(let i=0;i<900;i++)bot.step({...bot.towards(c.p.x,-c.p.z)})
      expect(run.near?.id).not.toBe('drizzle')
      bot.until(()=>run.near?.id==='drizzle',16)
      bot.act('drizzle')
      expect(run.teaching).toBe(true);expect(run.lesson).toBe('rain');run.teaching=false
      run.sing();expect(run.journal.carries('rain')).toBe(true);expect(run.weather.raining).toBe(true)
      bot.wait(3);expect(run.weather.fall).toBeGreaterThan(.8)
   },60000)
   it('keeps the moon until it rains',()=>{
      const m=fresh(),{run,bot}=m
      bot.walk(all,on(m,bale.x-4.2,bale.n+3),{near:1.4})
      const a=run.hero.p.clone();for(let i=0;i<500;i++)bot.step({...bot.towards(bale.x,bale.n),bonk:i%90===0})
      expect(bot.flat(bale.x,bale.n),'through the floss').toBeGreaterThan(1.7);expect(run.bale.taken).toBe(false);void a
      run.sing();bot.until(()=>run.journal.flags.has('bale'),6).until(()=>!run.trail.scene,14)
      bot.go(bale.x,bale.n,{near:1.1}).act('moon')
      expect(run.journal.carries('boomerang')).toBe(true);expect(held(run.journal,'far')!.id).toBe('sling')
      hold(run.journal,'boomerang');expect(run.sling.moon).toBe(true)
   },60000)
})
describe('what he can do since then',()=>{
   it('throws the moon and has it back',()=>{
      const m=fresh(['moon','hand:boomerang'],true),{run,bot}=m,foe=run.enemies[0];run.enemies.length=1
      const {x,z}=foe.p;put(m,x-6,-z);const look=()=>({look:Math.atan2(foe.p.x-run.hero.p.x,-(foe.p.z-run.hero.p.z))})
      bot.until(()=>!!run.sling.aim,3,look).step({...look(),shoot:true})
      const d=run.sling.disc;let far=0;bot.until(()=>d.out,1,look)
      bot.until(()=>!d.out,4,()=>{far=Math.max(far,d.p.distanceTo(run.hero.p));return {}})
      expect(foe.hit).toBeGreaterThanOrEqual(0);expect(far).toBeLessThan(throws+3)
   })
   it('brings gems along',()=>{
      const m=fresh(['moon','hand:boomerang']),{run,bot}=m,gem=run.book.items.find(o=>o.id==='sw2')!
      let done=false
      for(let k=0;k<8&&!done;k++){
         const a=k*Math.PI/4,x=gem.at.x-Math.sin(a)*6,n=-gem.at.z-Math.cos(a)*6;put(m,x,n);if(run.hero.p.y<.2)continue
         bot.step({look:a,shoot:true}).until(()=>run.sling.disc.out,1,()=>({look:a})).until(()=>!run.sling.disc.out,4);bot.wait(1.5);done=run.journal.inventory.has('sw2')
      }
      expect(done).toBe(true)
   })
   it('stands in a bubble for a minute, and then it rests',()=>{
      const m=fresh(['bubble']),{run,bot}=m,{bubble:b}=run;put(m,0,-25);const had=run.journal.hearts
      expect(b.cast()).toBe(true);run.hurt(run.hero.p.clone().setX(1));expect(run.journal.hearts).toBe(had)
      bot.wait(lasts-1);expect(b.up).toBe(true);bot.wait(1.2);expect(b.up).toBe(false)
      expect(b.cast()).toBe(false);bot.wait(rests);expect(b.cast()).toBe(true)
   },60000)
   it('has nothing in a hand that he does not own',()=>{const {run}=fresh();expect(hold(run.journal,'boomerang')).toBeUndefined();expect(run.sling.moon).toBe(false)})
})
