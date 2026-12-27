import {expect,it} from 'vitest'
import {Floor} from '../cherry/game/floor'
import {Journal} from '../cherry/game/journal'
import {Directory} from '../cherry/game/places'
import {Run} from '../cherry/game/run'
import {duel,lastDance,openGate,walkUp} from './dancer'
import {blossomIsles,Drifter,rootHollows} from './drifter'
import {solids} from './orchard'
import {crownUp,hollowTrunk} from './petals'
import {watchScenes} from './scenes'
import {terraces} from './waltz'
import {canopy} from './wings'

// The whole of Cherry Sky in one go, from the first breeze to the last dance,
// with nothing handed to him. And as somebody plays who stops for the day at
// every lantern. Only the bombs are away: other checks play among them.
const wake=(page?:object)=>{
   const run=new Run(new Floor(new Directory(),solids),new Journal(page as never))
   run.enemies.length=0;run.enemies.push(...run.beetles)
   return run
}
it.each([false,true])('plays Cherry Sky from the first breeze to the last dance (stops at every lantern %s)',stops=>{
   let run=wake(),c=new Drifter(run)
   const scenes=watchScenes(run)
   const parts=[blossomIsles,rootHollows,(c:Drifter)=>{hollowTrunk(c);crownUp(c)},canopy,terraces]
   for(const [i,part] of parts.entries()){
      part(c)
      expect(run.journal.completed).toBe(i+1)
      expect(run.journal.checkpoint).toBe('light'+(i+1))
      expect(run.falls).toBe(0)
      if(stops){
         run=wake(JSON.parse(JSON.stringify(run.journal.snapshot())));c=new Drifter(run).wait(.5)
         expect(run.hero.grounded).toBe(true)
         expect(run.journal.completed).toBe(i+1)
      }
   }
   openGate(c);walkUp(c);duel(c,{slow:.25});lastDance(c)
   for(const f of ['king','memory','container','danced','home'])expect(run.journal.flags.has(f),f).toBe(true)
   if(!stops)expect(scenes.seen.size).toBeGreaterThan(10)
   expect(scenes.shut).toEqual([])
},900_000)
