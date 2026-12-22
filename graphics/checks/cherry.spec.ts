import {describe,expect,it} from 'vitest'
import {V} from '../src/math'
import {Drifter,blossomIsles} from './drifter'
import {fresh} from './orchard'

describe('The road through Cherry Sky',()=>{
   it('drifts down to the Blossom Isles and opens the Orchard Gate',()=>{
      const run=fresh(),c=new Drifter(run)
      blossomIsles(c)
      expect(run.journal.flags.has('orchardGate')).toBe(true)
      expect(run.journal.completed).toBe(1)
      expect(run.falls).toBe(0)
      expect(run.coins).toBeGreaterThan(50)
   })
   it('gets through with every Cherry Bomb awake and the hearts it started with',()=>{
      const run=fresh(undefined,0,[],1,false),h=run.hero
      let lost=0,hearts=3
      const c=new Drifter(run,o=>{
         // Whoever carries the slingshot uses it on what comes close.
         const foe=run.trail.aim?.foe
         if(foe&&foe.p.distanceTo(h.p)<6)o.shoot=true
         const near=run.enemies.find(e=>e.hit<0&&e.p.distanceTo(h.p)<1.5&&e.mood!=='doze')
         if(near&&h.grounded&&h.immune<=0){o.jump=o.hold=true}
         run.step(o)
         if(run.journal.hearts<hearts)lost++
         hearts=run.journal.hearts
      })
      blossomIsles(c,{detour:false})
      expect(run.journal.completed).toBe(1)
      expect(lost).toBeLessThan(3)
   })
   it('finds both hidden chests and the Star Seed, and comes back from each',()=>{
      const run=fresh(),c=new Drifter(run)
      blossomIsles(c,{detour:false,nook:true,ledge:true,grotto:true})
      expect([...run.journal.flags]).toEqual(expect.arrayContaining(['nookChest','fallChest','orchardGate']))
      expect(run.seeds).toBe(1)
      expect(run.journal.completed).toBe(1)
   })
   it('puts every gem, heart and Star Seed where he can pick it up',()=>{
      const run=fresh('pondLight',0,['sling','cloudBell','pondBell','highBell','orchardGate']),{floor,book}=run,contact=floor.contact!,lost:string[]=[]
      for(const o of book.items){
         if(o.id.startsWith('wind')||o.id.startsWith('boing')||o.id.startsWith('sail'))continue
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r
            for(const y of [floor.surface(x,z,o.at.y+.6),o.at.y-.5,o.at.y-1])
               if(o.at.y-y<1.4&&contact.penetration(new V(x,y+.03,z))<.06){near=true;break}
         }
         // Not swallowed by a root or a roof either.
         if(!near||contact.penetration(new V(o.at.x,o.at.y-.4,o.at.z))>.12||floor.surface(o.at.x,o.at.z,o.at.y+1.3)>o.at.y)lost.push(o.id)
      }
      expect(lost).toEqual([])
   })
   it('turns every chest and sign towards whoever comes for it',()=>{
      const run=fresh('pondLight',0,['sling','cloudBell']),{floor,book}=run,shut:string[]=[]
      for(const o of book.places)if(o.kind==='chest'||o.kind==='sign'){
         expect(o.angle,o.id).toBeTypeOf('number')
         // There is ground to stand on in front, and nothing in between.
         const x=o.at.x+Math.sin(o.angle!)*1.1,z=o.at.z+Math.cos(o.angle!)*1.1,y=floor.surface(x,z,o.at.y+.5)
         if(Math.abs(y-o.at.y)>.45||floor.contact!.penetration(new V(x,y+.03,z))>.06)shut.push(o.id)
      }
      expect(shut).toEqual([])
   })
})
