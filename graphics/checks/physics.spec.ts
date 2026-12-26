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
import { Contact,bodyRadius } from '../src/gameplay/contact'
import { Player,neutral } from '../src/gameplay/player'
import { Journal } from '../src/gameplay/journal'
import {court,avenue,tiers,songGate,janRing} from '../berry/stage/royal'
import {divide,dell} from '../berry/stage/highlands'
import {strand,crestRoad,crossN,sill} from '../berry/stage/cascade'
import {limbs,woodland} from '../berry/stage/canopy'
import { Run,tick,range } from '../berry/game/run'
import {fieldTrack,ridgeTrack} from '../berry/stage/fields'
import { cavern } from '../berry/stage/hill'

// Build the same authored meshes as the browser, including the transformed
// island slabs, the vault, fences and steep faces cut from the rendered earth.
let floor:Floor
beforeAll(()=>{
  const book=new Directory(),u={}
  const solids=new Solids(basin(u))
  const world={u,solids,way:trail(u,solids),bough:new T.Group(),inn:lodge(u),terraces:earth(new T.MeshBasicMaterial()),
     scene:new T.Scene(),room:{hero:{node:new T.Group()}},visibility:{register(){},subdivide(){}},shades:{register(){}}}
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
     // Three millimetres, for one step, where the foot of a lamp and the rock have him between them.
     expect(floor.contact!.penetration(h.p)).toBeLessThan(.004)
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
         for(let k=0;k<205&&!r.spill;k++){
            const dest=h.p.x+direction*.56
            const d=place(dest,track(dest)).sub(h.p).setY(0).normalize()
            r.step({...neutral(),east:d.x,north:-d.z})
            expect(floor.contact!.penetration(h.p)).toBeLessThan(.005)
            if(h.v.y< -2.1)expect(h.p.y).toBeLessThan(h.last.y)
         }
         expect(r.spill?.water).toBe(true)
         expect(r.journal.hearts).toBe(2)
         for(let i=0;i<97&&r.spill;i++)r.step(neutral())
         expect(r.falls).toBe(falls+1)
         expect(h.grounded).toBe(true)
         expect(h.p.distanceTo(start)).toBeLessThan(.86)
      }
   }
})

// All stations use the same movement inputs as the controller. These routes
// exercise real colliders, pickup radii, floor changes and save boundaries.
function journey(completed:number,flags:string[]){
   const book=floor.book
   const j=new Journal({version:1,completed,checkpoint:'light'+completed,flags})
   const r=new Run(new Floor(book,floor.rock,obstructions),j),h=r.hero
   let depth=0
   const next=(patch:Partial<ReturnType<typeof neutral>>={})=>{
      r.step({...neutral(),...patch})
      depth=Math.max(depth,r.floor.contact!.penetration(h.p))
   }
   const walk=(dest:V|string,hops:number[]=[],stop=.265,avoid=true)=>{
      const to=typeof dest==='string'?book.get(dest).at:dest
      for(let i=0;i<340&&range(h.p,to)>stop;i++){
         const d=range(h.p,to)
         const bite=avoid&&h.grounded&&r.enemies.some(e=>e.def.kind==='bite'&&e.hit<0&&e.p.distanceTo(h.p)<1.933)
         next({east:(to.x-h.p.x)/d,north:(h.p.z-to.z)/d,hold:true,jump:bite||hops.includes(i)})
      }
      expect(range(h.p,to),'walking to '+to.toArray().join('/')).toBeLessThanOrEqual(stop)
   }
   const wait=(sec:number)=>{for(let i=0;i<sec*120;i++)next()}
   const reload=()=>{
      expect(depth).toBeLessThan(.005)
      const saved=new Run(new Floor(book,floor.rock,obstructions),new Journal(j.snapshot()))
      expect(saved.coins).toBe(r.coins)
      expect(saved.seeds).toBe(r.seeds)
      expect(saved.hero.p.distanceTo(book.get(j.checkpoint).at)).toBeLessThan(1.81)
      expect(saved.floor.contact!.penetration(saved.hero.p)).toBeLessThan(.003)
      expect(saved.journal.flags).toEqual(j.flags)
      return saved
   }
   return {book,j,r,h,next,walk,wait,reload}
}

