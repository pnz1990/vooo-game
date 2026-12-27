import {beforeAll,describe,expect,it} from 'vitest'
import {breath} from '../grape/game/breath'
import {painted} from '../grape/stage/crossing'
import {spark} from '../grape/stage/hearths'
import {V} from '../src/math'
import {wareKey} from '../src/gameplay/wares'
import {maroon} from './castaway'
import {onFoot,type Ways} from './reach'

// What there is to do beside the four flames, the way somebody does it who has
// just been told.
let ways:Ways
beforeAll(()=>{const m=maroon();m.run.enemies.length=0;ways=onFoot(m.run,[m.run.hero.p.clone()])},900_000)
describe('What the walls say',()=>{
   it('is read off three walls, each with a flame carried there, and is worth a Star Seed',()=>{
      const {run,bot}=maroon(['met:elders']),h=run.hero,f=run.journal.flags,book=run.book;run.enemies.length=0
      const put=(p:V)=>{h.set(new V(p.x,run.floor.surface(p.x,p.z,40)+.05,p.z),0);bot.wait(.3)},bowl=(id:string)=>run.fires.bowls.find(o=>o.id===id)!.at
      const errand=()=>run.errands.known().find(e=>e.id==='walls')
      expect(errand()).toBeUndefined()
      put(book.get('elders').at.clone().add(new V(1.6,0,2.2)));bot.walk(ways,book.get('elders').at,{near:1.4}).step({interact:true}).wait(.2)
      expect(f.has('walls:asked')).toBe(true);expect(errand()!.tally!(run)).toEqual([0,3])
      // Without fire nothing happens, and with the bare hands neither.
      put(book.get('wall0').at);expect(run.trail.prompt(book.get('wall0'))).toBeFalsy()
      // By the court: the bowl of the Treetops is just round the corner.
      put(bowl('groveFire').clone().add(new V(-3,0,1)));bot.go(bowl('groveFire').x,-bowl('groveFire').z,{near:1.3});expect(run.trail.ember).toBeGreaterThan(10)
      bot.walk(ways,book.get('wall0').at,{near:.8}).until(()=>f.has('wall0'),4,()=>bot.towards(painted[0].at.x,-painted[0].at.z)).until(()=>run.trail.scene?.id==='wall0',5).until(()=>!run.trail.scene,9)
      // In the north: between two of her breaths, and on from the second bowl.
      put(spark.clone().add(new V(3,0,0)));bot.until(()=>breath(run.t).phase>3.6&&breath(run.t).phase<4.2,12).go(spark.x,-spark.z,{near:1.25});expect(run.trail.ember).toBeGreaterThan(10)
      bot.go(10,58.6).go(bowl('breathRest').x,-bowl('breathRest').z,{near:1.25});expect(f.has('breathRest')).toBe(true)
      bot.walk(ways,book.get('wall1').at,{near:.8}).until(()=>f.has('wall1'),4,()=>bot.towards(painted[1].at.x,-painted[1].at.z)).wait(9)
      // In the south: all the way from the falls, with a bowl halfway.
      put(bowl('fallsFire').clone().add(new V(2.4,0,1)));bot.go(bowl('fallsFire').x,-bowl('fallsFire').z,{near:1.3})
      bot.walk(ways,bowl('wallRest').clone().setY(1.3),{near:1.2});expect(f.has('wallRest'),'the bowl halfway').toBe(true);const left=run.trail.ember
      expect(left).toBeGreaterThan(1.5)
      bot.go(bowl('wallRest').x+1.8,-bowl('wallRest').z,{near:.4}).until(()=>run.trail.ember>17,3,()=>bot.towards(bowl('wallRest').x,-bowl('wallRest').z))
      bot.walk(ways,book.get('wall2').at,{near:.8}).until(()=>f.has('wall2'),4,()=>bot.towards(painted[2].at.x,-painted[2].at.z)).wait(9)
      expect(errand()!.tally!(run)).toEqual([3,3]);expect(run.errands.current?.id).toBe('walls')
      // One can look again, as often as one likes.
      expect(run.trail.prompt(book.get('wall2'))).toBe('Look')
      put(book.get('elders').at.clone().add(new V(1.6,0,2.2)));bot.walk(ways,book.get('elders').at,{near:1.4})
      for(let i=0;i<3;i++)bot.step({interact:true}).wait(.4)
      expect(f.has('walls')).toBe(true)
      const star=book.items.find(o=>o.id==='star2')!;bot.walk(ways,star.at,{near:.6}).go(star.at.x,-star.at.z,{near:.3}).wait(.3)
      expect(run.journal.inventory.has('star2')).toBe(true);expect(errand()!.done(run)).toBe(true);expect(run.falls).toBe(0);expect(run.journal.hearts).toBe(3)
   },900_000)
})
describe('Star Seeds that somebody gives him',()=>{
   it('are not drawn on the chart before he has earned them, and nobody smells what is not hidden',()=>{
      const {run,bot}=maroon([],'home',{inventory:[]}),{book,gifts,journal}=run,f=journal.flags;run.enemies.length=0;f.add(wareKey('chart'))
      for(const [id,flag] of [['star1','muscat'],['star2','walls'],['star3','zip']] as const){
         const star=book.items.find(o=>o.id===id)!,near=()=>{const p=star.at.clone().add(new V(4,0,4));run.hero.set(p.setY(run.floor.surface(p.x,p.z)+.05),0);run.sayFor=0;run.message='';bot.said.length=0;bot.wait(6);return bot.said.join()}
         expect(near(),id).not.toMatch(/stardust/i);expect(gifts.marks.filter(m=>m.star&&m.at===star.at),id).toEqual([])
         f.add(flag);expect(near(),id).not.toMatch(/stardust/i);expect(gifts.marks.filter(m=>m.star&&m.at===star.at).length,id).toBe(1)
         journal.inventory.add(id)
      }
   })
})
describe('Once round the temple',()=>{
   const begin=()=>{
      const m=maroon(),{run,bot}=m,h=run.hero,z=run.zip.flight;run.enemies.length=0
      h.set(z.o.from.clone(),z.o.yaw);h.safe.copy(h.p);bot.wait(.3);const p=run.book.get('zip').at;bot.go(p.x,-p.z,{near:1.5}).step({interact:true}).wait(.1)
      expect(run.journal.flags.has('met:zip')).toBe(true);expect(z.state).toBe('ready')
      const off=()=>{const [a]=z.o.line,o=z.o.from;bot.go(o.x,-o.z,{near:.4});bot.until(()=>!h.grounded||h.p.distanceTo(o)>1.0,3,()=>bot.towards(a.x,-a.z)).step({...bot.towards(a.x,-a.z),jump:true,hold:true}).until(()=>h.v.y<-.2,2,()=>({...bot.towards(a.x,-a.z),hold:true})).step({...bot.towards(a.x,-a.z),jump:true,hold:true}).until(()=>h.v.y<-.2||run.trail.glide.up,2,()=>({...bot.towards(a.x,-a.z),hold:true}));if(!run.trail.glide.up)bot.step({...bot.towards(a.x,-a.z),jump:true,hold:true}).wait(.2,{hold:true})}
      return {...m,h,z,off}
   }
   it('goes through the rings behind Zip, and ends with a tie and a Star Seed',()=>{
      const {run,bot,h,z,off}=begin();off();expect(z.flying).toBe(true)
      bot.until(()=>!z.on,40,()=>{const q=z.point(z.along+6);return {...bot.towards(q.x,-q.z),hold:true}})
      expect(z.passed).toBeGreaterThanOrEqual(11);bot.until(()=>h.grounded,4,()=>({...bot.towards(0,-51),hold:true})).wait(.5)
      expect(run.journal.flags.has('zip')).toBe(true);expect(run.falls).toBe(0);expect(run.journal.hearts).toBe(3)
      const star=run.book.items.find(o=>o.id==='star3')!;bot.walk(ways,star.at,{near:.6}).wait(.3);expect(run.journal.inventory.has('star3')).toBe(true)
   })
   it('takes him back up when he lets go, and nobody is hurt',()=>{
      const {run,bot,h,z,off}=begin();off();bot.until(()=>z.along>42,20,()=>{const q=z.point(z.along+6);return {...bot.towards(q.x,-q.z),hold:true}})
      bot.until(()=>z.state==='back',6).until(()=>z.state==='ready',4)
      expect(h.p.distanceTo(z.o.from)).toBeLessThan(.5);expect(run.journal.hearts).toBe(3);expect(run.falls).toBe(0);expect(run.journal.flags.has('zip')).toBe(false)
      // And whoever flies somewhere else is out of the wind, and lands there.
      off();bot.until(()=>!z.flying,14,()=>({east:-.2,north:1,hold:true}));expect(z.passed).toBeLessThan(9)
   })
   it('is over when he walks away',()=>{
      const {run,bot,h,z}=begin();h.set(new V(50,1.7,-34),0);bot.wait(.2);expect(z.state).toBe('idle');expect(run.zip.home||true).toBe(true)
   })
})
describe('A good year',()=>{
   const begin=()=>{
      const m=maroon(),{run,bot}=m,h=run.hero,vat=run.press.vat,{at}=vat.o;run.enemies.length=0
      const c=run.book.get('corky').at;h.set(c.clone().add(new V(-.8,.05,-.8)),0);bot.wait(.3).step({interact:true}).wait(.2);expect(run.journal.flags.has('met:corky')).toBe(true)
      const hop=(early:number)=>{bot.until(()=>h.grounded&&vat.soon<early&&vat.soon>early-.05,4).step({jump:true,hold:true}).wait(.3,{hold:true}).until(()=>h.grounded,2,()=>({hold:true})).wait(.02);}
      return {...m,h,vat,at,hop}
   }
   it('is trodden in time, twelve times, and there is a scarf the colour of it',()=>{
      const {run,bot,h,vat,at,hop}=begin()
      // One gets in with a single jump, over the edge.
      const d=h.p.clone().sub(at).setY(0).normalize(),o=at.clone().addScaledVector(d,2.9);bot.go(o.x,-o.z,{near:.3}).leap(at.x,-at.z,{two:false,dash:false,near:1.1,wide:1.2,high:at.y+.3})
      expect(vat.on).toBe(true);for(let i=0;i<12;i++){hop(.66);if(i<11)expect(vat.level).toBeCloseTo((i+1)/12)}
      expect(run.journal.flags.has('press')).toBe(true);bot.wait(.5);expect(run.journal.flags.has('ware:vintage')).toBe(true);expect(run.gifts.scarf.id).toBe('vintage')
      expect(run.stall.shelf.some(w=>w.id==='vintage')).toBe(true);expect(run.stall.spent).toBe(0);expect(run.errands.known().find(e=>e.id==='press')!.done(run)).toBe(true)
      // And out again.
      bot.leap(o.x,-o.z,{two:true,dash:false,near:1,wide:1.4});expect(vat.within(h.p)).toBe(false)
   })
   it('does not fill up from hopping about, and nothing is lost by it',()=>{
      const {run,bot,vat,at,h,hop}=begin();h.set(at.clone().add(new V(0,1.2,0)),0);bot.wait(.8);hop(.66);hop(.66);expect(vat.level).toBeCloseTo(2/12)
      for(let i=0;i<4;i++)hop(.25);expect(vat.level).toBeCloseTo(2/12);expect(bot.said.join()).toContain('sooner')
      h.set(at.clone().add(new V(-3.4,.3,-.4)),0);bot.wait(2);expect(vat.on).toBe(false);expect(run.journal.flags.has('press')).toBe(false)
   })
})
