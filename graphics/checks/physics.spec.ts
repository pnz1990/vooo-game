import { beforeAll, expect, it } from 'vitest'
import * as T from 'three'
import { V } from '../src/math'
import { basin,obstructions } from '../src/world/basin'
import { earth,ground } from '../src/world/land'
import { lodge } from '../src/world/lodge'
import { trail } from '../src/world/trail'
import { Solids } from '../src/world/solids'
import type { Gallery } from '../src/render/gallery'
import { Garden } from '../berry/render/garden'
import { Directory,place } from '../berry/game/places'
import { Floor } from '../berry/game/floor'
import { Contact,bodyRadius } from '../berry/game/contact'
import { Player,neutral } from '../berry/game/player'
import { Run,tick } from '../berry/game/run'
import {fieldTrack,ridgeTrack} from '../berry/stage/fields'
import { cavern } from '../berry/stage/hill'

// Build the same authored meshes as the browser, including the transformed
// island slabs, the vault, fences and steep faces cut from the rendered earth.
let floor:Floor
beforeAll(()=>{
  const book=new Directory(),u={}
  const solids=new Solids(basin(u))
  const world={u,solids,way:trail(u,solids),bough:new T.Group(),inn:lodge(u),terraces:earth(new T.MeshBasicMaterial()),
     scene:new T.Scene(),room:{hero:{node:new T.Group()}},visibility:{register(){}},shades:{register(){}}}
  floor=new Floor(book,solids,obstructions)
  new Garden(world as unknown as Gallery,new Run(floor))
  // Test contacts in every section independently of checkpoint locks.
  floor.progress=undefined
},20000)

it.each([false,true])('runs into a thin rotated wall in a scaled parent and moves along it (non-indexed %s)',flat=>{
   const group=new T.Group(),house=new T.Group()
   house.rotation.y=.41
   house.position.set(4,.19,-5)
   house.scale.set(1.6,1.4,.73)
   const face=new T.PlaneGeometry(13,5)
   const geometry=flat?face.toNonIndexed():face
   const index=geometry.index
   const plane=new T.Mesh(geometry)
   plane.position.z=.701
   house.add(plane)
   group.add(house)
   const solids=new Solids(group),contact=new Contact(solids)
   expect(geometry.index).toBe(index)
   const perp=new V(0,0,1).applyQuaternion(house.quaternion)
   const along=new V(1,0,0).applyQuaternion(house.quaternion)
   for(const side of [-1,1]){
     const base=plane.getWorldPosition(new V()),p=base.clone().addScaledVector(perp,side*1.3),last=new V()
     const direction=perp.clone().multiplyScalar(-side)
     expect(solids.arm(p,direction,4.1)).toBeCloseTo(1.189,3)
     for(let i=0;i<123;i++){
        last.copy(p)
        p.addScaledVector(direction,.068).addScaledVector(along,.027)
        contact.solve(p,last)
        expect(contact.penetration(p)).toBeLessThan(.001)
     }
     p.sub(base)
     expect(p.dot(along)).toBeCloseTo(.027*123,3)
     expect(p.dot(perp)*side).toBeCloseTo(bodyRadius,3)
   }
})

it('keeps a walker out of the isolated stone above the lakeshore',()=>{
   const h=new Player(floor,()=>{})
   h.set(place(6.263,16.82))
   let nearest=Infinity
   for(let i=0;i<150;i++){
      h.step(tick,{...neutral(),east:1,dash:true},false)
      nearest=Math.min(nearest,Math.hypot(h.p.x-7.24,h.p.z+16.82))
      expect(floor.contact!.penetration(h.p)).toBeLessThan(.001)
   }
   expect(nearest).toBeGreaterThan(.51)
   expect(nearest).toBeLessThan(.6)
})

it('can jump onto the uneven top of a rock, then step back off it',()=>{
  const h=new Player(floor,()=>{})
  h.set(place(2.48,14.6))
  for(let i=0;i<136;i++)h.step(tick,{...neutral(),east:i<39?1:0,jump:i===0},false)
  expect(h.grounded).toBe(true)
  expect(h.p.y-ground(h.p.x,h.p.z)).toBeGreaterThan(.41)
  expect(h.p.y).toBeCloseTo(floor.rock!.top(h.p.x,h.p.z),1)
  for(let i=0;i<90;i++)h.step(tick,{...neutral(),east:i<53?1:0},false)
  expect(h.grounded).toBe(true)
  expect(h.p.y).toBeCloseTo(ground(h.p.x,h.p.z),1)
})

