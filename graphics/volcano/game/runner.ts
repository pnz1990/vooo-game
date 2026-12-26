import {Charger,type Temper} from '../../src/gameplay/charger'
import type {Runner} from './places'

// The Strawblaze. It trots along its beat until Vooo is ahead of it, digs
// in for half a second, then burns off in a dead straight line. After a
// burst it has to catch its breath.
export const burst=3.1
const trot=1.72
const hot:Temper={
   walk:trot,charge:trot*burst,sight:[1.05,6.4],level:1.3,aim:.95,brace:.5,burst:1.1,spent:.8,bumped:.8,staggered:1.35,rest:1.6,turns:5.4,
   climbs:.36,drops:9,lead:.34,recoil:[5.2,3.9],beat:[1,1,7,8.5],bump:'fizzle'
}
export class Blaze extends Charger<Runner>{
   constructor(def:Runner,index:number){super(def,index,hot)}
}
