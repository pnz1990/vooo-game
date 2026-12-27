import * as T from 'three'
import type {Fields} from '../../src/render/field'
import {Solids} from '../../src/gameplay/solids'
import {aerie} from './aerie'
import {arbour} from './arbour'
import {ballroom,bellBodies} from './ballroom'
import {bodies,pick} from './bodies'
import {cavern,hallBodies} from './cavern'
import {heartBodies} from './timber'
import {nave,ribBodies} from './nave'
import {porch,porchBodies} from './porch'
import {barrow} from './canopy'
import {boughBodies} from './knotwork'
import {crags} from './crag'
import {halls,windmill} from './crafts'
import {elder} from './elder'
import {hollow} from './hollow'
import {sakuras} from './sakura'
import {itself,skins,sturdy} from '../../src/gameplay/stout'
import {rubble,shrubs} from './turf'
import {undergrowth} from './undergrowth'
import {ways} from './ways'

// The solid world of Cherry Sky. The page hands in what it has drawn, a
// test may leave that to this function. Both play in the same place.
export interface Built{crags:T.Object3D;halls:T.Object3D;mill:T.Object3D;stones:T.Object3D;gate:T.Object3D
   ways:T.Object3D;hall:T.Object3D;green:T.Object3D;sprouts:T.Object3D;shrubs:T.Object3D;fair:T.Object3D;grove:T.Object3D
   tree:T.Object3D;high:T.Object3D;porches:T.Object3D;terraces:T.Object3D}
const drawn=(u:Fields):Built=>({crags:crags(u),halls:halls(u),mill:windmill(u),stones:rubble(u),gate:hollow(u),ways:ways(u),hall:cavern(u),green:undergrowth(u),sprouts:nave(u),shrubs:shrubs(u),fair:arbour(u),grove:sakuras(u),
   tree:elder(u),high:aerie(u),porches:porch(u),terraces:ballroom(u)})
export function firm(u:Fields,built=drawn(u)){
   const solids=new Solids(bodies(built.crags) as T.Group)
   solids.add(built.halls);solids.add(built.mill);solids.add(built.stones)
   // The hull is bitten out round the passage, so its lining and the rocks
   // that close the front have to hold as well.
   solids.add(built.gate,m=>['Gate timber','Gate roots','Gate rock','Passage'].includes(m.name))
   solids.add(hallBodies());solids.add(heartBodies());solids.add(ribBodies());solids.add(porchBodies());solids.add(boughBodies());solids.add(bellBodies())
   solids.add(thickets(built))
   // The combs hang where a head gets to.
   solids.dress(built.sprouts,/^(Honeycomb|Wax)$/)
   return solids
}
// What grows. The lens looks past it, and goes round it when Vooo stands
// still. A cap as wide as a table is a wall to it.
function thickets({ways,hall,green,sprouts,shrubs,fair,grove,tree,high,porches,terraces}:Built){
   const root=new T.Group(),get=(o:T.Object3D,name:string)=>o.getObjectByName(name) as T.Mesh
   for(const m of [
      skins(get(green,'Glowing caps'),'Mushrooms',{wide:.4,tall:.62}),skins(get(sprouts,'Caps in the trunk'),'Mushrooms in the trunk',{wide:.4,tall:.62}),
      skins(get(shrubs,'Azalea mass'),'Azaleas',{wide:.4,slim:.9}),skins(get(shrubs,'Laurel mass'),'Laurels',{wide:.4,slim:.9}),
      skins(get(fair,'Hedge'),'Hedge',{wide:.4,slim:.94}),limbs(grove),
      sturdy(get(tree,'Twigs'),'Side branches',.26),
      // One goes in under it.
      skins(get(high,'Barrow stones orchard'),'Barrow stones',{wide:.24,tall:.4,within:(x,n)=>Math.hypot(x-barrow.x,n-barrow.n)>1.2}),
      skins(get(porches,'Porch metal'),'Eggs',{wide:.4}),skins(get(terraces,'Terrace timber'),'Terrace timber',{wide:.16,tall:.8})
   ]){m.userData.sheer=!m.name.startsWith('Mushrooms');root.add(m)}
   // Boards and steps hold from the side and from below. On top one walks on
   // the course that laid them, higher above this than any riser is tall.
   root.add(itself(get(ways,'Planks'),'Planks',.3),itself(get(ways,'Stone steps'),'Stone steps',.3),itself(get(porches,'Trunk stair'),'Trunk stair',.3))
   // The roots beside a way over roots, and the blocks in the wall of the hall.
   root.add(itself(get(ways,'Living roots'),'Living roots'),itself(get(hall,'Hollow roots'),'Hollow roots'),skins(get(hall,'Hall blocks'),'Hall blocks',{wide:.5,slim:.95,corners:26}))
   root.updateMatrixWorld(true)
   return root
}
// The lower limbs of the cherry trees, as far as a head gets.
function limbs(grove:T.Object3D){
   const m=new T.Matrix4(),all:number[]=[]
   grove.traverse(o=>{
      if(!(o instanceof T.InstancedMesh)||!o.name.startsWith('Cherry limbs'))return
      for(let i=0;i<o.instanceMatrix.count;i++){
         o.getMatrixAt(i,m)
         const g=pick(((o.userData.distant??o.geometry) as T.BufferGeometry).clone().applyMatrix4(m),(a,b,c)=>Math.min(a.y,b.y,c.y)<m.elements[13]+3.4)
         all.push(...g.attributes.position.array)
      }
   })
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(all,3));g.setIndex(Array.from({length:all.length/3},(_,i)=>i))
   const mesh=new T.Mesh(g);mesh.name='Cherry limbs'
   return mesh
}
