import type {Section} from '../../berry/game/route'
import {deckOf,paths} from '../stage/isles'

const road=(...ids:string[])=>ids.flatMap(id=>(id in paths?paths[id as keyof typeof paths]:deckOf.get(id)!.road).road)
export const areas:Section[]=[
 {name:'The Blossom Isles',mark:[-59.4,-73.6],label:[-52,-104],
  route:[...road('lamp','lampBridge','root','meadowSteps','meadow','plankBridge','slab'),[37.5,-83.4],[40.7,-82.6],[43.1,-79.4],...road('mill','cloudWay','pond')],
  branches:[road('ascent','rootBridge'),road('spring')],
  blurb:'Two silver bells hold the Orchard Gate. Find something that reaches them, and call the clouds to cross the gulf.'},
 {name:'The Root Hollows',mark:[4.9,-26],label:[30,-8],route:[],branches:[],blurb:'The great flower sleeps at the foot of the taproot.'},
 {name:'The Hollow Trunk',mark:[0,0],label:[-34,6],route:[],branches:[],blurb:'Round and round, inside the oldest tree in the sky.'},
 {name:'The Canopy',mark:[20,20],label:[44,30],route:[],branches:[],blurb:'Four boughs, and the wind in between.'},
 {name:'The King’s Terraces',mark:[116,56],label:[104,33],route:[],branches:[],blurb:'Somebody up there is dancing, out of step.'}
]
