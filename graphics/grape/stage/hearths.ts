import {V} from '../../src/math'
import {falls,ground} from './land'

/** A point on the path beside the falls, on the ground. */
export const on=(s:number,side=0,up=0)=>{const p=falls.at(s,side);p.y=ground(p.x,-p.z)+up;return p}
/** Where the fire is, where it can rest, and where it belongs. */
export const source=on(5.2,-1.75),rest=on(16.6,-1.8),shelf=new V(-83.1,6.3,2.4)
// North: across the road under her nose, and up to the shrine on two leaves.
const at=(x:number,n:number,y=ground(x,n))=>new V(x,y,-n)
export const spark=at(17.6,56.4),halt=at(.9,60.9),leafA={x:3.5,z:-62.5,low:1.35,high:5.6},leafB={x:6.95,z:-62.9,low:5.6,high:9.75},niche=at(8.6,73.0)
export const lee=[at(10.9,56.0),at(5.7,56.2)]
