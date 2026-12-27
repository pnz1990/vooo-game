import {expect,test} from 'vitest'
import {at,type V} from '../src/math'
import {neutral,type Orders} from '../src/gameplay/player'
import {Notebook,saveKey,type StoragePort} from '../src/level/journey'
import {Trial,terrace} from '../workshop/trial'

function storage(){
   const items=new Map<string,string>()
   return {items,getItem:(key:string)=>items.get(key)??null,setItem:(key:string,value:string)=>{items.set(key,value)},removeItem:(key:string)=>{items.delete(key)}} satisfies StoragePort&{items:typeof items}
}

class Walk {
   constructor(readonly r:Trial){}
   until(done:()=>boolean,move:()=>Partial<Orders>=()=>({}),limit=900){
      for(let n=0;n<limit;n++){
         if(done())return
         this.r.step({...neutral(),...move()})
      }
      const {hero,goal,jan}=this.r
      throw Error([goal,hero.p.toArray().map(x=>x.toFixed(2)),jan.phase].join(' at '))
   }
   to(x:number,n:number,within=.28){
      const p=this.r.hero.p
      this.until(()=>Math.hypot(x-p.x,n+p.z)<within,()=>{
         const a=Math.atan2(x-p.x,n+p.z)
         return {east:Math.sin(a),north:Math.cos(a)}
      })
   }
   button(o:Partial<Orders>){this.r.step({...neutral(),...o})}
   ring(p:V){this.to(p.x,-p.z,1.3);this.button({interact:true})}
}

test('walk the complete workshop using only player inputs, save and reopen it',()=>{
   const store=storage(),r=new Trial(store),w=new Walk(r)
   w.to(-1.5,5)
   expect(r.journal.flags.has('sun')).toBe(true)
   for(const s of r.floor.spans){
      for(let d=0;d<=s.road.length;d+=1){const p=s.road.at(d);w.to(p.x,-p.z)}
   }
   w.to(-1,18)
   w.to(-3,20)
   w.ring(r.posts[1])
   expect(r.order.progress).toBe(0)
   for(const p of r.posts)w.ring(p)
   expect(r.ready).toBe(true)
   w.to(2,29.3)
   w.until(()=>r.hero.p.y>=terrace.y1)
   w.to(2,32.5,.43)
   w.until(()=>r.talking,()=>({north:1}))
   expect(r.jan.story).toBe('before')
   w.button({interact:true})
   for(let i=0;i<2;i++){
      w.until(()=>r.jan.phase==='bow',()=>({guard:true}))
      w.to(2,38.6,.29)
      w.button({jump:true})
      w.until(()=>r.jan.hp===1-i)
   }
   w.until(()=>r.jan.story==='after')
   w.button({interact:true})
   w.to(2,37.1)
   expect(r.done).toBe(true)
   expect(r.journal.hearts).toBe(4)
   r.save()
   expect(Array.from(store.items.keys())).toEqual([saveKey(r.map.id)])
   const next=new Trial(store)
   expect(next.done).toBe(true)
   expect(next.jan.phase).toBe('friend')
   expect(next.jan.collect()).toBe(false)
   expect(next.hero.p.y).toBe(terrace.y1)
})
test('a fall on either bank restores footing and a stable camera target',()=>{
   const r=new Trial(),w=new Walk(r)
   w.until(()=>!!r.spill,()=>({east:1,north:-.24}))
   w.until(()=>!r.down)
   expect(r.hero.p).toEqual(r.floor.place(r.map.spawn))
   r.trail.unlock({id:'bank'})
   r.hero.set(at(18,24,.04))
   w.until(()=>!!r.spill);w.until(()=>!r.down)
   expect(r.hero.p).toEqual(r.floor.place([0,18.08]))
   expect(r.hero.p).toEqual(r.hero.last)
})
test('a saved practice session cannot touch campaign progress or another draft',()=>{
   const s=storage()
   s.setItem('story','safe')
   s.setItem(saveKey('workshop'),'{bad')
   const a=new Notebook('workshop',s)
   a.flags.add('container');a.save()
   const b=new Notebook('another',s)
   expect(b.flags.has('container')).toBe(false)
   b.save();a.erase()
   expect([...s.items.keys()]).toEqual(['story',saveKey('another')])
   expect(new Notebook('workshop',s).maxHearts).toBe(3)
   expect(new Notebook('another').save()).toBeUndefined()
})
