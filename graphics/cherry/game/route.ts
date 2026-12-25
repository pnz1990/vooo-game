import type {Section} from '../../src/gameplay/atlas'
import {deckOf,paths} from '../stage/isles'

const road=(...ids:string[])=>ids.flatMap(id=>(id in paths?paths[id as keyof typeof paths]:deckOf.get(id)!.road).road)
export const areas:Section[]=[
 {name:'The Blossom Isles',mark:[-59.4,-73.6],label:[40.5,-104.4],
  route:[...road('lamp','lampBridge','root','meadowSteps','meadow','plankBridge','slab'),[37.5,-83.4],[40.7,-82.6],[43.1,-79.4],...road('mill','cloudWay','pond')],
  branches:[road('ascent','rootBridge'),road('spring')],
  blurb:'Two silver bells hold the Orchard Gate. Find something that reaches them, and call the clouds to cross the gulf.'},
 // It lies under the tree. The chart has a window for it.
 {name:'The Root Hollows',mark:[4.9,-26],label:[-40.8,-36.7],route:[],branches:[],blurb:'The great flower sleeps at the foot of the tree. One of its buds is thirsty for light, the other waits for somebody who glows.'},
 {name:'The Hollow Trunk',mark:[0,0],label:[-34,6],route:[],branches:[],blurb:'Round and round, inside the oldest tree in the sky.'},
 {name:'The Canopy',mark:[49,33],label:[9,69.4],route:[],branches:[],blurb:'Four boughs, and the wind in between. Hold a jump under the parasol, and look for flowers that breathe.'},
 {name:'The King’s Terraces',mark:[80.6,52],label:[121.8,49.8],route:[],branches:[],blurb:'Somebody up there is dancing, out of step.'},
 {name:'The King’s Court',mark:[80.6,70.5],label:[118.3,68.3],route:[],branches:[],blurb:'A round floor under a paper sky. The gate below it opens for one tune only.'}
]
