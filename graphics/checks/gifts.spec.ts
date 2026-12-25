import {describe,expect,it,vi} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {Journal as Berry,carried} from '../src/gameplay/journal'
import {Journal} from '../cherry/game/journal'
import {presents,pull,squall} from '../cherry/game/gifts'
import {tick,type Orders,type Run} from '../cherry/game/run'
import {V} from '../src/math'
import {fresh} from './orchard'

const all=Object.keys(presents),open=['sling','cloudBell','pondBell','highBell','orchardGate','rootDoor','caps','sealLight','sealGlow','bloom','parasol']
const wait=(run:Run,seconds:number,more:Partial<Orders>={})=>{for(let i=0;i<seconds/tick;i++){run.step({...neutral(),...more} as Orders,tick);if(run.trail.prize)run.trail.prize=undefined}}
const beside=(run:Run,id:string)=>{
   const o=run.book.get(id),a=o.angle??0,x=o.at.x+1.2*Math.sin(a),z=o.at.z+1.2*Math.cos(a)
   run.hero.set(new V(x,run.floor.surface(x,z,o.at.y+1),z),Math.atan2(o.at.x-x,o.at.z-z));return o
}
describe('What the chests hold',()=>{
   it('is something to use, in every one of them, and never a handful of gems',()=>{
      const run=fresh('light1',5,[...open.filter(k=>k!=='sling'&&k!=='parasol'),'roseCloud:cut'],5),chests=run.book.places.filter(o=>o.kind==='chest')
      expect(chests.map(o=>o.id).filter(id=>!presents[id]).sort()).toEqual(['parasol','roseCloud','sling'])
      for(const o of chests){
         beside(run,o.id)
         const coins=run.coins
         run.trail.interact(o)
         expect(run.trail.prize?.id,o.id).toBe(o.id)
         expect(run.coins).toBe(coins)
         expect(run.message.length,o.id).toBeGreaterThan(20)
         expect(run.message.length,o.id).toBeLessThan(87)
         run.trail.prize=undefined
      }
      expect(run.gifts.bag.map(o=>o.name)).toEqual(['Treasure Bell','Magnet Blossom','Dew Flask','Cherry Twins','Storm Buckler','Comet Scarf','Heart Petals 4 / 4'])
   })
   it('is there for a save that opened them long ago, which is told once',()=>{
      const old=fresh('light1',5,all,5)
      expect(old.gifts.has('magnet')&&old.gifts.has('twins')&&old.gifts.dew).toBe(1)
      expect(old.journal.petals).toBe(4)
      expect(old.gifts.late()).toBe(true)
      expect(old.gifts.late()).toBe(false)
      expect(fresh('light1').gifts.late()).toBe(false)
   })
   it('grows a heart out of four petals, in any order, and takes it to every island',()=>{
      const run=fresh('light1',5,open,5),ids=all.filter(id=>presents[id].gift==='petal')
      expect(ids).toHaveLength(4)
      run.journal.hearts=1
      const before=run.journal.maxHearts
      for(const [i,id] of [ids[2],ids[0],ids[3],ids[1]].entries()){
         run.trail.interact(beside(run,id));run.trail.prize=undefined
         expect(run.journal.petals).toBe(i+1)
         expect(run.journal.maxHearts).toBe(before+Number(i===3))
         expect(run.journal.hearts).toBe(i===3?before+1:1)
      }
      const slots=new Map([['vooo.cherry.journal.v1',JSON.stringify({version:1,flags:ids,inventory:[]})]])
      vi.stubGlobal('localStorage',{getItem:(k:string)=>slots.get(k)??null,setItem:(k:string,v:string)=>slots.set(k,v)})
      expect(carried('berry')).toBe(1);expect(Berry.read().maxHearts).toBe(4)
      // Here it is in the page itself, and not counted a second time.
      expect(carried('cherry')).toBe(0);expect(Journal.read().maxHearts).toBe(4)
      slots.set('vooo.cherry.journal.v1',JSON.stringify({version:1,flags:ids.slice(1),inventory:[]}))
      expect(Berry.read().maxHearts).toBe(3)
      vi.unstubAllGlobals()
   })
})
describe('What they are good for',()=>{
   it('the blossom draws gems out of the air, and leaves hearts for whoever needs them',()=>{
      const run=fresh('light1',1,open,5),h=run.hero,gem=run.book.items.find(o=>o.id==='lamp2')!,home=gem.at.clone()
      const stand=()=>{const x=home.x+2.6,z=home.z;h.set(new V(x,run.floor.surface(x,z,home.y+1),z),0)}
      stand();wait(run,1.2)
      expect(run.journal.inventory.has(gem.id)).toBe(false)
      run.journal.flags.add('fallChest')
      expect(home.distanceTo(h.p)).toBeLessThan(pull)
      wait(run,.9)
      expect(run.journal.inventory.has(gem.id)).toBe(true)
      const heart=run.book.items.find(o=>o.id==='rootHeart')!,from=heart.at.clone()
      run.journal.hearts=run.journal.maxHearts
      h.set(new V(from.x+2.4,run.floor.surface(from.x+2.4,from.z,from.y+1),from.z),0);wait(run,.8)
      expect(heart.at.distanceTo(from)).toBe(0)
      run.journal.hearts=1;wait(run,.8)
      expect(run.journal.hearts).toBeGreaterThan(1)
   })
   it('the flask catches him once, and a lantern fills it again',()=>{
      const run=fresh('light1',1,[...open,'denChest'],5),j=run.journal,sting=()=>{run.hero.immune=0;j.hearts=1;run.hurt(run.hero.p.clone().add(new V(.5,0,0)),false,1)}
      wait(run,.2)
      sting()
      expect(run.down).toBeLessThanOrEqual(0);expect(j.hearts).toBe(3);expect(run.gifts.dew).toBe(0)
      const lamp=beside(run,'lampLight')
      expect(lamp.kind).toBe('lantern')
      wait(run,.5);expect(run.gifts.dew).toBe(1)
      wait(run,3);j.flags.add('sipped');sting()
      expect(run.down).toBeGreaterThan(0)
   })
   it('the twins hit two things with one pull',()=>{
      const run=fresh('light1',1,open,5)
      const shots=(flag:boolean)=>{run.trail.shots.length=0;if(flag)run.journal.flags.add('loftChest');beside(run,'lampLight');wait(run,.6);const before=run.shotsFired;run.step({...neutral(),shoot:true} as Orders,tick);let most=0;for(let i=0;i<60;i++){run.step(neutral() as Orders,tick);most=Math.max(most,run.trail.shots.length)};expect(run.shotsFired).toBe(before+1);return most}
      expect(shots(false)).toBe(1);wait(run,1.5);expect(shots(true)).toBe(2)
   })
   it('one bonk with the storm in the shield tosses everything around him',()=>{
      for(const flag of [false,true]){
         const run=fresh('light1',1,[...open,...(flag?['barrowChest']:[])],5,false),h=run.hero,foe=run.enemies.find(e=>e.def.id==='bomb0')!
         run.enemies.length=0;run.enemies.push(foe)
         h.set(foe.p.clone().add(new V(squall-.9,0,0)),Math.PI/2)
         h.p.y=run.floor.surface(h.p.x,h.p.z,h.p.y+1)
         const toss=vi.spyOn(foe,'toss')
         run.step({...neutral(),bonk:true} as Orders,tick);for(let i=0;i<30;i++)run.step(neutral() as Orders,tick)
         expect(toss.mock.calls.length>0).toBe(flag)
      }
   })
   it('the bell knows of a chest nobody has opened, and Pip of a star without it',()=>{
      const near=(run:Run,at:V)=>{
         for(const r of [4,6,8,3.4])for(let k=0;k<16;k++){
            const x=at.x+Math.cos(k*.39)*r,z=at.z+Math.sin(k*.39)*r,y=run.floor.surface(x,z,at.y+2)
            if(Math.abs(y-at.y)<5){run.hero.set(new V(x,y,z),0);wait(run,.1);if(run.hero.grounded&&run.hero.p.distanceTo(at)<11){run.sayFor=0;wait(run,1);return}}
         }
         throw Error('no room')
      }
      const run=fresh('light1',5,[...open,'nookChest'],5),o=run.book.get('fallChest')
      near(run,o.at)
      expect(run.gifts.call?.distanceTo(o.at)).toBe(0)
      expect(run.sounds.some(c=>c.kind==='silverNote')).toBe(true)
      const bare=fresh('light1',5,open,5),star=bare.book.items.find(i=>i.id==='star1')!
      near(bare,o.at);expect(bare.gifts.call).toBeUndefined()
      near(bare,star.at);expect(bare.gifts.call?.distanceTo(star.at)).toBe(0)
   })
})
