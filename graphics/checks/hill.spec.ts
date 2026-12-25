import {expect,it} from 'vitest'
import {V} from '../src/math'
import {Directory,place} from '../berry/game/places'
import {Floor} from '../berry/game/floor'
import {Journal} from '../src/gameplay/journal'
import {Run,range} from '../berry/game/run'
import {neutral,type Orders} from '../src/gameplay/player'
import {cavern,hillRoad} from '../berry/stage/hill'

const setup=()=>{
   const book=new Directory(),floor=new Floor(book)
   const saved=new Journal({version:1,completed:1,checkpoint:'light1',flags:['awake'],inventory:['st2']})
   const r=new Run(floor,saved),h=r.hero
   function idle(seconds:number,orders:Partial<Orders>={}){
     for(let i=0;i<Math.ceil(seconds*120);i++)r.step({...neutral(),...orders})
   }
   function walk(at:V,guard=false,stop=.28){
     for(let i=0;i<336;i++){
       const size=range(at,h.p)
       if(size<stop)break
       const bite=r.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.992)
       r.step({...neutral(),east:(at.x-h.p.x)/size,north:(h.p.z-at.z)/size,guard,jump:bite&&h.grounded,hold:true})
     }
   }
   const marker=(key:string)=>book.get(key).at
   const road=(n:number)=>place(hillRoad(n),n)
   function climb(){
     walk(marker('shield'),false,1.14)
     idle(.11,{interact:true})
     for(const n of [45.31,46.22,47.5,48.53,49.92,51.58,53.1])walk(road(n),n>=46.22)
   }
   return {r,h,book,marker,walk,idle,road,climb}
}

it('reaches the second lantern by way of the Acorn Shield and the upper path',()=>{
   const {r,h,book,marker,walk,idle,road,climb}=setup()
   expect(book.items.filter(d=>d.area===1&&d.kind==='gem')).toHaveLength(59)
   expect(r.enemies.filter(e=>e.def.area===1)).toHaveLength(7)
   expect(r.trail.peas).toHaveLength(3)
   r.mark(book.get('light2'))
   expect(r.journal.checkpoint).toBe('light1')
   climb()
   expect(r.journal.flags.has('shield')).toBe(true)
   expect(r.journal.flags.has('reflected')).toBe(true)
   for(const n of [54.13,55.21,56.39,58.43,60,62.91,64.4,66.07,67.9])walk(road(n),n>=58&&n<=60)
   walk(marker('light2'),false,.81);idle(.26)
   expect(h.p.distanceTo(marker('light2'))).toBeLessThan(2)
   expect(r.falls).toBe(0)
   expect(r.journal.hearts).toBe(3)
   expect(r.journal.completed).toBe(2)
   expect(r.journal.checkpoint).toBe('light2')
   expect(r.seeds).toBe(0)
   const later=new Run(new Floor(book),new Journal(r.journal.snapshot()))
   expect(later.coins).toBe(r.coins)
   expect(later.hero.p.distanceTo(marker('light2'))).toBeLessThan(1.5)
   later.mark(book.get('light1'))
   expect(later.journal.checkpoint).toBe('light2')
})

it('opens the vault from above, burns both webs and can only collect the reward once',()=>{
   const {r,h,book,marker,walk,idle,road,climb}=setup()
   climb()
   walk(marker('wind1'),false,.38)
   idle(2)
   expect(h.p.y).toBeGreaterThan(15)
   walk(marker('cloud'));idle(.35)
   expect(r.journal.flags.has('cloud')).toBe(true)
   for(const n of [55.3,53,51.6,49.4,47.5,46.11,45.44])walk(road(n))
   walk(marker('fire'),false,.89)
   expect(r.trail.ember).toBeGreaterThan(11)
   for(const n of [47.24,49.38,51.02,53.4,55.81])walk(place(cavern(n),n),true)
   expect(r.journal.flags.has('veil1')).toBe(true)
   expect(r.journal.flags.has('veil2')).toBe(true)
   walk(marker('treasury'),true,.96)
   const before=r.coins
   idle(.16,{interact:true})
   expect(r.coins).toBe(before+20)
   for(const n of [58.32,60.17])walk(place(cavern(n),n))
   idle(.24)
   expect(r.seeds).toBe(1)
   expect(r.falls).toBe(0)
   const again=new Run(new Floor(book),new Journal(r.journal.snapshot()))
   expect(again.seeds).toBe(1)
   expect(again.coins).toBe(r.coins)
   again.trail.interact(book.get('treasury'))
   expect(again.coins).toBe(r.coins)
   expect(again.trail.ember).toBe(0)
   expect(again.trail.unlocked(book.get('vault'))).toBe(true)
})

it('keeps the passage locked if the ember goes out or the cloud seal is missing',()=>{
   const {marker,walk,r,h,idle}=setup()
   h.set(marker('fire').clone().add(new V(.58,0,0)))
   idle(.07)
   h.set(place(cavern(47.85),47.85))
   idle(12.3)
   expect(r.trail.ember).toBe(0)
   walk(place(cavern(49.8),49.8))
   expect(-h.p.z).toBeLessThan(48.84)
   expect(r.journal.flags.has('veil1')).toBe(false)
   h.set(place(cavern(57.6),57.6))
   walk(place(cavern(59),59))
   expect(-h.p.z).toBeLessThan(58.33)
   expect(r.seeds).toBe(0)
})
