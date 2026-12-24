import * as T from 'three'
import {it,expect} from 'vitest'
import {V} from '../src/math'
import {Wayside,showProp,clearPost} from '../src/environment/wayside'
import {container,jewel,Treasure} from '../src/environment/treasure'

const place=(kind:string)=>({kind,id:'spinney',at:new V(2,0,2),area:1})
const view=(t=1,dt=0)=>({
   t,dt,h:{p:new V(0,0,0),launch:'',liftAge:0},eye:new V(0,1,4),
   journal:{completed:0,checkpoint:'home'},trail:{revealAge:0},awake:false,calm:true
})
function meshes(node:T.Object3D){
   const out:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[]
   node.traverse(m=>{if(m instanceof T.Mesh)out.push(m)})
   return out
}

it('shares heavy buffers within one chapter and keeps transforms and light fields local',()=>{
   const local={value:1},wayside=new Wayside({day:local},4,4)
   for(const kind of ['chest','sign','lantern','spring','mushroom','stall'] as const){
      const a=wayside.make(kind),b=wayside.make(kind)
      expect(a).not.toBe(b)
      expect(a.userData.shared).toBe(kind)
      const one=meshes(a),two=meshes(b)
      expect(one.length).toBeGreaterThan(0)
      expect(two.length).toBe(one.length)
      for(const [i,mesh] of one.entries()){
         expect(mesh).not.toBe(two[i])
         expect(mesh.geometry).toBe(two[i].geometry)
         expect(mesh.material.uniforms.day).toBe(local)
      }
   }
   const lamps=Array.from({length:23},()=>wayside.make('lantern'))
   expect(new Set(lamps.map(p=>p.userData.lit)).size).toBe(23)
   expect(new Set(lamps.flatMap(l=>meshes(l).map(m=>m.geometry))).size).toBeLessThanOrEqual(4)
   for(const lamp of lamps){
      const wick=meshes(lamp).find(m=>m.material.uniforms.lit)
      expect(wick?.material.uniforms.lit).toBe(lamp.userData.lit)
   }
   const far=new Wayside({day:{value:.4}},3,2)
   expect(meshes(far.make('sign'))[0].material.uniforms.day).not.toBe(local)
   expect(wayside.make('localSwitch')).toBeUndefined()
})

it('lets one chest open during a prize close-up while its neighbour stays shut',()=>{
   const wayside=new Wayside({},1,1),chest=place('chest'),v=view()
   const a=wayside.make('chest'),b=wayside.make('chest')
   showProp(chest,a,true,9,{...v,trail:{prize:chest,revealAge:.12}})
   expect(a.userData.lid.rotation.x).toBeLessThan(-.05)
   expect(a.userData.lid.rotation.x).toBeGreaterThan(-1.6)
   expect(a.userData.gleam.visible).toBe(false)
   expect(b.userData.lid.rotation.x).toBeCloseTo(0)
   expect(b.userData.gleam.visible).toBe(true)
   showProp(chest,a,true,9,v)
   expect(a.userData.lid.rotation.x).toBeCloseTo(-1.819)
   showProp(chest,a,false,9,v)
   expect(a.userData.lid.rotation.x).toBeCloseTo(0)
   expect(a.userData.gleam.visible).toBe(true)
})

it('animates checkpoint and tablet light by elapsed time, respecting pause, re-entry and restored saves',()=>{
   const wayside=new Wayside({},2,1)
   for(const kind of ['lantern','tablet'] as const){
      const o=place(kind),key=kind==='lantern'?'lit':'awake'
      const transition=(hz:number)=>{
         const prop=wayside.make(kind),glow=prop.userData[key]
         showProp(o,prop,false,0,view(0))
         for(let i=1;i<=hz/5;i++)showProp(o,prop,true,0,{...view(i/hz,1/hz),awake:true})
         const fraction=glow.value
         expect(fraction).toBeGreaterThan(.2)
         expect(fraction).toBeLessThan(.85)
         showProp(o,prop,true,0,{...view(.2),awake:true})
         expect(glow.value).toBeCloseTo(fraction,10)
         showProp(o,prop,true,0,{...view(4),awake:true})
         expect(glow.value).toBe(1)
         showProp(o,prop,false,0,view(.1))
         expect(glow.value).toBe(0)
         return fraction
      }
      expect(transition(30)).toBeCloseTo(transition(120),8)
   }
   const lamp=wayside.make('lantern')
   showProp(place('lantern'),lamp,false,0,{...view(),journal:{completed:0,checkpoint:'spinney'}})
   expect(lamp.userData.lit.value).toBe(1)
   expect(wayside.make('lantern').userData.lit.value).toBe(0)
})

it('leaves a post standing before Vooo, and only takes it away with the lens inside of it',()=>{
   const at=new V(0,0,2),prop=new T.Group()
   clearPost(prop,at,new V(0,1.1,4));expect(prop.visible).toBe(true)
   clearPost(prop,at,new V(.1,1.1,2.1));expect(prop.visible).toBe(false)
   clearPost(prop,at,new V(0,1,-4));expect(prop.visible).toBe(true)
   expect(at.y).toBe(0)
})

it('keeps Moss’s gaze, the spring and the larger canopy mushroom independent',()=>{
   const w=new Wayside({},3,3),p=w.make('stall'),q=w.make('stall')
   showProp(place('stall'),p,false,0,view())
   expect(p.getObjectByName('Moss gaze')!.rotation.y).not.toBe(0)
   expect(q.getObjectByName('Moss gaze')!.rotation.y).toBe(0)
   const o=place('mushroom'),m=w.make('mushroom'),spring=w.make('spring')
   showProp(o,m,false,0,{...view(),ride:{vent:o,age:0}})
   expect(m.userData.cap.scale.y).toBeLessThan(.75)
   expect(spring.scale.y).toBe(1)
   expect(w.make('mushroom').userData.cap.scale.y).toBe(1.12)
})

