import {Charger,type Temper} from '../../src/gameplay/charger'
import type {Roamer} from './places'

// A grape that has woken up on the wrong side. It strolls. When it sees Vooo
// it shakes itself, and then it rolls: straight on, until something stops it.
// What stops it makes it dizzy.
const cross:Temper={
   walk:1.25,charge:6.4,sight:[1.1,8],level:1.4,aim:4,brace:.72,burst:1.9,spent:1.1,bumped:2.2,staggered:1.5,rest:1.5,turns:6,ramp:true,
   climbs:.34,drops:.6,wet:.12,lead:.36,recoil:[5.4,3.9],beat:[0,5.2,24,0],bump:'thud'
}
export class Grumbler extends Charger<Roamer>{
   override readonly heart=.40
   constructor(def:Roamer,index:number){super(def,index,cross)}
}
