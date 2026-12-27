import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import type {Orders} from '../cherry/game/run'
import {isleAt} from '../cherry/stage/isles'
import {belfry,forecourt,roost} from '../cherry/stage/terraces'
import {V} from '../src/math'
import {scale} from './burglar'
import {fresh} from './orchard'
import {higher} from './waltz'

describe('The sky about the terraces',()=>{
   it('leads nobody to the bell house but on the back of the crane',()=>{
      const r=scale('crane',false,900_000)
      expect(r.holes).toEqual([])
      expect(r.places).toBeGreaterThan(1500)
   },900_000)
   it('lets the very same searcher land there out of a higher wind',()=>{
      expect(scale('crane',true,400000).holes).toHaveLength(1)
   },900_000)
   it('never strands anybody on an isle that is only there to be looked at',()=>{
      const lost:string[]=[]
      for(const s of [forecourt,belfry,roost])for(const dash of [false,true])for(let k=0;k<16;k++){
         const run=fresh('light5',5,[...higher,'light3','light4','stepsLight','crane','flown','bellLight','grandStair'],5),h=run.hero,a=k*Math.PI/8
         h.set(new V(s.x+Math.sin(a)*(s.w+1.5),s.y+2.4,-(s.n+Math.cos(a)*(s.d+1.5))),0);h.grounded=false
         for(let i=0;i<120*90&&!h.grounded&&!run.spill;i++){const o=neutral() as Orders;o.east=Math.sin(a);o.north=Math.cos(a);o.hold=true;o.dash=dash;o.jump=!run.trail.canopy.up&&i%20===3;run.step(o)}
         const isle=isleAt(h.p.x,-h.p.z,h.p.y)
         if(h.grounded&&isle?.far)lost.push(`${s.id} ${k} ${dash} on ${isle.id}`)
         if(!h.grounded&&!run.spill)lost.push(`${s.id} ${k} ${dash} never comes down`)
      }
      expect(lost).toEqual([])
   },900_000)
})
