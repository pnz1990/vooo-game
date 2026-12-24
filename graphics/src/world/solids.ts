import {Vector3} from 'three'
import {ground,normalAt} from './land'
import {Solids as Meshes} from '../gameplay/solids'
export type {Query} from '../gameplay/solids'

// The decorators of Berry's original lake can fall back to its analytic land.
export class Solids extends Meshes{
 private from=new Vector3()
 private down=new Vector3(0,-1,0)
 top(x:number,z:number,limit=61,normal?:Vector3){
    this.from.set(x,limit,z)
    const floor=ground(x,z)
    const hit=this.hit(this.from,this.down,limit-floor)
    if(hit&&hit.point.y>floor){
      if(normal&&hit.face)normal.copy(hit.face.normal).multiplyScalar(hit.face.normal.y>=0?1:-1)
      return hit.point.y
    }
    if(normal)normal.copy(normalAt(x,z))
    return floor
 }
}
