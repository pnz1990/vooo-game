import {describe,expect,it,vi} from 'vitest'
import {PerspectiveCamera} from 'three'
import {Chase} from '../volcano/actors/chase'
import {neutral} from '../src/gameplay/player'
import {Journal,logKey,replayKey} from '../volcano/game/journal'
import {Directory} from '../volcano/game/places'
import {ropes} from '../volcano/game/run'
import {rng,V} from '../src/math'
import {flight} from '../volcano/game/flight'
import {covered,hall,halls as gallery} from '../volcano/stage/mountain'
import {Climber,crater,finale,gardens,halls,pipeKeys,mine,shoulder,slopes} from './climber'
import {fresh} from './peak'

describe('The road up Strawblaze Volcano',()=>{
   it('crosses the slopes and wakes both seals',()=>{
      const run=fresh(undefined,0,[],1);slopes(new Climber(run))
      expect(run.journal.flags.has('smelter')).toBe(true)
      expect(run.journal.completed).toBe(1)
   })
   it('climbs the halls and leaves by the flue',()=>{
      const run=fresh('light1',1,[],2);halls(new Climber(run))
      expect(run.hero.p.x).toBeGreaterThan(34)
      for(const id of ['organLight','key1','key2','key3','bellows'])expect(run.journal.flags.has(id),id).toBe(true)
      expect(run.journal.completed).toBe(2)
   })
   it('rides the rafts and the geyser',()=>{
      const run=fresh('light2',2);shoulder(new Climber(run))
      expect(run.journal.inventory.has('star2')).toBe(true)
      expect(run.journal.completed).toBe(3)
   })
   it('finds three seals under the mountain',()=>{
      const run=fresh('light3',3);mine(new Climber(run))
      expect(run.journal.flags.has('crucible')).toBe(true)
      expect(run.journal.completed).toBe(4)
   })
   it('swings over the gully to the crater',()=>{
      const run=fresh('light4',4);crater(new Climber(run))
      expect(run.journal.inventory.has('star3')).toBe(true)
      expect(run.journal.completed).toBe(5)
      expect(run.jan.phase).not.toBe('watch')
   })
   it('climbs from the first step to the crater in one go',()=>{
      const run=fresh(),c=new Climber(run)
      for(const [i,part] of [slopes,halls,shoulder,mine,crater].entries()){
         part(c)
         expect(run.journal.completed).toBe(i+1)
      }
   },30000)
   it('never hangs in the air, however he is pushed into the rock',()=>{
      const r=rng(2),spots=[[14.9,46.6,16.5],[-17,38,16],[8,44,14],[39.5,75.5,24],[13,57.7,21],[29,48.6,12],[14.5,59,21],[27.5,125.5,24]]
      for(let k=0;k<40;k++){
         const [x,n,y]=spots[k%spots.length],run=fresh('light3',3,['smelter','valve1','bellows'],3),h=run.hero
         h.set(new V(x,run.floor.surface(x,-n,y),-n),0)
         const was=h.p.clone()
         let a=r(-3,3),still=0
         for(let i=0;i<120*12;i++){
            if(i%45===0)a+=r(-.9,.9)
            run.step({east:Math.sin(a),north:Math.cos(a),dash:true,soft:false,jump:i%62===0||i%62===34,hold:i%62<56,interact:false,guard:false,bonk:false})
            run.journal.hearts=3
            still=!h.grounded&&!run.trail.ride&&!run.spill&&h.p.distanceTo(was)<1e-4?still+1:0
            expect(still,`hangs at ${h.p.toArray().map(v=>v.toFixed(2))}`).toBeLessThan(60)
            was.copy(h.p)
         }
      }
   },30000)
   it('roofs the hall completely, but for the flue',()=>{
      for(let n=46;n<78;n+=.5)for(let x=-13;x<33;x+=.5)if(gallery.depth(x,n)<0&&Math.hypot(x-hall.x,n-hall.n)>hall.flue)
         expect(covered(gallery,x,n),`open sky at ${x},${n}`).toBe(true)
   })
   it('carries every steam rider clear of the rock',()=>{
      const run=fresh(),contact=run.floor.contact!,at=new V(),hits:string[]=[]
      for(const o of run.book.places)if(o.kind==='vent'){
         let deep=0,where=''
         for(let f=0;f<=1;f+=.01){
            const d=contact.penetration(flight(at,o.at,o,f).clone().setY(at.y+.05))
            if(d>deep){deep=d;where=`${f.toFixed(2)} at ${at.toArray().map(v=>v.toFixed(1))}`}
         }
         if(deep>.12)hits.push(`${o.id} ${deep.toFixed(2)} ${where}`)
      }
      expect(hits).toEqual([])
   })
   it('never hangs a rope in front of something it has opened',()=>{
      const {places,items}=new Directory()
      for(const [i,rope] of ropes.entries())for(const o of [...places,...items])if(o.area<=i)
         expect(rope.past(o.at.x,-o.at.z),`${o.id} behind rope ${i+1}`).toBeLessThan(0)
   })
   it.each([['dodging',false],['turning its seeds',true]])('wakes the Triplets by %s, and starts the drum',(_how,shield)=>{
      const run=fresh('light5',5,['ember','tablet']);let lost=0
      finale(new Climber(run,o=>{const h=run.journal.hearts;run.step(o);if(run.journal.hearts<h){lost++;run.journal.hearts=h}}),shield)
      expect([...run.journal.flags]).toEqual(expect.arrayContaining(['songGate','trio','memory','container','home']))
      expect(run.showEnd).toBe(true)
      expect(run.journal.maxHearts).toBe(4)
      expect(lost).toBe(0)
   })
   it('puts every gem, heart and Star Seed where he can pick it up',()=>{
      const run=fresh('light5',5,['smelter','crucible','songGate']),{floor,book}=run,contact=floor.contact!,lost:string[]=[]
      for(const o of book.items){
         // Standing or jumping within arm's reach of it, clear of the rock.
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r
            for(const y of [floor.surface(x,z,o.at.y+.6),o.at.y-.5,o.at.y-1])
               if(o.at.y-y<1.4&&contact.penetration(new V(x,y+.03,z))<.06){near=true;break}
         }
         if(!near)lost.push(o.id)
      }
      expect(lost).toEqual([])
      expect(book.items.filter(o=>o.kind==='star').length).toBe(3)
   })
   it('keeps the road above the last released lantern shut',()=>{
      const run=fresh('light1',1,['smelter'],1),still={dash:true,soft:false,jump:false,hold:false,interact:false,guard:false,bonk:false}
      let north=0
      for(let i=0;i<120*6;i++){
         run.step({...still,east:.12*Math.sin(i*.03),north:1,jump:i%70===0||i%70===30,hold:i%70<50})
         run.journal.hearts=3
         north=Math.max(north,-run.hero.p.z)
      }
      expect(north).toBeGreaterThan(48)
      expect(north).toBeLessThan(50)
      expect(run.message).toContain('still cooling')
      // Someone who does land beyond the rope can still walk back.
      run.hero.set(new V(30,run.floor.surface(30,-51,16),-51))
      for(let i=0;i<120*3;i++)run.step({...still,east:0,north:-1})
      expect(-run.hero.p.z).toBeLessThan(49.5)
   })
})

