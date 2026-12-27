import {clamp,damp} from '../../src/math'
import {arm,backAt,backWide,emblem} from '../stage/emblem'
import {beamAt,onBeam,type Beam} from '../../src/gameplay/round'
import {stays} from '../stage/roofs'
import type {Run} from './run'
import type {Shift} from './shift'

// The banana on the roof turns with the wind, if nobody ties it down. By day
// the wind comes along the coast, and by night it blows off the land: then the
// stalk points out over the harbour.
export const quarter=Math.PI/2,swing=.86
export class Vane implements Beam{
   readonly x=emblem.x;readonly n=emblem.n;readonly long=arm
   angle=0;spin=0
   // It shivers in its ropes before it is free.
   tug=0
   readonly top=backAt
   readonly wide=backWide
   readonly deep=(u:number)=>1.4+2.4*backWide(u)
   constructor(readonly r:Run,readonly shift:Shift){r.floor.beams.push(this);this.reset()}
   get free(){return stays.every(o=>this.r.journal.flags.has(o.id))}
   get goal(){return this.free&&(this.shift.night&&this.shift.on)?quarter:0}
   reset(){this.angle=this.goal;this.spin=0}
   // Where on it he stands, if he does.
   here(){const {p,grounded}=this.r.hero,{u,w}=onBeam(this,p.x,-p.z);return grounded&&Math.abs(u)<=arm&&Math.abs(w)<=backWide(u)&&Math.abs(p.y-backAt(u))<.4?u:undefined}
   at(u:number,w=0){const p=beamAt(this,u,w);return {...p,y:backAt(u)}}
   step(dt:number){
      const d=this.goal-this.angle,late=this.shift.since>.7
      // It is heavy: slowly off, and slowly to a halt.
      this.spin=damp(this.spin,late?clamp(d*1.5,-swing,swing):0,2.1,dt)
      if(Math.abs(d)<.0015&&Math.abs(this.spin)<.004){this.angle=this.goal;this.spin=0}
      this.angle+=this.spin*dt
      this.tug=damp(this.tug,0,1.3,dt)
   }
}
