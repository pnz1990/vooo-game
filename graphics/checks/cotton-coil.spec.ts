import {describe,expect,it} from 'vitest'
import {coil,pond,shelf} from '../cotton/stage/land'
import {leaves,mouth} from '../cotton/parts/frogs'
import {showers} from '../cotton/parts/needles'
import {V} from '../src/math'
import {lower,ways} from './cavern'
const all=ways()
const fresh=(flags:string[]=[])=>{const m=lower(flags);m.run.enemies.length=0;return m}
type M=ReturnType<typeof fresh>
export function lift({run,bot}:M){
   bot.walk(all,new V(pond.x-1.6,run.floor.surface(pond.x-1.6,-(pond.n-6),40),-(pond.n-6)),{near:.9})
   for(const l of leaves)bot.leap(l.x,l.n,{two:false,dash:false,near:.3,wide:1.1})
   bot.until(()=>!!run.frogs.riding,14,()=>bot.towards(mouth.x,-mouth.z)).until(()=>!run.frogs.riding,16).until(()=>run.hero.grounded,3)
}
const along=(m:M,to:number)=>{const {bot,run}=m;for(let x=run.hero.p.x-2;x>to;x-=2)bot.go(x,shelf.edge+2.4,{near:.9,patience:5})}
describe('up to the Coil and down again',()=>{
   it('goes up in the gum, learns the spell, winds the key and slides',()=>{
      const m=fresh(),{run,bot}=m,ow=run.hurt.bind(run);run.hurt=(a,b)=>{const j=run.journal.hearts;ow(a,b);if(run.journal.hearts<j)bot.said.push(`ow at ${bot.here} ${b?'fall':''}`)};lift(m);expect(run.hero.p.y).toBeGreaterThan(shelf.y-.4)
      const g=run.book.get('bubble').at;bot.go(g.x+1.2,-g.z,{near:.7}).act('bubble');expect(run.journal.carries('bubble')).toBe(true)
      bot.go(showers[0][0]+1.2,shelf.edge+2.4,{near:.6});expect(run.bubble.cast()).toBe(true);along(m,shelf.west+2)
      expect(bot.said.filter(t=>t.startsWith('ow'))).toEqual([]);expect(run.bubble.left).toBeGreaterThan(20)
      bot.go(coil.x+4.9,coil.n+2.8,{near:.6}).go(coil.x+3,coil.n+1.6,{near:.5});expect(run.coil.up).toBe(true)
      let t=0;bot.until(()=>run.great.has('coil'),60,()=>{t++;const a=Math.atan2(run.hero.p.x-coil.x,run.hero.p.z+coil.n)+.42;return bot.towards(coil.x+Math.sin(a)*2.9,coil.n-Math.cos(a)*2.9)})
      bot.until(()=>!run.trail.scene,20)
      const q=run.coil;bot.go(coil.x+Math.sin(-.30)*4.6,coil.n-Math.cos(-.30)*4.6,{near:.5,patience:30}).until(()=>q.sliding>=0,6,()=>bot.towards(coil.x+Math.sin(-.34)*coil.slide,coil.n-Math.cos(-.34)*coil.slide))
      bot.until(()=>q.sliding<0,30).until(()=>run.hero.grounded,4);expect(run.hero.p.y).toBeLessThan(3.4);expect(run.falls).toBe(0)
      expect(t/120).toBeLessThan(40)
   },120000)
   it('lets nobody through the needles without a bubble',()=>{
      for(const y of [0,3])for(const [a] of showers){
         const m=fresh(['bubble']),{run,bot}=m;run.hero.p.set(a+2.5,shelf.y+.3+y,-(shelf.edge+2.4));bot.wait(.6)
         let far=99;for(let i=0;i<900;i++){run.journal.hearts=3;bot.step({east:-1,north:0,dash:true,jump:i%26===0,hold:true});if(run.hero.p.y>shelf.y-1)far=Math.min(far,run.hero.p.x)}
         expect(far,`shower at ${a}`).toBeGreaterThan(a-4)
      }
   },60000)
})
