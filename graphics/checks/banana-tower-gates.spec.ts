import {describe,expect,it} from 'vitest'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {Journal} from '../banana/game/journal'
import {Run} from '../banana/game/run'
import {at} from '../banana/stage/plan'
import {crown,eastLoft,inTower,ledgeA,ring,south,street,tower,upY,westLoft,type Label} from '../banana/stage/tower'
import {flood,type Move} from './seek'

// The tower has three valves and one way up, and labels that open doors. The
// same stubborn somebody tries every jump there is, with the parasol, and
// without the label that a door wants.
// A tray that rests is no way to anywhere, but one may stand on it.
const tray=(p:{x:number;n:number})=>Math.abs(p.n+62)<1.5&&Math.abs(p.x-50)<3.9
const all:Move[]=[[true,0,.4],[true,2,2],[false,2,1.6],[true,4,5]]
const armed=['parasol','sling','shield','westSwitch','eastSwitch','feed','light1','press','steam','wheelS','wheelM','wheelL','lift','rootsOpen','sword','doorCut','gateCut','wheelF','light2','light3','tunnel','liftUp','shaft','clock']
function seal(from:[number,number,number],flags:string[],label:Label,bad:(p:{x:number;n:number;y:number})=>boolean,grid=2.2){
   const j=new Journal();j.completed=3;j.checkpoint='light3';for(const f of [...armed,...flags])j.flags.add(f)
   const run=new Run(new Floor(new Directory()),j),t=run.trail.tower,holes:string[]=[]
   for(const e of run.enemies)e.hit=9
   for(const e of run.stampers)e.p.y=-90
   // Nobody stamps him on the way, and no tube takes him along by itself.
   t.stamps.step=()=>{};run.trail.reset();const reset=run.trail.reset.bind(run.trail);run.trail.reset=()=>{reset();t.label=label}
   const r=flood(run,at(...from),p=>inTower(p.x,-p.z,p.y,0)&&!t.tubes.ride&&p.y>from[2]-1.4,p=>{const q={x:p.x,n:-p.z,y:p.y};if(run.hero.grounded&&!t.tubes.ride&&bad(q)&&holes.length<4)holes.push([q.x,q.n,q.y].map(v=>v.toFixed(1)).join())},{grid,turns:8,moves:all,settle:2})
   return {...r,holes}
}
describe('the gates of the sorting tower',()=>{
   it('has no way up from the reception without a tube',()=>{
      const r=seal([50,-50,upY],[],0,p=>p.y>upY+2.4&&!tray(p))
      expect([r.left,r.patches>30,r.holes]).toEqual([0,true,[]])
   },900_000)
   it('has no way from the first loft to the ledge while the presents are shut',()=>{
      const r=seal([37,-62,westLoft.y],[],1,p=>(p.x>58.6||p.y>westLoft.y+1.5)&&!tray(p))
      expect([r.left,r.patches>12,r.holes]).toEqual([0,true,[]])
   },900_000)
   it('has no way from the ledge up to the ring',()=>{
      const r=seal([63,-62,ledgeA.y],['airA','gift1','gift2','gift3'],1,p=>p.y>eastLoft.y-.6)
      expect([r.left,r.patches>12,r.holes]).toEqual([0,true,[]])
   },900_000)
   it.each([[2,'a star'],[0,'nothing']] as const)('shuts the cage in the south for %i, who wears %s',(label,_)=>{void _
      const r=seal([62,-62,eastLoft.y],['airA'],label,p=>p.y>ring.y-.4&&p.x>south.x0+.3&&p.x<south.x1-.3&&p.n<south.n1-.5||p.y>street.y-.6)
      expect([r.left,r.patches>20,r.holes]).toEqual([0,true,[]])
   },900_000)
   it('has no way past the first gate of the street without a banana, nor out of it over the top',()=>{
      const r=seal([36.4,-75,street.y],['airA','airB'],3,p=>p.y>street.y-.1&&(p.x>street.x1-.2||p.x>street.gates[0]+.5&&!tray(p)))
      expect([r.left,r.holes]).toEqual([0,[]])
   },900_000)
   it('has no way up to the crown while the trays stand still',()=>{
      const r=seal([63,-70,street.y],['airA','airB'],3,p=>p.y>crown.y-1.4)
      expect([r.left,r.patches>6,r.holes]).toEqual([0,true,[]])
   },900_000)
   it('has no way from the crown to the clock while the presents are shut',()=>{
      const r=seal([52,-58,crown.y],['airA','airB','airC','spineOn'],1,p=>p.y>tower.floor-2||p.x>57.6&&p.y>crown.y+1.4)
      expect([r.left,r.patches>4,r.holes]).toEqual([0,true,[]])
   },900_000)
})