const afterFields=['awake','shield','melodica']
it('keeps the vines closed until the Echo Tablet has been read and its song played',()=>{
   const {r,j,book,h,next}=journey(3,afterFields)
   r.remember()
   expect(j.flags.has('sprout')).toBe(false)
   r.mark(book.get('light4'))
   expect(j.completed).toBe(3)
   expect(r.objective().at).toBe(book.get('tablet').at)
   for(let t=0;t<276;t++)next({north:1,dash:true,jump:t===47||t===83,hold:true})
   expect(-h.p.z).toBeLessThanOrEqual(85.486)
   expect(r.trail.canRide(book.get('wind2'))).toBe(false)
})

it.each([true,false])('reaches the fourth lamp via the song and woodland (climb %s)',climb=>{
   const {book,j,r,walk,next,wait,reload}=journey(3,afterFields)
   expect(book.items.filter(p=>p.area===3&&p.kind==='gem')).toHaveLength(61)
   expect(book.foes.filter(f=>f.area===3)).toHaveLength(9)
   walk('tablet',[],1.383)
   next({interact:true})
   expect(r.teaching).toBe(true)
   r.teaching=false
   r.remember()
   wait(.72)
   for(const s of [4.96,6.827,8.31])walk(woodland.at(s))
   if(climb){
      walk('wind2',[],.48)
      wait(1.89)
      for(const s of [2.39,4.14,5.82])walk(limbs[0].at(s))
      for(const limb of limbs.slice(1)){
         walk(limb.at(.776),[0,34])
         for(const s of [2.391,limb.length-.16])walk(limb.at(s))
      }
      wait(.4)
      expect(j.inventory.has('seed2')).toBe(true)
   }else{
      for(const s of [10,12.24,14.3])walk(woodland.at(s))
   }
   for(const s of [17.43,19.6,21.18,23,25,27,29,31.41])walk(woodland.at(s))
   walk('bluecap',[],.68)
   for(const s of [35.78,37.92,39.83,41.91])walk(woodland.at(s))
   walk('bounty',[],1.01)
   const count=r.coins
   next({interact:true})
   wait(.174)
   expect(r.coins).toBe(count+15)
   next({interact:true})
   expect(r.coins).toBe(count+15)
   for(const s of [44.21,46.46,48.87])walk(woodland.at(s))
   walk('light4',[],.83)
   wait(.39)
   expect(j.completed).toBe(4)
   expect(r.falls).toBe(0)
   expect(r.seeds).toBe(climb?1:0)
   expect(reload().journal.checkpoint).toBe('light4')
})

const afterCanopy=[...afterFields,'tablet','sprout']
it('the waterfall flower sleeps until a mushroom bounce carries Vooo to its switch',()=>{
   const {r,j,h,book,walk,wait,reload}=journey(4,afterCanopy)
   const lift=book.get('wind3')
   expect(book.items.filter(p=>p.area===4&&p.kind==='gem')).toHaveLength(37)
   expect(book.foes.filter(f=>f.area===4)).toHaveLength(2)
   r.mark(book.get('light5'))
   expect(j.completed).toBe(4)
   expect(r.trail.canRide(lift)).toBe(false)
   for(const s of [2.11,4.47,6.52,8.29])walk(strand.at(s,s>6?-.54:0))
   walk('lily',[],.64)
   expect(h.launch).toBe('boing')
   walk(place(68.88,95.446))
   walk(place(66.657,94.861))
   expect(h.p.y).toBeCloseTo(sill.y,1)
   walk('valve')
   wait(.38)
   expect(r.trail.canRide(lift)).toBe(true)
   const awake=reload()
   expect(awake.trail.canRide(lift)).toBe(true)
   for(const s of [18.845,21.488,24.143,26.98,29.379,31.558])walk(strand.at(s))
   j.hearts=2
   walk('wind3',[],.61)
   wait(4.2)
   expect(h.p.distanceTo(lift.target!)).toBeLessThan(.021)
   expect(j.inventory.has('mistHeart')).toBe(true)
   expect(j.hearts).toBe(3)
   for(const s of [1.917,3.74,5.684,7.183,9.279,11.207,12.768])walk(crestRoad.at(s))
   walk(crestRoad.at(13.938),[],.055)
   walk(crestRoad.at(17.966),[0,34])
   for(const s of [19.477,21.571,23.414,25.496])walk(crestRoad.at(s))
   walk('light5',[],.948)
   wait(.44)
   expect(j.completed).toBe(5)
   expect(r.falls).toBe(0)
   expect(r.coins).toBeGreaterThan(22)
   expect(reload().journal.checkpoint).toBe('light5')
})

