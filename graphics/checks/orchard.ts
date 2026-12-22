import {Floor} from '../cherry/game/floor'
import {Journal} from '../cherry/game/journal'
import {Directory} from '../cherry/game/places'
import {Run} from '../cherry/game/run'
import {firm} from '../cherry/stage/firm'
import {lights} from '../src/render/field'

// The same rock, bark and boards the player collides with.
export const solids=firm(lights())
export const fresh=(checkpoint?:string,completed=0,flags:string[]=[],limit=1,tame=true)=>{
   const j=new Journal()
   if(checkpoint)j.checkpoint=checkpoint
   j.completed=completed;flags.forEach(f=>j.flags.add(f))
   const run=new Run(new Floor(new Directory(),solids),j,limit)
   if(tame)run.enemies.length=0
   return run
}
