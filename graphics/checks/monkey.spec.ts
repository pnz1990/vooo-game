import {it,vi} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {V,rng} from '../src/math'
import {flood,type Goer} from './seek'

// Somebody without a plan runs and jumps about from every gem, lantern and
// chest of an island. Wherever he gets nowhere for five seconds, every way out
// is tried, and what has none is written down. Not part of the usual run:
//    ISLE=banana SEED=3 SECONDS=120 npx vitest run checks/monkey.spec.ts
// Spots right behind a gate that is still shut, or in a hole that is closed
// just then, are where it was put down, and no traps.
const isle=process.env.ISLE,seed=+(process.env.SEED??1),limit=+(process.env.SECONDS??60),done=+(process.env.DONE??5)
interface Free extends Goer{book:{places:{at:V}[];items:{at:V}[]};floor:{surface(x:number,z:number,y:number):number;contact?:{penetration(p:V):number}};enemies:unknown[]
   trail:{reset():void;prize?:unknown;readonly ride?:unknown;readonly scene?:unknown};teaching?:boolean;trading?:boolean;showEnd?:boolean}
const bring=async():Promise<Free>=>{
   if(isle==='banana'){
      const {begin}=await import('./foreman')
      const h=begin(...'parasol,sling,shield,westSwitch,eastSwitch,feed,light1,press,steam,wheelS,wheelM,wheelL,lift,sword,light2,light3,tunnel,liftUp,shaft,clock,spineOn,light4,pendulum,shifted,roof'.split(',') as never[])
      h.run.journal.completed=done
      return h.run as never
   }
   if(isle==='cherry'){
      const {fresh}=await import('./orchard'),{highest}=await import('./dancer')
      return fresh('light5',5,[...highest,'light1','light2'],6) as never
   }
   if(isle==='grape'){
      const {maroon}=await import('./castaway')
      return maroon(['flameWater','flameBreath','flameStone','flameLeaves','leafTie','leafKnot','shrineOpen','bootsChest','bellWest','bellEast','bellHigh','hallOpen','seen:shadow','zilly','tablet','vines']).run as never
   }
   if(isle==='cotton'){
      const {lower}=await import('./cavern')
      return lower(['cane0','cane1','cane2','works:hill','works:steps','works:coil','moon','bubble','rain','bale','tablet','lullaby','songGate','sheep:0','sheep:1']).run as never
   }
   if(isle==='volcano'){
      const {fresh}=await import('./peak')
      return fresh('light5',5,['smelter','organLight','key1','key2','key3','valve1','bellows','ember','tablet','crucible']) as never
   }
   const {village,Villager}=await import('./villager')
   return new Villager(village(),{version:1,completed:7,checkpoint:'light7',flags:['awake','shield','melodica','tablet','sprout','valve','wind2','wind3','wind4','wind5','moon','sun','garden','cloud','veil1','veil2','songGate']}).run as never
}
it.runIf(isle)('finds no place one cannot get out of',async()=>{
   vi.stubGlobal('matchMedia',()=>({matches:false}))
   const run=await bring(),h=run.hero,r=rng(seed*7919),spots=[...run.book.places,...run.book.items].map(o=>o.at),found:string[]=[],known:V[]=[]
   const end=performance.now()+limit*1000
   let walks=0,steps=0,tried=0
   run.trail.reset();run.enemies.length=0
   while(performance.now()<end){
      const s=spots[Math.floor(r(0,spots.length-.001))],b=r(0,6.28),x=s.x+Math.sin(b)*1.1,z=s.z+Math.cos(b)*1.1,y=run.floor.surface(x,z,s.y+1)
      if(!(y>s.y-2.5&&y<s.y+1.2))continue
      run.trail.reset();run.spill=undefined;run.down=0;run.showEnd=false
      h.set(new V(x,y,z),0)
      if((run.floor.contact?.penetration(h.p)??0)>.02)continue
      walks++
      const mark=h.p.clone(),start=h.p.clone()
      let a=r(0,6.28),still=0,went=0
      for(let i=0;i<120*40;i++){
         if(i%50===0)a+=r(-1.2,1.2)
         if(i%400===0)a=r(0,6.28)
         const o=neutral(),k=i%130
         o.east=Math.sin(a);o.north=Math.cos(a);o.dash=i%900<600;o.jump=k===0||k===38;o.hold=k<90
         run.step(o);steps++
         run.journal.hearts=3;run.trail.prize=undefined;run.teaching=run.trading=false
         if(run.spill||run.trail.scene||run.trail.ride||run.showEnd)break
         went=Math.max(went,h.p.distanceTo(start))
         if(h.p.distanceTo(mark)>1.3){mark.copy(h.p);still=0;continue}
         if(++still<600||went<4)continue
         if(known.some(p=>p.distanceTo(h.p)<1.4))break
         const at=h.p.clone();known.push(at);tried++
         let far=0
         flood(run,at,p=>{far=Math.max(far,p.distanceTo(at));return far<6},()=>{},{grid:.35,turns:16,limit:260,moves:[[true,0,.3],[true,1,2],[true,2,2],[false,2,2],[false,1,2],[true,3,2]]})
         if(far<6)found.push(`${at.x.toFixed(1)}, ${(-at.z).toFixed(1)}, ${at.y.toFixed(1)}: not further than ${far.toFixed(1)} m`)
         break
      }
   }
   process.stdout.write(`${isle}: ${walks} walks, ${Math.round(steps/7200)} minutes, ${tried} places looked at, ${found.length} without a way out\n${found.join('\n')}\n`)
},900000)
