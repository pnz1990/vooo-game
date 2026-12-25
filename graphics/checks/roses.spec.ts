import {describe,expect,it} from 'vitest'
import {Run as Berry} from '../berry/game/run'
import {Floor as BerryFloor} from '../berry/game/floor'
import {Directory as BerryBook} from '../berry/game/places'
import {giftOf,Journal as BerryJournal} from '../src/gameplay/journal'
import {neutral,type Orders} from '../src/gameplay/player'
import {flightTime,gale,length} from '../src/gameplay/blade'
import {cageRadius,roses} from '../src/gameplay/roses'
import {Run as Volcano} from '../volcano/game/run'
import {Floor as VolcanoFloor} from '../volcano/game/floor'
import {Directory as VolcanoBook} from '../volcano/game/places'
import {Journal as VolcanoJournal} from '../volcano/game/journal'
import {Run as Cherry} from '../cherry/game/run'
import {Floor as CherryFloor} from '../cherry/game/floor'
import {Directory as CherryBook} from '../cherry/game/places'
import {Journal as CherryJournal} from '../cherry/game/journal'

// The three chests behind briars, on the three islands before the factory.
const tick=1/120
const make={
   berry:()=>new Berry(new BerryFloor(new BerryBook()),new BerryJournal()),
   volcano:()=>new Volcano(new VolcanoFloor(new VolcanoBook()),new VolcanoJournal()),
   cherry:()=>new Cherry(new CherryFloor(new CherryBook()),new CherryJournal())
}
type Any=ReturnType<typeof make.cherry>
const start=(name:keyof typeof make,...flags:string[])=>{
   const run=make[name]() as unknown as Any,chest=run.trail.rose.chest.at
   run.journal.completed=chest&&(run.trail.rose.chest as unknown as {area:number}).area
   for(const f of flags)run.journal.flags.add(f)
   for(const e of run.enemies)e.hit=9
   return {run,chest}
}
const step=(run:Any,o:Partial<Orders>={},s=tick)=>{for(let t=0;t<s-1e-9;t+=tick){run.step({...neutral(),...o,...(t?{jump:false,interact:false,shoot:false}:{})} as never);run.sounds.length=0}}
const beside=(run:Any,chest:{x:number;y:number;z:number},a:number,d:number)=>{const x=chest.x+Math.sin(a)*d,z=chest.z+Math.cos(a)*d;run.hero.set(run.hero.p.clone().set(x,run.floor.surface(x,z,chest.y+1),z),a+Math.PI);step(run,{},.1);return {east:-Math.sin(a),north:Math.cos(a)}}
describe.each([['berry','rose1'],['volcano','rose2'],['cherry','rose3']] as const)('the briars on %s',(name,gift)=>{
   it('let nobody in who has only a shield, from no side and not from above',()=>{
      const {run,chest}=start(name)
      for(let k=0;k<12;k++){
         const way=beside(run,chest,k*Math.PI/6,2.3)
         step(run,{...way,jump:k%2===1,hold:true},.4);if(k%2)step(run,{...way,jump:true,hold:true},.8)
         expect(Math.hypot(run.hero.p.x-chest.x,run.hero.p.z-chest.z)).toBeGreaterThan(cageRadius-.1)
         expect(run.trail.prompt(run.near as never)).not.toBe('Open chest')
         step(run,{...way,interact:true},.1);expect(run.journal.flags.has(run.trail.rose.chest.id)).toBe(false)
      }
   })
   it('give way to the thorn, and there is a rose in the chest',()=>{
      const {run,chest}=start(name,'gift:sword')
      const way=beside(run,chest,name==='berry'?1.7:.3,2.2)
      expect(run.trail.blade.near?.id).toBe(run.trail.rose.chest.id+':cut')
      step(run,{shoot:true},.3);expect(run.trail.rose.shut).toBe(false)
      step(run,{},1)
      for(let k=0;k<200&&run.trail.prompt(run.near as never)!=='Open chest';k++)step(run,way)
      const reach=run.trail.blade.reach
      step(run,{interact:true});expect(run.journal.has(gift)).toBe(true);expect(run.message).toContain('rose')
      expect(run.trail.blade.reach).toBeGreaterThan(reach)
   })
})
it('sends out petals with three roses and every heart, and only then',()=>{
   const {run,chest}=start('cherry','gift:sword'),{blade}=run.trail
   const foe=run.enemies.find(e=>!e.hard)!,away=5.2
   const strike=()=>{
      beside(run,chest,Math.PI,4);const h=run.hero.p
      foe.hit=-1;foe.p.set(h.x,h.y,h.z+away)
      run.hero.yaw=0;run.hero.immune=9
      // Something close by to hit, so that he strikes and does not shoot.
      const on=(blade as unknown as {on:{cuts():unknown[]}}).on,cuts=on.cuts
      on.cuts=()=>[{id:'x',at:h.clone().setZ(h.z+1.2).setY(h.y+.9),cut(){}}]
      step(run,{},.05);step(run,{shoot:true},.12);on.cuts=cuts
      const waves=blade.waves.length
      for(let t=0;t<flightTime+.1;t+=tick){foe.p.set(run.hero.p.x,run.hero.p.y,run.hero.p.z+away);step(run)}
      return {waves,hit:foe.hit>=0}
   }
   run.journal.hearts=run.journal.maxHearts
   expect(strike()).toEqual({waves:0,hit:false})
   for(const id of roses)run.journal.flags.add('gift:'+id)
   run.journal.hearts=run.journal.maxHearts-1;expect(strike()).toEqual({waves:0,hit:false})
   run.journal.hearts=run.journal.maxHearts;expect(strike()).toEqual({waves:1,hit:true})
   expect(gale*flightTime).toBeGreaterThan(away);expect(blade.reach).toBeGreaterThan(length+.4)
   expect(blade.waves.length).toBe(0)
})
it.each(['berry','volcano','cherry'] as const)('knows on %s every gift from anywhere',name=>{
   const {run}=start(name)
   for(const gift of new Set(Object.values(giftOf))){run.journal.flags.add('gift:'+gift);expect(run.gifts.has(gift),gift).toBe(true)}
   expect([run.gifts.capped,run.gifts.afloat,run.gifts.lunch]).toEqual([true,true,2])
})