describe('The brass keys',()=>{
   it('does not play a high key early or open the steam pipe',()=>{
      const r=fresh('organLight',1,['valve1','organLight']),c=new Climber(r)
      const high=r.book.slabs.find(s=>s.id==='key3')!
      r.hero.set(high.home.clone(),0);c.wait(1.38)
      expect(r.trail.nextKey()?.id).toBe('key1')
      expect(high.y).toBe(high.home.y)
      expect(r.trail.canRide(r.book.get('steam3'))).toBe(false)
   })
   it.each([0,1,2,3])('restores %i played keys, carries the rider and leaves a playable path',played=>{
      const r=fresh('organLight',1,['organLight','valve1',...['key1','key2','key3'].slice(0,played)])
      const c=new Climber(r)
      c.wait(.53)
      expect(r.floor.contact!.penetration(r.hero.p)).toBeLessThan(.003)
      expect(r.trail.nextKey()?.id).toBe(played<3?'key'+(played+1):undefined)
      pipeKeys(c)
      expect(r.trail.canRide(r.book.get('steam3'))).toBe(true)
      expect(r.falls).toBe(0)
      expect(r.journal.completed).toBe(1)
      expect(r.journal.checkpoint).toBe('organLight')
   })
   it('keeps the upper vent usable for existing saves',()=>{
      const j=new Journal({version:1,completed:2,checkpoint:'light2',inventory:['star1']})
      expect([...j.flags].filter(x=>x.startsWith('key'))).toEqual(['key1','key2','key3'])
      expect(j.checkpoint).toBe('light2')
      expect(j.seeds).toBe(1)
   })
})

