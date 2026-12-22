import {Floor} from '../cherry/game/floor'
import {Journal} from '../cherry/game/journal'
import {Directory} from '../cherry/game/places'
import {Run} from '../cherry/game/run'
import {firm} from '../cherry/stage/firm'
import {lights} from '../src/render/field'
import type {Solids} from '../src/world/solids'

// The same rock, bark and boards the player collides with.
export const solids=firm(lights())
export const fresh=(checkpoint?:string,completed=0,flags:string[]=[],limit=1,tame=true,veil?:Solids)=>{
   const j=new Journal()
   if(checkpoint)j.checkpoint=checkpoint
   j.completed=completed;flags.forEach(f=>j.flags.add(f))
   const run=new Run(new Floor(new Directory(),solids,veil),j,limit)
   if(tame)run.enemies.length=0
   return run
}
