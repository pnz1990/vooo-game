import {Directory as Shared,type Placed} from '../../src/gameplay/directory'
import type {PatrolPath} from '../../src/gameplay/enemies'
import type {Present} from '../../src/gameplay/parts'
import type {Terrain} from '../../src/gameplay/terrain'
import {ground,hill} from '../stage/land'

export type Kind='sign'|'lantern'|'chest'|'tablet'|'stall'|'folk'|'prize'
export interface Place extends Placed{kind:Kind}
export interface Roamer extends PatrolPath{id:string;area:number}
export const areas=['The beginning'] as const
export const surface=ground
export const presents:Record<string,Present>={}
export const gold:Record<string,number>={}
export class Directory extends Shared<Place,Roamer>{
   constructor(){
      super(surface)
      this.put('homeLight','lantern',this.at(-3,-3),'The first lantern.',{faces:[0,-6]})
      this.put('stall','stall',this.at(5,-1),'Moss',{faces:[2,-5]})
      this.put('topSign','sign',this.at(hill.x+2.4,hill.n-2),'Down there is where we came from.',{faces:[hill.x,hill.n-5],mark:0})
      this.gems('up',[[2,10],[5,24]],6)
   }
}
export type Floor=Terrain<Place>
