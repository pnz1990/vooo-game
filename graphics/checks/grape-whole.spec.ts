import {decks,onDeck,toA} from '../grape/stage/hearths'
import {beforeAll,describe,expect,it} from 'vitest'
import {byJumping,onFoot,type Ways} from './reach'
import {bays} from '../grape/stage/crossing'
import {climb} from '../grape/stage/hill'
import {bankAt,beyond,ground,start} from '../grape/stage/land'
import {maroon} from './castaway'
import {V} from '../src/math'

let m:ReturnType<typeof maroon>,ways:Ways
// The shrine can only be reached in time with the wind: grape-flames.spec.ts goes there.
// So it is with the second tree, which one reaches by vine. And the hill begins
// a leap behind the causeway: grape-journey.spec.ts makes it.
beforeAll(()=>{m=maroon();m.run.enemies.length=0;const t=performance.now();ways=onFoot(m.run,[m.run.hero.p.clone(),new V(8,9.7,-69.4),onDeck(decks.b,toA,3,.1),climb.at(4.6).setY(1.6)]);process.stdout.write(`grape: ${ways.spots.length} places on foot, ${Math.round(performance.now()-t)} ms\n`)},120000)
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
   it('has a winding stair that he walks up and down, without a leap, wherever he sets his feet',()=>{
      const {run,bot}=maroon(),h=run.hero;run.enemies.length=0
      const spot=(s:number,side:number)=>{const p=climb.at(s,side);p.y=run.floor.surface(p.x,p.z,p.y+.7);return p}
      for(const side of [0,-.8,.8,-.4,.4]){
         h.set(spot(4.6,side).setY(spot(4.6,side).y+.02),0)
         for(const up of [true,false])for(let k=0;k<=54;k++){
            const s=up?5+.5*k:32-.5*k,p=spot(s,side);bot.until(()=>!run.trail.scene&&!run.chat,20)
            bot.go(p.x,-p.z,{near:.3,patience:2});expect(Math.abs(h.p.y-p.y),`${side} at ${s}`).toBeLessThan(.45)
         }
      }
   })
   it('has its vines planted in the terraces, all along',()=>{
      expect(bays.filter(o=>Math.abs(ground(o.x,o.n)-o.y)>.28).map(o=>[o.x,o.n,ground(o.x,o.n)-o.y].map(v=>+v.toFixed(2)).join())).toEqual([])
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
      // Along the road and over the log.
      bot.walk(ways,new V(-57.4,1.5,12)).walk(ways,mama,{near:1.5}).until(()=>brood.complete,6).act('mama')
      expect(run.journal.flags.has('muscat')).toBe(true)
      const star=run.book.items.find(o=>o.id==='star1')!.at;bot.go(star.x,-star.z,{near:.3}).wait(.2)
      expect(run.journal.inventory.has('star1')).toBe(true)
      expect(run.errands.list.find(e=>e.id==='muscat')!.done(run)).toBe(true)
      expect(run.falls).toBe(0)
   },30000)
})

// The valley ends in rock. The line behind it is only there for whoever gets
// past that, and nobody is to run into it where he sees open ground.
it('is closed by rock all round, and never by something one cannot see',()=>{
   const X=Math.sin,N=Math.cos,open:string[]=[]
   const out=(x0:number,n0:number,b:number,r0:number,far:number)=>{
      let r=r0;const at=(q:number)=>ground(x0+X(b)*q,n0+N(b)*q);let y=at(r)
      for(;r<far;r+=.045){
         if(beyond(x0+X(b)*r,n0+N(b)*r,y)>0){
            // With rock before his nose it is the rock that stops him.
            if(at(r+1.1)-y<.9)open.push(`${(b*180/Math.PI).toFixed(0)}°: ${(x0+X(b)*r).toFixed(1)}, ${(n0+N(b)*r).toFixed(1)}, ${y.toFixed(1)}`);return}
         const q=at(r+.045);if(q>y+.121||at(r+.216)>y+.287)return
         y=q
      }
   }
   for(let d=0;d<360;d++)out(0,0,d*Math.PI/180,bankAt(d*Math.PI/180)-1.6,130)
   // And from the ledge he arrives on.
   for(let d=95;d<=270;d+=5)out(start.x,-start.z-1,d*Math.PI/180,2,20)
   // Or from the road down to the lake, wherever he leaves it.
   for(let k=0;k<=1;k+=.1)for(let d=0;d<360;d+=6)out(4+3*k,-85+14*k,d*Math.PI/180,1,20)
   // And from everything that lies or stands on open ground.
   for(const o of [...m.run.book.places,...m.run.book.items])if(Math.abs(ground(o.at.x,-o.at.z)-o.at.y)<1.3)for(let d=0;d<360;d+=6)out(o.at.x,-o.at.z,d*Math.PI/180,.3,45)
   expect(open).toEqual([])
})
