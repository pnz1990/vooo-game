import {V} from '../../src/math'
import type {Glow} from '../render/glow'
import {buds,fall,flower,level,spot} from './hollows'
import {growing} from './undergrowth'
import {combs,lights} from './nave'
import {clumpGlows} from './sprouts'
import {seat} from './heartwood'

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

// What burns in the trunk above: lanterns, and honey that has kept its sun.
export const hearts:Glow[]=[
   ...lights.map(([d,r,y,s]):Glow=>({at:seat(d,r,y-.1),reach:5.6*s+1.4,power:3.7*s,ink:[1,.62,.27]})),
   ...combs.map(([d,r,y,w,l]):Glow=>({at:seat(d,r,y-l*.5),reach:3.6+w*2,power:2.6+w,ink:[1,.58,.16]})),
   ...clumpGlows
]