it.each([-1,1])('recovers in both directions at the head of the falls (east %i)',dir=>{
   const {h,r,j,next}=journey(4,[...afterCanopy,'valve','wind3'])
   for(const offset of [-1.09,-.64,0,.47,1.23]){
      const x=dir>0?53.493:57.697
      h.set(place(x,crossN(x)+offset))
      j.hearts=3
      const before=r.falls
      for(let i=0;i<184&&!r.spill;i++)next({east:dir,north:-dir*.082})
      expect(r.spill?.at.y).toBeGreaterThan(21.28)
      for(let i=0;i<97&&r.spill;i++)next()
      expect(r.falls).toBe(before+1)
      expect(h.grounded).toBe(true)
      expect(Math.abs(h.p.x-x)).toBeLessThan(.43)
      expect(h.p.y).toBeGreaterThan(23.67)
      expect(floor.contact!.penetration(h.p)).toBeLessThan(.003)
   }
})

it.each(['wind3','down3'])('the two-way flower at the waterfall keeps clear of the cliff on %s',id=>{
   const {r,h,book}=journey(4,[...afterCanopy,'valve','wind3'])
   const o=book.get(id)
   for(let k=0;k<11;k++){
      const at=o.at.clone().add(new V(Math.cos(k*.571),0,Math.sin(k*.571)).multiplyScalar(o.returnOf?1.134:.913))
      at.y=floor.surface(at.x,at.z,o.at.y+.291)
      h.set(at)
      r.step({...neutral(),interact:true})
      expect(r.trail.ride?.id).toBe(id)
      let depth=0,impact=0
      while(r.trail.ride){
         r.step(neutral())
         depth=Math.max(depth,floor.contact!.penetration(h.p))
         impact=Math.max(impact,h.last.distanceTo(h.p))
      }
      expect(depth).toBeLessThan(.002)
      expect(impact).toBeLessThan(.19)
      expect(h.p.distanceTo(o.target!)).toBeLessThan(.012)
      for(let j=0;j<51;j++)r.step(neutral())
      expect(h.grounded).toBe(true)
      expect(r.near?.id).toBe(o.returnOf?'wind3':'down3')
   }
})

const afterFalls=[...afterCanopy,'valve','wind3']
it.each([true,false])('allows either seal order, saves partial progress and reaches lantern six (moon first %s)',moonFirst=>{
   const {r,j,book,h,walk,wait,next,reload}=journey(5,afterFalls)
   expect(book.items.filter(p=>p.area===5&&p.kind==='gem')).toHaveLength(28)
   expect(book.foes.filter(f=>f.area===5)).toHaveLength(2)
   const along=(...stations:number[])=>stations.forEach(s=>walk(divide.at(s)))
   const low=(...stations:number[])=>stations.forEach(s=>walk(dell.at(s)))
   along(2.1,4.73)
   walk(divide.at(6.336),[],.08)
   walk(divide.at(10.37),[0,34])
   along(12,15,18,21,23)
   walk('wind4',[],.92)
   wait(2.83)
   expect(h.p.distanceTo(book.get('back4').at)).toBeLessThan(.023)
   for(let i=0;i<3;i++)expect(j.inventory.has('windGem'+i)).toBe(true)
   along(36,39,42,45,47)
   const sky=()=>{
      walk('wind5',[],.92)
      wait(2.2)
      walk('sun')
      walk(place(-3,153))
      expect(j.flags.has('sun')).toBe(true)
      expect(j.inventory.has('seed3')).toBe(true)
      walk('down5',[],.89)
      wait(.2)
      expect(r.near?.id).toBe('down5')
      next({interact:true})
      wait(2.3)
      expect(h.p.distanceTo(book.get('wind5').at)).toBeLessThan(.021)
   }
   const bowl=()=>{
      low(0,2,4,6)
      walk('moon')
      expect(j.flags.has('moon')).toBe(true)
   }
   if(moonFirst)bowl()
   else sky()
   r.mark(book.get('light6'))
   const saved=reload()
   expect(saved.journal.completed).toBe(5)
   expect(saved.floor.gardenClosed?.()).toBe(true)
   expect(saved.journal.flags.has(moonFirst?'moon':'sun')).toBe(true)
   if(moonFirst){
      low(6.3,4,2,0)
      sky()
      along(48,51,54,57)
   }else{
      bowl()
      low(10,12,13,14,15.6)
   }
   expect(j.flags.has('garden')).toBe(true)
   along(60,63,66,69.42)
   wait(.45)
   expect(r.coins).toBeGreaterThanOrEqual(24)
   expect(r.falls).toBe(0)
   expect(j.hearts).toBe(3)
   expect(reload().journal.checkpoint).toBe('light6')
})