it.each([-1,1])('slides along the hollow walls without entering the rock (%i)',side=>{
  const h=new Player(floor,()=>{})
  h.set(place(cavern(51.43),51.43))
  for(let i=0;i<290;i++){
     h.step(tick,{...neutral(),east:side,north:.38,jump:i===43||i===78,dash:true},false)
     expect(floor.contact!.penetration(h.p)).toBeLessThan(.002)
     expect(Math.abs(h.p.x-cavern(-h.p.z))).toBeLessThan(2.33)
  }
  expect(h.p.y).toBeLessThan(5)
})

it.each([[17.85,31.29,8.01],[cavern(52.36),52.36,6.16]])('cannot double jump through the overhead surface at %f, %f',(x,n,cap)=>{
   const h=new Player(floor,()=>{})
   h.set(place(x,n))
   let y=0
   for(let i=0;i<141;i++){
      h.step(tick,{...neutral(),jump:i===1||i===39},false)
      y=Math.max(y,h.p.y)
      expect(floor.contact!.penetration(h.p)).toBeLessThan(.001)
   }
   expect(h.grounded).toBe(true)
   expect(y).toBeLessThan(cap)
   expect(y).toBeGreaterThan(h.p.y+.52)
})

it('the flower carries Vooo clear of the slab even from its closest edge',()=>{
   const r=new Run(new Floor(floor.book,floor.rock,obstructions))
   const target=r.book.get('wind1')
   for(let i=0;i<13;i++){
      const at=target.at.clone().add(new V(.91*Math.cos(i*.5),0,.91*Math.sin(i*.5)))
      at.y=floor.land(at.x,at.z)
      r.hero.set(at)
      r.trail.lift(target)
      while(r.trail.ride){
        r.trail.float(tick)
        expect(floor.contact!.penetration(r.hero.p)).toBeLessThan(.002)
      }
      expect(r.hero.p.distanceTo(target.target!)).toBeLessThan(.01)
   }
})

it('leaves approach space for treasures along the trail and in the vault',()=>{
   for(const item of floor.book.items){
      const {x,y,z}=item.at
      const foot=new V(x,floor.surface(x,z,y+.143),z)
      if(y-foot.y>2.51)continue // arcing pickups over a gap
      expect(floor.contact!.penetration(foot),item.id).toBeLessThan(.092)
      expect(y-foot.y,item.id).toBeGreaterThan(.019)
   }
   for(const o of floor.book.places){
      if(o.kind==='lantern'||o.kind==='chest')expect(floor.contact!.penetration(o.at),o.id).toBeLessThan(.015)
   }
})

it('a missed jump in either direction returns to the same bank without getting wedged under a stone',()=>{
   const r=new Run(new Floor(floor.book,floor.rock,obstructions)),h=r.hero
   r.journal.completed=2
   for(const track of [fieldTrack,ridgeTrack]){
      const low=track===fieldTrack
      for(const x of (low?[51.67,64.68,57.16,70.41]:[51.57,63.24,59.31,70.82])){
         const direction=x<53||x>61&&x<65?1:-1
         const start=place(x,track(x))
         h.set(start)
         h.immune=4
         r.journal.hearts=3
         const falls=r.falls
         for(let k=0;k<205&&r.falls===falls;k++){
            const dest=h.p.x+direction*.56
            const d=place(dest,track(dest)).sub(h.p).setY(0).normalize()
            r.step({...neutral(),east:d.x,north:-d.z})
            expect(floor.contact!.penetration(h.p)).toBeLessThan(.005)
            if(h.v.y< -2.1)expect(h.p.y).toBeLessThan(h.last.y)
         }
         expect(r.falls).toBe(falls+1)
         expect(h.grounded).toBe(true)
         expect(h.p.distanceTo(start)).toBeLessThan(.86)
      }
   }
})
