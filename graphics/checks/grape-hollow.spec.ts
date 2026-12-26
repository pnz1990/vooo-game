import {describe,expect,it} from 'vitest'
import {hallFire,bells} from '../grape/parts/hollow'
import {cella,climb,crest,onBack} from '../grape/stage/hill'
import {den,down,drum,landing,shelf,steps,stump,well} from '../grape/stage/hollow'
import {V} from '../src/math'
import type {Orders} from '../src/gameplay/player'
import {maroon} from './castaway'

// Behind the temple door: the hall with the three flowers, the stair, the
// shadow on the wall, and the one it belongs to.
const flames=['flameWater','flameBreath','flameStone','flameLeaves']
const inside=(more:string[]=[],o={})=>{const m=maroon([...flames,'shrineOpen',...more],'home',o);m.run.enemies.length=0;return m}
const hall=(more:string[]=[])=>{const m=inside(more);m.run.hero.set(new V(0,crest.y+.1,4.1),0);m.bot.wait(.3);return m}
const between=(id:string,f:number)=>{const b=bells.find(o=>o.id===id)!.at;return [hallFire.x+(b.x-hallFire.x)*f,-(hallFire.z+(b.z-hallFire.z)*f)] as const}
describe('The little shrine beside the temple',()=>{
   it('opens for two flames, and gives him a third jump',()=>{
      const m=maroon(['flameWater']),{run,bot}=m,h=run.hero;run.enemies.length=0;h.set(new V(cella.x,crest.y+.1,-cella.n+3),0);bot.wait(1)
      expect(()=>bot.go(cella.x,cella.n+.6,{patience:3})).toThrow();expect(run.journal.flags.has('shrineOpen')).toBe(false)
      run.journal.flags.add('flameStone');bot.until(()=>run.trail.scene?.id==='boots',12)
      // Skipped or not, one is told what there was to see.
      bot.wait(.4);expect(run.message).not.toContain('shrine opens');bot.wait(.4).step({jump:true});expect(run.trail.scene).toBeUndefined();expect(run.message).toContain('shrine opens')
      bot.until(()=>!run.trail.scene,8).wait(2);expect(run.errands.known().map(e=>e.id)).toEqual(['flames','boots'])
      bot.go(cella.x,cella.n-.1,{near:.3});bot.act('bootsChest');expect(run.book.get('bootsChest').text).toBe('Wind Boots');bot.wait(3);expect(run.journal.carries('boots')).toBe(true)
      const top=(leaps:number)=>{h.set(new V(-5.2,crest.y+.1,7.4),0);bot.wait(.4);const y=h.p.y;let best=0;bot.step({jump:true,hold:true});for(let k=1;k<leaps;k++)bot.until(()=>h.v.y<.3,2,()=>({hold:true})).step({jump:true,hold:true});bot.until(()=>{best=Math.max(best,h.p.y-y);return h.grounded},4,()=>({hold:true}));return best}
      const two=top(2),three=top(3),four=top(4);expect(three).toBeGreaterThan(two+.9);expect(four).toBeLessThan(three+.1)
   },20000)
})
describe('The hall behind the temple door',()=>{
   it('opens its floor for whoever throws a shadow on all three flowers',()=>{
      const {run,bot}=hall(),has=(id:string)=>run.journal.flags.has(id),{hollow}=run
      expect(hollow.objective.hint).toContain('night bells')
      bot.go(1.6,-2.4).go(...between('bellEast',.30),{near:.1}).wait(1.3);expect(has('bellEast')).toBe(true)
      bot.go(...between('bellWest',.34),{near:.1}).wait(1.3);expect(has('bellWest')).toBe(true);expect(has('hallOpen')).toBe(false)
      // The third one hangs so high that his shadow has to jump.
      bot.go(...between('bellHigh',.24),{near:.1}).wait(2);expect(has('bellHigh'),'not from the floor').toBe(false)
      let leaps=0;for(;leaps<9&&!has('bellHigh');leaps++)bot.step({jump:true,hold:true}).step({hold:true},9).until(()=>run.hero.grounded,4,()=>({hold:true})).wait(.12)
      expect(leaps).toBeLessThanOrEqual(3)
      expect(has('bellHigh')).toBe(true);expect(has('hallOpen')).toBe(true)
      expect(run.trail.scene?.id).toBe('hall');bot.until(()=>!run.trail.scene,8);expect(run.falls).toBe(0);expect(run.hero.p.y).toBeGreaterThan(crest.y-.3)
      bot.go(0,well.n1+.55,{near:.2}).go(0,well.n1-.6,{near:.3}).go(0,landing.n0-.6,{near:.3});expect(run.hero.p.y).toBeCloseTo(landing.y,0)
   },20000)
   it('does not open for somebody who only walks about in it',()=>{
      const {run,bot}=hall();for(const [x,n] of [[-3,-2],[-3.2,3.8],[3.2,3.8],[3,-2]] as const)bot.go(x,n,{near:.5,dash:true})
      expect(run.journal.flags.has('hallOpen')).toBe(false);expect(run.hero.p.y).toBeGreaterThan(crest.y-.1)
   })
   it('keeps the door shut until then',()=>{
      const m=maroon(flames.slice(1));m.run.enemies.length=0;m.run.hero.set(new V(0,crest.y+.1,6.8),0)
      expect(()=>m.bot.go(0,-2,{patience:4})).toThrow();expect(-m.run.hero.p.z).toBeLessThan(-4.4)
   })
})
const open=[...bells.map(b=>b.id),'hallOpen'],track=[...steps,...shelf,...down]
describe('The hollow of the hill',()=>{
   const under=(more:string[]=[],o={})=>{const m=inside([...open,...more],o);m.run.hero.set(new V(0,landing.y+.1,3.4),0);m.bot.wait(.3);return m}
   const round=(m:ReturnType<typeof under>)=>{
      const {run,bot}=m
      bot.until(()=>!run.trail.scene&&run.hero.grounded,9)
      // Whoever sees it coming holds up the shield, and nothing happens to him.
      const mind=():Partial<Orders>=>({guard:run.hollow.falls.stones.some(s=>s.landed<0&&Math.hypot(s.at.x-run.hero.p.x,s.at.z-run.hero.p.z)<1.2)})
      bot.go(-2.5,-4.1,{near:.3})
      for(const o of track){const d=bot.flat(o.x,o.n);if(d>1.2||o.y>run.hero.p.y+.1)bot.leap(o.x,o.n,{two:d>2.1,dash:false,wide:1.1});else bot.go(o.x,o.n,{near:.4,each:mind})}
      return m
   }
   it('is only where the hill is over his head: on the stairs outside nothing of it is heard or seen',()=>{
      const {run}=maroon(),{hollow,floor}=run,p=run.hero.p,out:string[]=[]
      for(let x=-13;x<=13;x+=.5)for(let n=-10;n<=10;n+=.5){p.set(x,onBack(x,n)+.05,-n);if(hollow.below)out.push(`${x}, ${n}`)}
      for(let l=0;l<climb.length;l+=.4){const q=climb.at(l);p.set(q.x,floor.surface(q.x,q.z,q.y+1),q.z);if(hollow.below)out.push(`stair ${l.toFixed(1)}`)}
      expect(out).toEqual([])
      for(const o of [...track,{x:den.x,n:-den.z,y:den.y},{x:0,n:drum.n,y:drum.y},{x:0,n:-3.6,y:landing.y},{x:0,n:0,y:9}]){p.set(o.x,o.y+.05,-o.n);expect(hollow.below,`${o.x}, ${o.n}`).toBe(true)}
   })
   it('is a way round the wall and past the shadow',()=>{
      const m=round(under()),{run,bot}=m
      expect(run.journal.flags.has('seen:shadow')).toBe(true);expect(run.falls).toBe(0)
      expect(run.hollow.objective.hint).toContain('behind the shadow')
      bot.until(()=>!!run.trail.scene,4,()=>bot.towards(den.x,-den.z))
      expect(run.trail.scene!.id).toBe('zilly')
      bot.until(()=>run.journal.flags.has('zilly'),40);expect(bot.said).toContain('chat:6');expect(bot.said).toContain('chat:4')
      expect(run.errands.list.find(e=>e.id==='temple')!.done(run)).toBe(false);expect(run.hollow.objective.hint).toContain('Learn the song')
      bot.go(3.9-.9,4.7-.6,{near:.6,patience:9});expect(run.journal.checkpoint).toBe('drum')
   },30000)
   it('drops a stone where he stands, and warns him first',()=>{
      const {run,bot}=under(['seen:shadow']),o=shelf[3],hearts=()=>run.journal.hearts
      run.hero.set(new V(o.x,o.y+.1,-o.n),0);bot.wait(.2);const full=hearts()
      bot.until(()=>run.hollow.falls.stones.length>0,9);const s=run.hollow.falls.stones[0];expect(s.landed).toBe(-1);expect(s.age).toBeLessThan(.1)
      bot.until(()=>hearts()<full||s.landed>=0,3);expect(hearts(),'whoever stays is hit').toBeLessThan(full)
      const two=under(['seen:shadow']);two.run.hero.set(new V(o.x,o.y+.1,-o.n),0);two.bot.wait(.2)
      two.bot.until(()=>two.run.hollow.falls.stones.length>0,9).wait(3,{guard:true});expect(two.run.journal.hearts,'whoever holds up the shield is not').toBe(two.run.journal.maxHearts)
   },20000)
   it('has a chest for whoever has three jumps',()=>{
      const {run,bot}=under(['seen:shadow','zilly','bootsChest']),from=down[2];expect(run.journal.carries('boots')).toBe(true)
      run.hero.set(new V(from.x,from.y+.1,-from.n),0);bot.wait(.2)
      const go=()=>bot.towards(stump.x,stump.n);bot.step({...go(),jump:true,hold:true})
      for(let k=0;k<2;k++)bot.until(()=>run.hero.v.y<.3,2,()=>({...go(),hold:true})).step({...go(),jump:true,hold:true})
      bot.until(()=>run.hero.grounded,3,()=>bot.flat(stump.x,stump.n)>.25?{...go(),hold:true}:{hold:true});expect(run.hero.p.y).toBeCloseTo(stump.y,0)
      const more=run.coins;bot.act('hollowChest').wait(1);expect(run.coins).toBeGreaterThan(more)
   })
   it('keeps its drum for somebody with the song and with wings',()=>{
      const at=(flags:string[])=>{const m=under(['seen:shadow','zilly',...flags]);m.run.hero.set(new V(0,drum.y+.1,-drum.n),0);m.bot.wait(.3);return m}
      for(const flags of [[],['tablet','vines'],['bootsChest']]){const {run,bot}=at(flags);expect(run.trail.prompt(run.book.get('heartDrum')),'only a sound yet').toBe('Listen');bot.act('heartDrum');expect(run.teaching).toBeFalsy()}
      const {run,bot}=at(['tablet','vines','bootsChest']);expect(run.trail.prompt(run.book.get('heartDrum'))).toBe('Play the Vine Drum')
      bot.act('heartDrum');expect(run.teaching).toBe(true);run.remember(false);expect(run.jan.song).toBe(true)
      expect(run.errands.list.find(e=>e.id==='temple')!.done(run)).toBe(true)
   },20000)
   it('gives him back a dry place when he falls off the ledges',()=>{
      const {run,bot}=under(['seen:shadow']);const o=down[0];run.hero.set(new V(o.x,o.y+.1,-o.n),0);bot.wait(.6).until(()=>run.falls>0,5,()=>run.hero.p.y>1?{north:1}:{}).wait(3);expect(run.falls).toBe(1);expect(run.hero.p.y).toBeCloseTo(o.y,0)
   })
})
