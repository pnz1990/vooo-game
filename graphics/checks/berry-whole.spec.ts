import {beforeAll,expect,it} from 'vitest'
import type {Floor} from '../berry/game/floor'
import {canopy,falls,fields,guardian,highland,hill,meadow,terraces,village,Villager} from './villager'

let floor:Floor
beforeAll(()=>{floor=village()},30000)

// From Grandmother's door to the last word with Jan, by the real walls, rocks
// and houses, with nothing handed to him. And as somebody plays who stops
// for the day at every lantern.
it.each([false,true])('plays Berry Village from the first step to the feast (stops at every lantern %s)',stops=>{
   const v=new Villager(floor)
   for(const [i,part] of [meadow,hill,fields,canopy,falls,highland,terraces].entries()){
      part(v)
      expect(v.run.journal.completed).toBe(i+1)
      if(stops){
         v.reload();v.wait(.5)
         expect(v.hero.grounded).toBe(true)
         expect(v.run.journal.completed).toBe(i+1)
      }
   }
   guardian(v)
   const {run}=v
   expect(run.falls).toBe(0)
   expect(run.seeds).toBe(3)
   expect(v.deepest).toBeLessThan(.005)
},60000)
