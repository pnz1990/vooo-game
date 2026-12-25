import { expect,it } from 'vitest'
import { V } from '../src/math'
import { pathAt } from '../src/world/land'
import { Vooo } from '../src/cast/vooo'
import { Study } from '../src/motion/study'
import { Directory,onRoad } from '../berry/game/places'
import { Run,tick } from '../berry/game/run'
import { Floor } from '../berry/game/floor'
import { Journal } from '../src/gameplay/journal'
import { Player,neutral } from '../src/gameplay/player'

it('plants the soles, counter-swings the arms and clears the satchel through a complete stride study',()=>{
  const model=new Vooo({wind:{value:.52}}),study=new Study(model),r=model.rig
  study.reset('stride')
  let last=0,contact=false,slip=0,depth=0,bag=Infinity,counter=0
  for(let i=0;i<672;i++){
     study.draw(tick*i)
     r.node.updateMatrixWorld(true)
     const l=r.limbs[1],ankle=l.ankle.getWorldPosition(new V())
     const fist=l.hand.localToWorld(new V(0,-.04,0))
     const sole=l.ankle.localToWorld(new V(0,-.082,.068))
     const z=sole.z+study.hero.p.z,plant=study.gait.feet[1].planted
     if(plant&&contact)slip=Math.max(slip,Math.abs(z-last))
     last=z;contact=plant
     depth=Math.min(depth,sole.y)
     if(study.hero.pace>3.85&&ankle.z>.2&&fist.z<-.08)counter++
     const d=model.bag.worldToLocal(fist)
     bag=Math.min(bag,Math.hypot(d.x/.11,d.y/.124,d.z/.093))
  }
  expect(bag).toBeGreaterThan(.98)
  expect(slip).toBeLessThan(.001)
  expect(depth).toBeGreaterThan(-.002)
  expect(counter).toBeGreaterThan(20)
})

it.each([0,1,2])('tests the escarpment using %i jumps',n=>{
  const p=new Player(new Floor(new Directory()),()=>{})
  p.set(onRoad(23))
  for(let i=0;i<142;i++){
    p.step(tick,{...neutral(),east:.671,north:.742,jump:!!n&&i===11||n===2&&i===45},false)
  }
  expect(p.grounded).toBe(true)
  if(n<2){
     expect(-p.p.z).toBeLessThan(24.72)
     expect(p.p.y).toBeLessThan(6.4)
  }else expect(-p.p.z).toBeGreaterThan(26)
})

it('walks from the overlook, chains stomps and lights the lantern, then restores the find',()=>{
  const floor=new Floor(new Directory()),r=new Run(floor)
  expect(r.book.items.filter(i=>i.kind==='gem'&&i.area===0)).toHaveLength(41)
  for(const n of [5.5,7,10,12,14,17,19,21,23.61,26,28,32,34,37,41]){
     const x=pathAt(n).x,h=r.hero
     for(let j=0;j<240;j++){
       const dx=x-h.p.x,dn=n+h.p.z,d=Math.hypot(dx,dn)
       if(d<.26)break
       const bite=r.enemies.some(e=>e.hit<0&&e.p.distanceTo(h.p)<1.94)
       const jump=(bite&&h.grounded)||n===26&&(j===0||j===37)
       r.step({...neutral(),east:dx/d,north:dn/d,jump,hold:true})
     }
  }
  for(let i=0;i<140;i++)r.step(neutral())
  expect(r.kills).toBeGreaterThanOrEqual(3)
  expect(r.coins).toBeGreaterThanOrEqual(20)
  expect(r.journal.checkpoint).toBe('light1')
  const q=new Run(floor,new Journal(JSON.parse(JSON.stringify(r.journal.snapshot()))))
  expect(q.coins).toBe(r.coins)
  expect(q.journal.completed).toBe(1)
  expect(q.hero.p.distanceTo(r.book.get('light1').at)).toBeLessThan(1.56)
})