it.each([6.247,9.851,23.468,34.39])('recovers on the take-off bank after walking off ridge station %f',s=>{
   const {h,r,j,next}=journey(5,afterFalls)
   const forward=s===6.247||s===23.468
   const start=divide.at(s,s>20?1.74:.441)
   h.set(place(start.x,-start.z))
   const end=divide.at(s+(forward?5:-5),s>20?2.451:.421)
   for(let i=0;i<210&&!r.spill;i++){
      const d=range(h.p,end)
      next({east:(end.x-h.p.x)/d,north:(h.p.z-end.z)/d})
   }
   expect(r.spill?.water).toBe(false)
   for(let i=0;i<68&&r.spill;i++)next()
   expect(r.falls).toBe(1)
   expect(j.hearts).toBe(2)
   const station=divide.near(h.p.x,-h.p.z).station
   expect(forward?station<s:station>s).toBe(true)
   expect(r.floor.contact!.penetration(h.p)).toBeLessThan(.002)
   expect(h.grounded).toBe(true)
})

it.each(['wind4','back4','wind5','down5'])('approaches %s from the whole interaction circle and lands upright',id=>{
   const {h,r,book,next,wait,reload}=journey(5,[...afterFalls,'wind4','wind5'])
   const item=book.get(id)
   for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      const v=item.at.clone().add(new V(Math.cos(a),0,Math.sin(a)).multiplyScalar(item.returnOf?1.146:.858))
      v.y=r.floor.surface(v.x,v.z,item.at.y+.291)
      expect(Math.abs(v.y-item.at.y)).toBeLessThan(.481)
      h.set(v)
      next({interact:true})
      expect(r.trail.ride?.id).toBe(id)
      while(r.trail.ride){
         next()
         expect(h.p.distanceTo(h.last)).toBeLessThan(.17)
      }
      wait(.42)
      expect(h.p.distanceTo(item.target!)).toBeLessThan(.03)
      expect(h.grounded).toBe(true)
   }
   reload()
})

it.each(['sun','moon'])('the locked garden leaves hold against walking and jumping with only %s',seal=>{
   const {r,h,j,book,next}=journey(5,[...afterFalls,'wind4',seal])
   const door=book.get('garden').at
   const v=divide.at(64.28)
   h.set(place(v.x,-v.z))
   for(let k=0;k<319;k++){
      next({north:-1,dash:true,jump:k===16||k===52,hold:true})
      expect(h.p.z).toBeLessThan(door.z-.29)
      expect(r.floor.contact!.penetration(h.p)).toBeLessThan(.005)
   }
   expect(j.completed).toBe(5)
   expect(j.flags.has('garden')).toBe(false)
})

