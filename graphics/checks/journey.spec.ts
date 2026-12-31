import {afterEach,describe,expect,it,vi} from 'vitest'
import {Journal as Berry,gemsOn,hoards,isGem,satchel,satchelKey,slot} from '../src/gameplay/journal'
import {Journal as Volcano} from '../volcano/game/journal'
import {Journal as Cherry} from '../cherry/game/journal'
import {account,after,chapters,coming,current,forget,onward,purse,reachable,started} from '../shell/ledger'
import {keep,settings} from '../shell/settings'

function local(from:Record<string,unknown>={}){
   const slots=new Map(Object.entries(from).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]))
   vi.stubGlobal('localStorage',{getItem:(k:string)=>slots.get(k)??null,setItem:(k:string,v:string)=>slots.set(k,v),removeItem:(k:string)=>slots.delete(k)})
   return slots
}
const page=(o:object={})=>({version:1,completed:0,checkpoint:'home',inventory:[],flags:['awake'],hearts:3,clock:10,...o})
afterEach(()=>vi.unstubAllGlobals())

describe('One journey over three islands',()=>{
   it('takes the hearts he has left from one island to the next',()=>{
      local()
      const berry=Berry.read();berry.hearts=2;berry.clock=5;berry.save()
      const volcano=Volcano.read()
      expect(volcano.hearts).toBe(2)
      volcano.hearts=1;volcano.save()
      expect(Berry.read().hearts).toBe(1)
      expect(Berry.read(true).hearts).toBe(3)
   })
   it('fills them where a container has grown since, and after a defeat',()=>{
      const slots=local()
      const berry=Berry.read();berry.hearts=1;berry.save()
      slots.set(slot('volcano'),JSON.stringify(page({flags:['container']})))
      expect(Berry.read().hearts).toBe(4)
      const again=Berry.read();again.hearts=0;again.save()
      expect(Volcano.read().hearts).toBe(4)
   })
   it('keeps what he bought and wears on every island, and moves it over from an old save',()=>{
      const slots=local({[slot('cherry')]:page({flags:['ware:rose','wear:rose','ware:sip','moss','pies:2','fallChest','denChest','nicheChest','loftChest']})})
      const cherry=Cherry.read()
      expect(cherry.flags.has('ware:rose')).toBe(true)
      cherry.save()
      expect(new Set(satchel()!.flags)).toEqual(new Set(['ware:rose','wear:rose','ware:sip','moss','pies:2']))
      const berry=Berry.read()
      for(const f of ['ware:rose','wear:rose','ware:sip'])expect(berry.flags.has(f)).toBe(true)
      expect([berry.has('magnet'),berry.has('flask'),berry.has('bell'),berry.has('storm')]).toEqual([true,true,false,false])
      // A gift stays on the page where it was found.
      berry.flags.add('sipped');berry.save()
      expect(JSON.parse(slots.get(slot('berry'))!).flags.some((f:string)=>f.startsWith('gift:'))).toBe(false)
      expect(Cherry.read().flags.has('sipped')).toBe(true)
      slots.delete(slot('cherry'))
      expect(Berry.read().has('magnet')).toBe(false)
      expect(Berry.read().flags.has('ware:rose')).toBe(true)
   })
   it('has one purse: gems from everywhere, less what was spent',()=>{
      const slots=local({
         [slot('berry')]:page({gems:40}),
         // From before gems were written down: 3 gems, a heart, a seed and a chest of 30.
         [slot('volcano')]:page({inventory:['a0','a1','a2','heart1','chord','star2'],flags:['awake','jam']}),
         [slot('cherry')]:page({gems:20,flags:['ware:rose','pies:1']})
      })
      expect(gemsOn('volcano')).toBe(33)
      expect(purse()).toBe(40+33+20-25-12)
      expect(Berry.read().abroad).toBe(53)
      const cherry=Cherry.read();cherry.gems=21;cherry.save()
      expect(purse()).toBe(57)
      slots.set(slot('berry'),'{')
      expect(purse()).toBe(17)
   })
   it('opens the islands one after the other, and never closes one he has been to',()=>{
      const slots=local()
      expect(chapters.map(o=>reachable(o.name))).toEqual([true,false,false,false,false,false])
      expect([started(),current(),onward()]).toEqual([false,'berry','berry'])
      slots.set(slot('berry'),JSON.stringify(page({flags:['awake','container'],completed:7})))
      expect(chapters.map(o=>reachable(o.name))).toEqual([true,true,false,false,false,false])
      expect([started(),current(),onward()]).toEqual([true,'berry','volcano'])
      slots.delete(slot('berry'));slots.set(slot('cherry'),JSON.stringify(page({completed:2,inventory:['star1','star3']})))
      expect(chapters.map(o=>reachable(o.name))).toEqual([true,true,true,false,false,false])
      expect(account('cherry')).toMatchObject({begun:true,healed:false,lit:2,of:5,seeds:2})
      expect(current()).toBe('cherry')
      expect(reachable('cherry',true)).toBe(false)
      Cherry.read().save()
      // Whoever has been to the last one, by its address, may go everywhere.
      slots.set(slot('grape'),JSON.stringify(page({flags:['awake','container']})))
      expect(chapters.map(o=>reachable(o.name))).toEqual([true,true,true,true,true,true])
      expect([current(),after('banana')?.name,after('grape')?.name,after('cotton')]).toEqual(['cherry','grape','cotton',undefined])
      expect(forget()).toBe(true)
      expect([started(),slots.has(satchelKey()),slots.size]).toEqual([false,false,0])
   })
   it('keeps sound and camera preferences and ignores old picture settings',()=>{
      const slots=local({'vooo.berry.light':[2,true,'manual']})
      expect(settings()).toEqual({mute:true,camera:'manual'})
      keep({mute:true,camera:'manual'})
      expect(settings()).toEqual({mute:true,camera:'manual'})
      keep({mute:false,camera:'auto'})
      expect(settings()).toEqual({mute:false,camera:'auto'})
      slots.set('vooo.settings.v1','nonsense')
      expect(settings()).toEqual({mute:false,camera:'auto'})
   })
})
describe('What is a gem',()=>{
   it('agrees with every island',async()=>{
      const [a,b,c,d,e,f,{raise}]=await Promise.all([import('../berry/game/places'),import('../volcano/game/places'),import('../cherry/game/places'),import('../banana/game/places'),import('../grape/game/places'),import('../cotton/game/places'),import('../volcano/stage/mountain')])
      const check=(items:readonly {id:string;kind:string}[])=>{for(const o of items)expect([o.id,isGem(o.id)]).toEqual([o.id,o.kind==='gem'])}
      check(new a.Directory().items);raise();check(new b.Directory().items);check(new c.Directory().items);check(new d.Directory().items);check(new e.Directory().items);check(new f.Directory().items)
      expect(Object.keys(hoards)).toEqual([...chapters,...coming].map(o=>o.name))
   })
})
