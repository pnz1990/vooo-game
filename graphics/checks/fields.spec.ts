import {expect,it} from 'vitest'
import {Directory,place} from '../berry/game/places'
import {Journal} from '../src/gameplay/journal'
import {Floor} from '../berry/game/floor'
import {Run,range} from '../berry/game/run'
import {neutral} from '../src/gameplay/player'
import {fieldTrack,ridgeTrack} from '../berry/stage/fields'
import type {V} from '../src/math'

function start(){
   const book=new Directory()
   const j=new Journal({version:1,completed:2,checkpoint:'light2',flags:['awake','shield'],clock:92})
   const r=new Run(new Floor(book),j),h=r.hero
   function walk(to:V,hops:number[]=[],stop=.26){
      for(let t=0;t<240&&range(to,h.p)>stop;t++){
         const bite=r.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.992)
         const d=range(to,h.p)
         r.step({...neutral(),east:(to.x-h.p.x)/d,north:(h.p.z-to.z)/d,hold:true,jump:bite&&h.grounded||hops.includes(t)})
      }
      expect(range(to,h.p),to.toArray().join('/')).toBeLessThan(stop+.1)
   }
   return {r,h,j,book,walk}
}

it('the listening house sits in reach of the second lantern and the melodica unlocks the third',()=>{
   const {r,h,j,book}=start()
   r.mark(book.get('light3'))
   expect(j.completed).toBe(2)
   expect(r.objective().at).toBe(book.get('melodica').at)
   for(let t=0;t<75;t++){
      r.step({...neutral(),east:Math.sin(h.yaw),north:-Math.cos(h.yaw)})
   }
   expect(r.near?.id).toBe('melodica')
   r.step({...neutral(),interact:true})
   expect(j.flags.has('melodica')).toBe(true)
   r.mark(book.get('light3'))
   expect(j.completed).toBe(3)
   const next=new Run(new Floor(book),new Journal(j.snapshot()))
   expect(next.hero.p.distanceTo(book.get('light3').at)).toBeLessThan(1.51)
   expect(next.journal.flags.has('melodica')).toBe(true)
   expect(next.journal.checkpoint).toBe('light3')
})

it.each([false,true])('crosses both streams from the house to the great tree (ridge %s)',ridge=>{
   const {r,j,book,walk}=start()
   expect(book.items.filter(p=>p.area===2&&p.kind==='gem')).toHaveLength(72)
   expect(book.foes.filter(f=>f.area===2)).toHaveLength(12)
   walk(book.get('melodica').at,[],.84)
   r.step({...neutral(),interact:true})
   for(let t=0;t<16;t++)r.step(neutral())
   const low=(x:number)=>place(x,fieldTrack(x))
   if(ridge){
      walk(low(44.44))
      // Up to the brim of the mushroom, which is as wide as it looks.
      walk(book.get('shroom').at,[],.99)
      for(const x of [49.84,51,52.49,54.612,56.163,58.31,60.18,62.72,64.38,66.86,69.63,72.41,74.33,77.46,79.83,82.74]){
         const gap=[54.612,56.163,58.31,66.86,69.63].includes(x)
         walk(place(x,ridgeTrack(x)),gap?[0]:[])
      }
   }else{
      for(const x of [44.34,46.65,48.63,50.22,51.56,52.54])walk(low(x))
      walk(low(52.825),[],.083)
      walk(low(56.863),[0,35])
      for(const x of [58.18,60.71,63.91,64.86,65.753])walk(low(x))
      walk(low(65.887),[],.083)
      walk(low(69.817),[0,35])
      for(const x of [71.44,73.49,76,78.66,81.74,84.271])walk(low(x))
   }
   walk(book.get('light3').at,[],.84)
   for(let t=0;t<55;t++)r.step(neutral())
   expect(j.completed).toBe(3)
   expect(r.falls).toBe(0)
   expect(r.coins).toBeGreaterThan(10)
   expect(j.hearts).toBe(3)
})
