import {describe,expect,it} from 'vitest'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {Journal} from '../banana/game/journal'
import {Run} from '../banana/game/run'
import {at,cellarY,gantryY,isle,northBank,tide} from '../banana/stage/plan'
import {flood,type Move} from './seek'

// Somebody very stubborn again, this time in the cellar.
const all:Move[]=[[true,0,.4],[true,2,2],[false,2,1.6],[true,4,5]]
const fresh=(...flags:string[])=>{const j=new Journal();for(const f of ['parasol','sling','shield',...flags])j.flags.add(f);return new Run(new Floor(new Directory()),j)}
describe('the gates of the underworks',()=>{
   const armed=['westSwitch','eastSwitch','feed','light1','press','steam','wheelS','wheelM','wheelL','lift','rootsOpen','sword','doorCut','gateCut']
   const ground=(run:Run)=>{for(const e of run.enemies)e.hit=9;run.trail.reset();return run}
   it('has no way over the lake without the rafts, nor further than the first of them goes',()=>{
      for(const [flags,from,seen] of [
         [[],at(50,-3,cellarY),(x:number,n:number)=>n>1.5&&x<60&&'isle'],
         [['raftA'],at(45,14,isle.y),(x:number,n:number)=>n>10&&(x>58||x<30)&&'bank']
      ] as const){
         const run=ground(fresh(...armed,...flags)),holes:string[]=[]
         const r=flood(run,from,p=>p.y>tide.high-.4&&p.y<5&&-p.z>-7&&-p.z<28,p=>{const id=run.hero.grounded&&seen(p.x,-p.z);if(id&&holes.length<4)holes.push([p.x,-p.z,p.y].map(v=>v.toFixed(1)).join())},{grid:2.2,turns:10,moves:all})
         expect([r.left,r.patches>8,holes]).toEqual([0,true,[]])
      }
   },900_000)
   it('has no way up to the gantry but the basket, nor to the walk in the south but both plates',()=>{
      for(const [flags,from,ok] of [
         [['raftA','raftB','raftC'],at(72,25.4,northBank.y),(p:{x:number;y:number;z:number})=>p.y>gantryY-.4],
         [['raftA','raftB','raftC','basket','swingA'],at(68.2,23.4,gantryY),(p:{x:number;y:number;z:number})=>p.y>gantryY-.4&&-p.z<3]
      ] as const){
         const run=ground(fresh(...armed,...flags)),holes:string[]=[]
         const r=flood(run,from,p=>-p.z>-6&&p.y>(flags.length>3?gantryY-3:.2),p=>{if(run.hero.grounded&&ok(p)&&holes.length<4)holes.push([p.x,-p.z,p.y].map(v=>v.toFixed(1)).join())},{grid:2.4,turns:9,moves:all})
         expect([r.left,r.patches>8,holes]).toEqual([0,true,[]])
      }
   },900_000)
})
