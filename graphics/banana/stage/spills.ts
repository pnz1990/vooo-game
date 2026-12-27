import type {Slick} from '../../src/gameplay/slick'
import {cellarY,floorY,upper} from './plan'

// Banana oil. Nobody has wiped a floor here for eighty years. It lies where he comes by before he has the Grip Soles, right
// before the chest they are in, and once more behind it, so that he can enjoy them.
export const outside:Slick[]=[{x:31.4,n:38.2,y:upper,r:1.9,long:1.4,turn:.3}]
export const inside:Slick[]=[
   {x:60,n:-13.4,y:floorY,r:2.5,long:1.3,turn:-.15},{x:44,n:4,y:floorY,r:2.3,long:1.2,turn:.9},{x:89,n:-17.6,y:floorY,r:2.7,long:1.25,turn:-.2},
   {x:99.6,n:-23.6,y:floorY,r:3.0,long:1.3,turn:-.45},{x:82,n:15.4,y:floorY,r:2.3,long:1.3,turn:.1}]
export const below:Slick[]=[{x:47.6,n:-5.0,y:cellarY,r:1.7,long:1.4,turn:.1}]
export const spills=[...outside,...inside,...below]
