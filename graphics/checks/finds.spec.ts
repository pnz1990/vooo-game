import {expect,it} from 'vitest'
import {Directory as Berry} from '../berry/game/places'
import {Directory as Volcano} from '../volcano/game/places'
import {Directory as Cherry} from '../cherry/game/places'
import {Directory as Banana} from '../banana/game/places'
import {Directory as Grape} from '../grape/game/places'
import {gold,presents} from '../grape/game/places'
import {Directory as Cotton,gold as cottonGold,presents as cottonPresents} from '../cotton/game/places'
import {found} from '../shell/bag'
import {hoards,giftOf,Journal} from '../src/gameplay/journal'
import {bodies} from '../banana/stage/plan'
import {openings} from '../banana/stage/mailroom'
import {courses} from '../banana/game/tubes'
import {cutout,type Flat} from '../src/art/cutout'
import {spills} from '../banana/stage/spills'
import {V} from '../src/math'
import {begin,Hand} from './foreman'

it('names whatever he holds up, on every island, and says what a gift is for',()=>{
   const list:[keyof typeof hoards,{places:readonly {id:string;kind:string;text:string}[]}][]=[['berry',new Berry()],['volcano',new Volcano()],['cherry',new Cherry()],['banana',new Banana()],['grape',new Grape()],['cotton',new Cotton()]]
   for(const [isle,book] of list)for(const o of book.places){
      if(!['chest','wheel','thorn','prize'].includes(o.kind))continue
      const own=isle==='grape'?{gold,presents}:isle==='cotton'?{gold:cottonGold,presents:cottonPresents}:undefined,text=o.text||(own?.presents[o.id]?.name??''),t=found({id:o.id,text},own?own.gold[o.id]??0:hoards[isle][o.id]??0)
      expect(t.name,isle+' '+o.id).toMatch(/\w{3}/);expect(t.name).not.toBe('A surprise')
      if(giftOf[o.id]&&!/gems/.test(t.name))expect(t.does,isle+' '+o.id).toMatch(/\w/)
   }
})
it('lets nobody at the chest in the briars before they are cut, neither through them nor over them',()=>{
   const h=begin('lift','light2','sword','doorCut','gift:boots'),{run}=h,{hero}=run,o=run.book.get('cageChest')
   hero.leaps=3
   for(let k=0;k<16;k++)for(const jumps of [0,3]){
      const a=k*Math.PI/8,x=o.at.x+Math.sin(a)*2.7,z=o.at.z+Math.cos(a)*2.7
      if(z>27.6||z<11.6)continue
      hero.set(new V(x,o.at.y,z),0)
      for(let t=0;t<110;t++){
         const left=t%16===0&&t/16<jumps
         h.step({...h.towards(o.at.x,-o.at.z),jump:left,hold:true,interact:t>70&&t%7===0})
         expect(run.near?.id).not.toBe('cageChest')
         expect(Math.hypot(hero.p.x-o.at.x,hero.p.z-o.at.z),'he is in the cage').toBeGreaterThan(1.1)
      }
   }
   expect(run.journal.flags.has('cageChest')).toBe(false)
})
it('has a hole wherever a tube goes through a floor, and nowhere else',()=>{
   const p=new V();let seen=0
   for(const b of bodies){
      if(b.look!=='plank'&&b.look!=='steel'||b.y1<30||b.x1-b.x0<2)continue
      const holes=openings(b)
      for(const c of courses)for(let s=0,was=c.point(0,new V()).y;s<c.long;s+=.05){
         c.point(s,p);const n=-p.z
         if((was-b.y1)*(p.y-b.y1)<0&&p.x>b.x0&&p.x<b.x1&&n>b.n0&&n<b.n1){
            seen++
            const inside=holes.some(h=>h.every((a,i)=>{const e=h[(i+1)%h.length];return (e[0]-a[0])*(n-a[1])-(e[1]-a[1])*(p.x-a[0])>0}))
            expect(inside,`${c.o.id} through the floor at ${b.y1}`).toBe(true)
         }
         was=p.y
      }
   }
   expect(seen).toBe(3)
   const area=(q:readonly Flat[])=>q.reduce((s,[x,y],i)=>{const [a,b]=q[(i+1)%q.length];return s+x*b-a*y},0)/2
   const left=cutout([[0,0],[4,0],[4,4],[0,4]],[[[1,1],[2,1],[2,2],[1,2]]])
   expect(left.reduce((s,q)=>s+area(q),0)).toBeCloseTo(15,5)
})
it('makes him slide on oil until he wears the Grip Soles, and they lie behind it',()=>{
   const run=(soled:boolean)=>{
      const h=begin(...soled?['hallChest']:[]),o=spills[3];h.run.enemies.forEach(e=>{e.hit=9})
      h.run.hero.set(new V(o.x-o.r-1,o.y,-o.n),0);h.step({east:1},55);const at=h.run.hero.p.x;h.step({},40)
      return {on:h.run.hero.p.x-at,said:h.said.join(' ')}
   }
   const bare=run(false),soled=run(true)
   expect(bare.on).toBeGreaterThan(soled.on*2.5);expect(bare.said).toContain('oil');expect(soled.said).toContain('Grip Soles')
   for(const o of spills)expect(new Hand().run.floor.surface(o.x,-o.n,o.y+.5),`oil at ${o.x}, ${o.n}`).toBeCloseTo(o.y,1)
})
it('takes nothing away from somebody who opened those chests before they changed places',()=>{
   const old=new Journal({version:1,completed:1,checkpoint:'light1',inventory:[],flags:['yardChest','dockChest'],hearts:3,clock:1},'banana')
   expect(['soles','lunch','cogs'].map(g=>old.has(g))).toEqual([true,true,true])
   const next=new Journal(old.snapshot(),'banana');expect(next.has('soles')).toBe(true)
   const fresh=new Journal(undefined,'banana');fresh.flags.add('yardChest');expect(new Journal(fresh.snapshot(),'banana').has('soles')).toBe(false)
})
