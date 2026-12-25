import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {Journal} from '../banana/game/journal'
import {Run,tick} from '../banana/game/run'

// A lamp is where one catches one's breath. Whoever wakes beside one and first
// looks round for a while finds nobody at his throat, by day or by night.
const early=['parasol','sling','shield','westSwitch','eastSwitch','feed'],late=[...early,'light1','press','steam','wheelS','wheelM','wheelL','lift','sword','light2','light3','tunnel','liftUp','shaft','clock','spineOn','light4','pendulum','shifted']
const lamps=[...new Directory().named.values()].filter(o=>o.kind==='lantern'&&o.stop).map(o=>o.id)
describe('the lamps',()=>{it('nobody is hurt while he looks round beside a lamp',()=>{
   const bad:string[]=[]
   for(const id of lamps)for(const [when,flags] of [['by day',late],['by night',[...late,'nightShift']]] as const){
      const j=new Journal();for(const f of flags)j.flags.add(f)
      j.checkpoint=id;j.completed=5
      const run=new Run(new Floor(new Directory()),j),from=run.hero.p.clone(),hearts=j.hearts
      const near=Math.min(99,...run.patrol.filter(o=>!o.peace).map(o=>o.p.distanceTo(from)))
      let closest=near
      for(let i=0;i<5/tick;i++){run.step(neutral());run.sounds.length=0;closest=Math.min(closest,...run.patrol.filter(o=>!o.peace).map(o=>o.p.distanceTo(run.hero.p)))}
      if(j.hearts<hearts||run.hero.p.distanceTo(from)>1.2||near<5)bad.push(`${id} ${when}: hearts ${hearts}→${j.hearts}, nearest ${near.toFixed(1)}, then ${closest.toFixed(1)}, moved ${run.hero.p.distanceTo(from).toFixed(1)}`)
   }
   expect(bad).toEqual([])
},60_000)})
