import type * as T from 'three'
import {Site} from '../../src/gameplay/site'
import {Terrain} from '../../src/gameplay/terrain'
import type {Fields} from '../../src/render/field'
import {soilOf} from '../../src/render/soil'
import {Directory,surface,type Floor,type Place,type Roamer} from '../game/places'
import {beyond,lanes,relief} from './land'

export interface Isle{site:Site<Place,Roamer>;floor:Floor;land:T.Group}
export function island(u:Fields):Isle{
   const book=new Directory(),site=new Site<Place,Roamer>(u,book)
   const land=relief.mesh(soilOf(u),(x,n,_y,out)=>{out.u=Math.min(9,lanes.at(x,n).distance);out.v=.6;out.mask=[1,0,.5]},'Ground')
   const floor=new Terrain<Place>(book,{at:surface},site.matter,{beyond})
   return {site,floor,land}
}