it('retraces the wind gap and short jump without losing the sixth lantern',()=>{
   const {r,h,walk,next,wait,reload,book}=journey(6,[...afterFalls,'wind4','wind5','moon','sun','garden'])
   for(const s of [69,66,63,60,57,54,51,48,45,42,39,36])walk(divide.at(s))
   walk('back4',[],.64)
   wait(.24)
   expect(r.near?.id).toBe('back4')
   next({interact:true})
   wait(3.19)
   expect(h.p.distanceTo(book.get('back4').target!)).toBeLessThan(.023)
   for(const s of [21,18,15,12])walk(divide.at(s))
   walk(divide.at(9.821),[],.07)
   walk(divide.at(5.732),[0,33])
   walk(divide.at(3))
   walk(divide.at(.5))
   wait(.24)
   expect(r.falls).toBe(0)
   expect(reload().journal.completed).toBe(6)
})

it('does not award uncollected gems simply for continuing at the garden',()=>{
   const {r,j,wait}=journey(6,[...afterFalls,'wind4','wind5','moon','sun','garden'])
   wait(1.1)
   expect(r.coins).toBe(0)
   expect(j.inventory.size).toBe(0)
})

const afterSeals=[...afterFalls,'wind4','wind5','moon','sun','garden']
it('descends all four terraces, lights the last lantern and climbs back to the two seals',()=>{
   const {h,r,j,book,walk,wait,reload}=journey(6,afterSeals)
   for(const s of [1.63,3.61,5.821,7.893,10.04,12.37,14.56,17.212,19.418,21.791,23.568,26.589,28.771,30.943,32.31,34.35]){
      walk(court(s))
   }
   wait(.22)
   expect(j.checkpoint).toBe('light7')
   expect(j.hearts).toBe(3)
   expect(r.coins).toBeGreaterThanOrEqual(12)
   expect(reload().journal.completed).toBe(7)
   expect(book.items.filter(a=>a.area===6&&a.kind==='gem')).toHaveLength(25)
   expect(book.foes.filter(a=>a.area===6)).toHaveLength(4)
   for(const s of [31.07,29.34,27.77,26.35,24.27,22.71,20.48,18.176,15.764,13.45,11.1,9.31,7.481,5.163,2.817,.34])walk(court(s))
   wait(.31)
   expect(r.falls).toBe(0)
   expect(h.p.y).toBeCloseTo(23.55,1)
   expect(reload().journal.completed).toBe(7)
})
it('keeps the treads and landings clear even alongside the parapets',()=>{
   for(const s of tiers){
      for(let i=0;i<=32;i++)for(const side of [-1,-.68,-.33,0,.33,.68,1]){
         const p=avenue.at(s+i*.135,side)
         p.y=ground(p.x,p.z)
         expect(floor.contact!.penetration(p),[s,i,side].join('/')).toBeLessThan(.005)
         expect(floor.surface(p.x,p.z,p.y+.936)).toBeCloseTo(p.y,3)
      }
   }
})
it('opens the healing chest once and keeps the song gate solid against a double jump',()=>{
   const {h,r,j,walk,wait,next,reload}=journey(7,afterSeals)
   for(const s of [32.31,34.35])walk(court(s))
   wait(.24)
   j.hearts=1
   walk('rest',[],1.384)
   wait(.36)
   expect(r.near?.id).toBe('rest')
   next({interact:true})
   wait(.3)
   next({interact:true})
   expect(j.flags.has('rest')).toBe(true)
   expect(j.hearts).toBe(2)
   for(const s of [35.79,37.555,39.53,41.5])walk(court(s))
   wait(.59)
   for(let i=0;i<240;i++){
      next({north:-1,jump:i===41||i===72,hold:true})
      expect(-h.p.z).toBeGreaterThan(songGate.n+.27)
   }
   expect(reload().journal.flags.has('rest')).toBe(true)
})

it('does not award a gem on a fresh load by the seventh lantern',()=>{
   const {r,h,j,wait}=journey(7,afterSeals)
   wait(2.67)
   expect(h.grounded).toBe(true)
   expect(r.floor.contact!.penetration(h.p)).toBeLessThan(.005)
   expect(r.coins).toBe(0)
   expect(j.inventory.size).toBe(0)
})

