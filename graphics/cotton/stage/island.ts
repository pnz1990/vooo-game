import type * as T from 'three'
import {sward} from '../../src/art/sward'
import {trestles} from '../../src/environment/trestles'
import {Waterfall} from '../../src/environment/waterfall'
import {Site} from '../../src/gameplay/site'
import {Terrain} from '../../src/gameplay/terrain'
import type {Fields} from '../../src/render/field'
import {Directory,surface,type Floor,type Place,type Roamer} from '../game/places'
import {floorGrowth,floorOf} from '../render/paints'
import {flora,shadeAt,trees,type Flora} from './flora'
import {beyond,ground,lanes,relief} from './land'
import {spans} from './crossings'
import {lid} from './lid'
import {village,type Village} from './village'

/** The great fall: over the edge high up in the north wall, and past the gallery, which runs along behind it. */
export const fall=new Waterfall({name:'The great fall',sill:[4,24.5,-47.6],width:7.2,launch:[0,5.0],upstream:[.2,2.6],inletSeconds:3,seed:91,ink:[1.06,.72,.84]})
export interface Isle{site:Site<Place,Roamer>;floor:Floor;land:T.Group;lid:T.Group;flora:Flora;town:Village}
export function island(u:Fields):Isle{
   const book=new Directory(),site=new Site<Place,Roamer>(u,book)
   const land=relief.mesh(floorOf(u),(x,n,_y,out)=>{out.u=Math.min(9,lanes.at(x,n).distance);out.v=shadeAt(x,n);out.mask=[1,0,.5]},'Ground')
   const plants=flora(u),sky=lid(u,plants.to)
   site.set(plants.rocks);const town=village(u,site,plants);site.set(trestles(u,spans,{seed:31,planks:0xc98f6a,edge:0x74484a}))
   for(const g of [plants.wood,plants.crowns,plants.low,plants.grass,plants.crystals])site.show(g)
   const floor=new Terrain<Place>(book,{at:surface},site.matter,{beyond})
   plants.grass.add(sward(u,{ground:land.children as T.Mesh[],growth:floorGrowth,high:.20,lying:site.matter,keep:(_x,y,_z,way)=>y>.3&&way>-.2}))
   for(const [x,n,,s] of trees)floor.add({x,z:-n,radius:.24*s,bottom:ground(x,n)-.3,top:ground(x,n)+4*s})
   for(const {x,n,s} of plants.firm)floor.add({x,z:-n,radius:.30*s,bottom:ground(x,n)-.4,top:ground(x,n)+.95*s})
   return {site,floor,land,lid:sky,flora:plants,town}
}
