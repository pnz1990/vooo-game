import {describe,expect,it} from 'vitest'
import {Floor} from '../volcano/game/floor'
import {Journal} from '../volcano/game/journal'
import {Directory} from '../volcano/game/places'
import {ropes,Run} from '../volcano/game/run'
import * as T from 'three'
import {rng,V} from '../src/math'
import {earth} from '../src/world/land'
import {Solids} from '../src/world/solids'
import {lights} from '../src/render/field'
import {flight} from '../volcano/game/flight'
import {Works} from '../volcano/render/works'
import type {Forge} from '../volcano/render/forge'
import {covered,hall,halls as gallery} from '../volcano/stage/mountain'
import {Climber,crater,finale,halls,mine,shoulder,slopes} from './climber'

// The same rock the player collides with: terrain walls, vaults, crags,
// columns and props, all in the real triangle search.
const book=new Directory(),solids=new Solids(new T.Group())
const studio={u:lights(),solids,terraces:earth(new T.MeshBasicMaterial()),scene:new T.Scene(),ash:{beat:{value:0}},
   room:{hero:{node:new T.Group()}},visibility:{register(){}},shades:{register(){}}} as unknown as Forge
new Works(studio,new Run(new Floor(book,solids),new Journal(),5))
const fresh=(checkpoint?:string,completed=0,flags:string[]=[],limit=5)=>{
   const j=new Journal()
   if(checkpoint)j.checkpoint=checkpoint
   j.completed=completed;flags.forEach(f=>j.flags.add(f))
   const run=new Run(new Floor(new Directory(),solids),j,limit)
   run.enemies.length=0
   return run
}
describe('The road up Strawblaze Volcano',()=>{
   it('crosses the slopes and wakes both seals',()=>{
      const run=fresh(undefined,0,[],1);slopes(new Climber(run))
      expect(run.journal.flags.has('smelter')).toBe(true)
      expect(run.journal.completed).toBe(1)
   })
   it('climbs the halls and leaves by the flue',()=>{
      const run=fresh('light1',1,[],2);halls(new Climber(run))
      expect(run.hero.p.x).toBeGreaterThan(34)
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
   })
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
      for(let n=46;n<78;n+=.5)for(let x=-13;x<20;x+=.5)if(gallery.depth(x,n)<0&&Math.hypot(x-hall.x,n-hall.n)>hall.flue)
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
