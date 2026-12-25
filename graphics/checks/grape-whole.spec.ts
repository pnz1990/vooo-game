import {decks,onDeck,toA} from '../grape/stage/hearths'
import {beforeAll,describe,expect,it} from 'vitest'
import {byJumping,onFoot,type Ways} from './reach'
import {maroon} from './castaway'
import {V} from '../src/math'

let m:ReturnType<typeof maroon>,ways:Ways
// The shrine can only be reached in time with the wind: grape-flames.spec.ts goes there.
// So it is with the second tree, which one reaches by vine.
beforeAll(()=>{m=maroon();m.run.enemies.length=0;const t=performance.now();ways=onFoot(m.run,[m.run.hero.p.clone(),new V(8,9.7,-69.4),onDeck(decks.b,toA,3,.1)]);process.stdout.write(`grape: ${ways.spots.length} places on foot, ${Math.round(performance.now()-t)} ms\n`)},120000)
describe('The Grape Jungle',()=>{
   it('has a way to everything that lies or stands in it',()=>{
      const {book}=m.run,lost:string[]=[]
      // Behind doors that are still shut: grape-hollow.spec.ts goes there.
      // And Zip hangs behind the bridge that the Flame of Leaves lets down: grape-flames.spec.ts crosses it.
      const shut=new Set(['bootsChest','drum','heartDrum','hollowChest','zip'])
      for(const o of [...book.places,...book.items,...m.run.brood.kids.map(k=>({id:k.def.id,kind:'child',at:k.def.at}))]){
         // The knots are only there while she stands: grape-colossus.spec.ts goes to each.
         if(shut.has(o.id)||o.kind==='knot')continue
         const how=byJumping(m.run,ways.spots,o.at,{near:o.kind==='gem'||o.kind==='star'?.72:1.5})
         if(how<0)lost.push(`${o.id} (${o.kind}) at ${o.at.x.toFixed(1)}, ${(-o.at.z).toFixed(1)}, ${o.at.y.toFixed(1)}`)
      }
      expect(lost).toEqual([])
   },120000)
   it('stands everything on the ground',()=>{
      const {book,floor}=m.run,off:string[]=[]
      for(const o of book.places)if(o.kind!=='folk'&&o.kind!=='knot'){const y=floor.surface(o.at.x,o.at.z,o.at.y+.5);if(Math.abs(y-o.at.y)>.25)off.push(`${o.id}: ${(o.at.y-y).toFixed(2)}`)}
      expect(off).toEqual([])
   })
   it('offers no knot while she sleeps, wherever they lie',()=>{
      const {run}=m;for(const o of run.book.places.filter(o=>o.kind==='knot')){expect(run.trail.prompt(o),o.id).toBeFalsy();expect(run.near?.id).not.toBe(o.id)}
   })
   it('lets nobody out of the jungle by accident',()=>{
      expect(Math.max(...ways.spots.map(p=>Math.hypot(p.x,p.z)))).toBeLessThan(104)
      expect(ways.spots.length).toBeGreaterThan(9000)
   })
})
describe('The little bunch',()=>{
   it('is found one after the other, walks home in a row, and is worth a Star Seed',()=>{
      const {run,bot}=maroon(),h=run.hero,{brood}=run,elders=run.book.get('elders').at,mama=run.book.get('mama').at
      const visit=(i:number)=>{const k=brood.kids[i];bot.walk(ways,k.def.at,{near:1.0});bot.until(()=>k.state!=='hidden',2,()=>bot.towards(k.def.at.x,-k.def.at.z)).wait(1.7);expect(run.journal.flags.has('found:'+k.def.id)).toBe(true)}
      run.enemies.length=0
      visit(1)
      bot.walk(ways,elders,{near:1.6});bot.act('elders')
      expect(run.journal.flags.has('met:elders')).toBe(true)
      expect(brood.home,'whoever follows is home').toBe(1)
      bot.walk(ways,mama,{near:1.5});bot.act('mama')
      expect(run.errands.known().map(e=>e.id)).toEqual(['flames','muscat'])
      visit(0);visit(4);visit(3)
      // The last one sits out on the serpent, a few leaps from the shore.
      const mi=brood.kids[2].def.at;h.set(mi.clone().setY(mi.y+.1),0);bot.wait(2)
      expect(brood.found).toBe(5)
      expect(run.errands.current?.id).toBe('muscat')
      const s=run.book.get('hubLight').at;h.set(new V(s.x+1.2,s.y+.2,s.z+1.2),0)
      bot.walk(ways,mama,{near:1.5}).until(()=>brood.complete,6).act('mama')
      expect(run.journal.flags.has('muscat')).toBe(true)
      const star=run.book.items.find(o=>o.id==='star1')!.at;bot.go(star.x,-star.z,{near:.3}).wait(.2)
      expect(run.journal.inventory.has('star1')).toBe(true)
      expect(run.errands.list.find(e=>e.id==='muscat')!.done(run)).toBe(true)
      expect(run.falls).toBe(0)
   },30000)
})
