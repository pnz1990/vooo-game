import {V} from '../../src/math'
import type {Glow} from '../render/glow'
import {buds,fall,flower,level,spot} from './hollows'
import {growing} from './undergrowth'

// The sleeping flower breathes a little rose light. Awake, it fills the hall.
const pink:[number,number,number]=[1,.46,.55]
export const glows:Glow[]=[
   ...growing,
   {at:new V(flower.x,flower.y+1.6,0),reach:9,power:9,ink:pink},
   {at:spot(fall.deg,fall.r-1.6,level+1),reach:8,power:6,ink:[1,.6,.74]},{at:spot(250,10,level+.6),reach:9,power:4.4,ink:[1,.6,.74]},{at:spot(200,11,level+.6),reach:9,power:3.8,ink:[.94,.58,.78]},
   ...Object.values(buds).map((at):Glow=>({at,reach:5,power:4,ink:[1,.66,.3]})),
   {at:new V(0,31.4,0),reach:26,power:56,ink:[1,.66,.52],woken:true},{at:new V(0,36,8),reach:15,power:16,ink:[1,.72,.5],woken:true},{at:new V(9,34,-9),reach:15,power:14,ink:[1,.7,.52],woken:true},{at:new V(-9,34,-9),reach:15,power:14,ink:[1,.62,.6],woken:true},
   // Over the small flowers, not in them, or they would burn out.
   ...Object.values(buds).map((at):Glow=>({at:at.clone().setY(at.y+2.9),reach:11,power:11,ink:[1,.74,.46],woken:true}))
]