describe('The Hanging Gardens',()=>{
   it.each([false,true])('can follow the first bridge by holding forward, sprint %s',dash=>{
      const run=fresh(),h=run.hero,camera=new PerspectiveCamera(49,1.78,.045,1850)
      const lens=new Chase(camera,run)
      vi.stubGlobal('matchMedia',()=>({matches:false}))
      try{lens.reset(true)}finally{vi.unstubAllGlobals()}
      let centered=true
      for(let i=0;i<900&&!run.spill;i++){
         lens.steer(1/60,1,0)
         const orders={...neutral(),east:Math.sin(lens.angle),north:Math.cos(lens.angle),dash}
         run.step(orders);run.step(orders);lens.render(1/60)
         const pt=h.p.clone().setY(h.p.y+.812).project(camera)
         if(Math.abs(pt.x)>.66||Math.abs(pt.y)>.66)centered=false
         if(h.p.distanceTo(run.book.get('sunBell').at)<1.542)break
      }
      expect(centered).toBe(true)
      expect(run.falls).toBe(0)
      expect(h.p.distanceTo(run.book.get('sunBell').at)).toBeLessThan(1.55)
   })
   it('rings with an aimed bonk, holds the ferry for both bells, and answers the drum',()=>{
      const run=fresh(),{hero,journal,trail,book}=run,c=new Climber(run)
      const tap=(id:string,face=true)=>{
         const p=book.get(id).at.clone()
         p.z+=1.28
         p.y=run.floor.surface(p.x,p.z,p.y+.4)
         hero.set(p,face?Math.PI:0)
         run.step({...neutral(),bonk:true,guard:true});c.wait(.59)
      }
      tap('sunBell',false);expect(journal.flags.has('sunBell')).toBe(false)
      tap('sunBell');expect(journal.flags.has('sunBell')).toBe(true)
      tap('lowDrum');expect(journal.flags.has('lowDrum')).toBe(false)
      expect(trail.canRide(book.get('basket'))).toBe(false)
      tap('duskBell');tap('lowDrum')
      expect(trail.canRide(book.get('basket'))).toBe(true)
   })
   it('rests twice on the new approach and returns on the ferry without losing progress',()=>{
      const run=fresh(),{journal,book}=run,stops:string[]=[]
      const c=new Climber(run,o=>{
         const before=journal.checkpoint
         run.step(o)
         if(journal.checkpoint!==before){
            stops.push(journal.checkpoint)
            const saved=fresh(journal.checkpoint,journal.completed,[...journal.flags])
            new Climber(saved).wait(.67)
            expect(saved.hero.grounded).toBe(true)
            expect(saved.falls).toBe(0)
            expect(saved.hero.p.distanceTo(book.get(journal.checkpoint).at)).toBeLessThan(1.5)
         }
      })
      gardens(c)
      expect(stops).toEqual(['isletLight','footLight'])
      expect(journal.completed).toBe(0)
      c.go(-3.1,-12.51).go(-7.14,-14.71).go(-9.1,-18.3).go(-7.46,-21.3)
      c.go(-8.4,-24.6).go(-11.6,-26.6).go(-12.21,-27.85).interact().ride()
      c.go(-35.76,-52.25).go(-36.63,-53.12)
      expect(stops).toHaveLength(2)
      expect(journal.checkpoint).toBe('footLight')
   })
   it('keeps an old climb and the replay in independent slots',()=>{
      const slots=new Map<string,string>()
      vi.stubGlobal('localStorage',{getItem:(k:string)=>slots.get(k),setItem:(k:string,v:string)=>slots.set(k,v)})
      try{
         const saved=new Journal({version:1,completed:3,checkpoint:'light3',flags:['crucible']})
         saved.save()
         const before=slots.get(logKey)
         const replay=Journal.read(true)
         expect(replay.flags.has('lowDrum')).toBe(false)
         replay.checkpoint='isletLight';replay.save()
         expect(slots.get(replayKey)).toBeDefined()
         expect(Journal.read(true).checkpoint).toBe('isletLight')
         expect(slots.get(logKey)).toBe(before)
         expect(Journal.read().checkpoint).toBe('light3')
         expect(Journal.read().flags.has('lowDrum')).toBe(true)
      }finally{vi.unstubAllGlobals()}
   })
})
