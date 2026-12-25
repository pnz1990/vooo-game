import {V} from '../../src/math'
import {falls,ground} from './land'

/** A point on the path beside the falls, on the ground. */
export const on=(s:number,side=0,up=0)=>{const p=falls.at(s,side);p.y=ground(p.x,-p.z)+up;return p}
/** Where the fire is, where it can rest, and where it belongs. */
export const source=on(5.2,-1.75),rest=on(16.6,-1.8),shelf=new V(-83.1,6.3,2.4)
