import {expect,it} from 'vitest'
import {Floor} from '../volcano/game/floor'
import {Journal} from '../volcano/game/journal'
import {Run} from '../volcano/game/run'
import {Climber,crater,finale,halls,mine,shoulder,slopes} from './climber'
import {book,solids} from './peak'

// The whole of Strawblaze Volcano in one go, from the first step to Strawfuzz
// asleep, with nothing handed to him. And as somebody plays who stops for the
// day at every lantern. Only the berries on the road are away: other checks
// play among them.
const wake=(page?:object)=>{const run=new Run(new Floor(book,solids),new Journal(page as never));run.enemies.length=0;return run}
it.each([false,true])('plays the volcano from the first step to the last word (stops at every lantern %s)',stops=>{
   let run=wake(),c=new Climber(run)
   for(const [i,part] of [slopes,halls,shoulder,mine,crater].entries()){
      part(c)
      expect(run.journal.completed).toBe(i+1)
      if(stops){
         run=wake(JSON.parse(JSON.stringify(run.journal.snapshot())));c=new Climber(run);c.wait(.5)
         expect(run.hero.grounded).toBe(true)
         expect(run.journal.completed).toBe(i+1)
      }
   }
   finale(c)
   expect(run.journal.flags.has('memory')).toBe(true)
},900_000)
