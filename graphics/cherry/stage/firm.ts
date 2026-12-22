import * as T from 'three'
import type {Fields} from '../../src/render/field'
import {Solids} from '../../src/world/solids'
import {bellBodies} from './ballroom'
import {bodies} from './bodies'
import {hallBodies} from './cavern'
import {heartBodies} from './timber'
import {ribBodies} from './nave'
import {porchBodies} from './porch'
import {boughBodies} from './knotwork'
import {crags} from './crag'
import {halls,windmill} from './crafts'
import {hollow} from './hollow'
import {rubble} from './turf'

// The solid world of Cherry Sky. The page hands in what it has drawn, a
// test may leave that to this function. Both play in the same place.
export interface Built{crags:T.Object3D;halls:T.Object3D;mill:T.Object3D;stones:T.Object3D;gate:T.Object3D}
export function firm(u:Fields,built:Built={crags:crags(u),halls:halls(u),mill:windmill(u),stones:rubble(u),gate:hollow(u)}){
   const solids=new Solids(bodies(built.crags) as T.Group)
   solids.add(built.halls);solids.add(built.mill);solids.add(built.stones)
   // The hull is bitten out round the passage, so its lining and the rocks
   // that close the front have to hold as well.
   solids.add(built.gate,m=>['Gate timber','Gate roots','Gate rock','Passage'].includes(m.name))
   solids.add(hallBodies());solids.add(heartBodies());solids.add(ribBodies());solids.add(porchBodies());solids.add(boughBodies());solids.add(bellBodies())
   return solids
}