function meetJan(){
   const trip=journey(7,afterSeals)
   const {r,h,walk,wait,j,reload,next}=trip
   r.remember()
   expect(r.jan.song).toBe(false)
   for(const s of [33.845,34.4,36.5,38.5,40.69])walk(court(s))
   wait(.29)
   expect(r.near?.id).toBe('songGate')
   next({interact:true})
   expect(r.teaching).toBe(true)
   r.teaching=false
   r.remember()
   wait(1.12)
   expect(reload().jan.song).toBe(true)
   for(const s of [42.31,45,46.662])walk(court(s))
   walk(new V(janRing.x,janRing.y,-94.75),[],.19)
   expect(h.grounded).toBe(true)
   expect(r.jan.story).toBe('before')
   expect(j.checkpoint).toBe('light7')
   r.jan.proceed()
   return trip
}

it('restarts a lost battle at the seventh lantern with the gate still open',()=>{
   const {r,j,wait,reload,next}=meetJan()
   for(let k=0;k<120*24&&!r.down;k++)next()
   expect(r.down).toBeGreaterThan(0)
   expect(reload().journal.hearts).toBe(3)
   wait(2.5)
   expect(r.sounds.filter(e=>e.kind==='bossLand')).toHaveLength(3)
   expect(r.sounds.filter(e=>e.kind==='death')).toHaveLength(1)
   expect(r.jan.phase).toBe('watch')
   expect(r.jan.hp).toBe(3)
   expect(j.hearts).toBe(3)
   expect(j.checkpoint).toBe('light7')
   expect(j.flags.has('jan')).toBe(false)
   expect(reload().jan.song).toBe(true)
})

it.each(['shield','dodge'])('restores Jan’s phrases by %s and keeps each reward through reloads',method=>{
   const {r,h,next,j,walk,wait,reload}=meetJan()
   const {jan}=r
   const mark=new V()
   for(let i=0;i<120*45&&jan.phase!=='after';i++){
      const phase=jan.phase
      if(phase==='warn'&&jan.age===0)mark.copy(jan.target)
      if(phase==='bow'){
         const d=Math.max(.001,range(h.p,jan.p))
         next({hold:true,jump:h.grounded&&d<1.78,east:(jan.p.x-h.p.x)/d,north:(h.p.z-jan.p.z)/d})
      }else if(phase==='warn'||phase==='leap'){
         expect(mark.distanceToSquared(jan.target)).toBeLessThan(.0001)
         const dodge=jan.hp===2?-1:1
         next(method==='shield'?{guard:true}:{east:range(h.p,mark)<2.371?dodge:0})
      }else next()
      if(jan.phase==='settle'&&jan.age===0){
         const restored=reload()
         expect(restored.jan.phase).toBe('friend')
         expect(restored.journal.flags.has('memory')).toBe(false)
      }
   }
   expect(jan.story).toBe('after')
   expect(r.sounds.filter(e=>e.kind==='bossHit').map(e=>e.phrase)).toEqual([0,1,2])
   expect(r.sounds.filter(e=>e.kind==='block')).toHaveLength(method==='shield'?3:0)
   expect(j.hearts).toBe(3)
   jan.proceed()
   expect(reload().journal.flags.has('memory')).toBe(true)
   walk(jan.gift,[],.53,false)
   wait(.25)
   const saved=reload()
   expect(saved.journal.hearts).toBe(4)
   expect(saved.journal.checkpoint).toBe('light7')
   expect(saved.jan.phase).toBe('friend')
   walk('keeper',[],1.832,false)
   wait(.25)
   expect(r.showEnd).toBe(true)
   expect(r.sounds.filter(e=>e.kind==='heartContainer')).toHaveLength(1)
   expect(r.sounds.filter(e=>e.kind==='levelComplete')).toHaveLength(1)
   const complete=reload()
   expect(complete.showEnd).toBe(false)
   expect(complete.journal.checkpoint).toBe('keeper')
   expect(complete.journal.hearts).toBe(4)
   expect(complete.jan.phase).toBe('friend')
   // Keep exploring restores free movement and never restarts the fight.
   r.showEnd=false
   for(const n of [84.73,90.21,95.24,99.84,102.32])walk(place(janRing.x,n),[],.372,false)
   wait(.21)
   expect(r.showEnd).toBe(false)
   expect(jan.phase).toBe('friend')
   expect(reload().journal.checkpoint).toBe('keeper')
})