it('reveals a hollow velvet-lined box under a hinged cedar lid',()=>{
   const chest=place('chest'),box=new Wayside({},1,1).make('chest')
   const ray=new T.Raycaster(new V(.03,1.4,.05),new V(0,-1,0))
   function top(){
      box.updateMatrixWorld()
      return ray.intersectObjects(meshes(box).filter(m=>m.visible))[0].point.y
   }
   expect(top()).toBeGreaterThan(.62)
   showProp(chest,box,true,4,view())
   expect(top()).toBeLessThan(.2)
   expect(top()).toBeGreaterThan(.1)
   showProp(chest,box,false,0,view())
   expect(top()).toBeGreaterThan(.62)
})

// The lantern may cost more than it did at first (2466), and still less than a chest: at every checkpoint the lens stops
// right behind one, and its eaves and rings showed their corners. Since round things take as many corners as they need
// (src/art/round.ts) the spring costs five per cent more, and the stall one and a half. The lens passes right over the
// bud of a lantern, so that and its leaves are round as well.
it('keeps per-object draw and triangle counts within the cost of the original props',()=>{
   const w=new Wayside({},4,4)
   for(const [kind,draws,triangles] of [
      ['lantern',3,4600],['sign',2,1450],['chest',3,5300],
      ['spring',2,6300],['tablet',3,6250],['stall',12,25100]
   ] as const){
      const nodes=meshes(w.make(kind))
      expect(nodes.length,kind).toBeLessThanOrEqual(draws)
      let total=0
      for(const {geometry:g} of nodes){
         expect(g.attributes.position.array.every(Number.isFinite),kind).toBe(true)
         expect(g.attributes.normal.array.every(Number.isFinite),kind).toBe(true)
         total+=(g.index?.count??g.attributes.position.count)/3
      }
      expect(total,kind).toBeLessThanOrEqual(triangles)
   }
})

it('shares the cut of a prize with the world, and uploads only live collectible transforms',()=>{
   const u={},items=[
      {kind:'gem' as const,id:'out',at:new V(0,0,96)},
      {kind:'gem' as const,id:'got',at:new V(1,0,-2)},
      {kind:'gem' as const,id:'lens',at:new V(0,1,4)},
      {kind:'gem' as const,id:'near',at:new V(2,2,-3)},
      {kind:'heart' as const,id:'health',at:new V(2,2,-7)},
      {kind:'star' as const,id:'seed',at:new V(3,2,-8)}
   ]
   const treasure=new Treasure(u,items),eye=new V(0,1,4),inventory=new Set(['got'])
   const state={hero:{p:new V()},journal:{inventory}}
   const t=2.8
   treasure.update(state,eye,t)
   const [gems,hearts,stars]=treasure.batch.map(b=>b.inst)
   for(const [i,kind] of (['gem','heart','star'] as const).entries()){
      const inst=treasure.batch[i].inst,held=jewel(u,kind)
      expect(inst.count).toBe(1)
      expect(inst.userData.shared).toBe(kind)
      expect(inst.geometry).toBe(held.geometry)
      expect(inst.material).toBe(held.material)
      expect(inst.instanceMatrix.updateRanges).toEqual([{start:0,count:16}])
   }
   const matrix=new T.Matrix4(),ref=new T.Object3D()
   gems.getMatrixAt(0,matrix)
   ref.position.copy(items[3].at)
   ref.position.y+=.087*Math.sin(t*2.56+3*.618)
   ref.rotation.set(0,t*1.83+.479*3,.043*Math.cos(.931*3+t*2.14))
   ref.updateMatrix()
   for(const [i,value] of ref.matrix.elements.entries())expect(matrix.elements[i]).toBeCloseTo(value,5)
   inventory.add('near')
   treasure.update(state,eye,t,v=>v.z> -8)
   expect(gems.visible).toBe(false)
   expect(hearts.count).toBe(1)
   expect(stars.visible).toBe(false)
   inventory.delete('near')
   treasure.update(state,eye,t)
   expect(gems.visible&&stars.visible).toBe(true)
   expect(gems.instanceMatrix.updateRanges).toHaveLength(1)
})

it('shows a single, solid guardian reward and never mutates progress while drawing it',()=>{
   const journal={flags:new Set<string>()},jan={gift:new V(3,0,-1),picked:-9}
   const run={journal,jan,t:1,hero:{p:new V(4,0,-1)}},eye=new V(7,1,2)
   const prize=container({},run)
   prize.change(1,eye)
   expect(prize.root.visible).toBe(false)
   journal.flags.add('memory')
   prize.change(1,eye)
   expect(prize.root.visible).toBe(true)
   const [jewel]=meshes(prize.root)
   expect(jewel.userData.shared).toBe('container')
   expect(meshes(prize.root)).toHaveLength(1)
   const ray=new T.Raycaster(new V(.01,.02,1),new V(0,0,-1))
   expect(ray.intersectObject(jewel).length).toBeGreaterThanOrEqual(2)
   jan.picked=1
   journal.flags.add('container')
   run.t=1.5
   prize.change(run.t,eye)
   expect(prize.root.position.x).toEqual(4)
   run.t=2
   prize.change(run.t,eye)
   expect(prize.root.visible).toBe(false)
   expect([...journal.flags]).toEqual(['memory','container'])
})
