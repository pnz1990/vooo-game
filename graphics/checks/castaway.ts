import {vi} from 'vitest'
import {Journal} from '../grape/game/journal'
import {Run} from '../grape/game/run'
import {island} from '../grape/stage/island'
import {lights} from '../src/render/field'
import {Bot} from './bot'

// The Grape Jungle without a screen: the same trees, stones and houses as in
// the game, and somebody in it who can be told where to go.
vi.stubGlobal('matchMedia',()=>({matches:false}))
export function maroon(flags:readonly string[]=[],checkpoint='home',more:object={}){
   const isle=island(lights()),run=new Run(isle.floor,new Journal({version:1,flags:['awake',...flags],inventory:[],completed:0,clock:9,checkpoint,hearts:3,...more}))
   for(const o of isle.site.book.places)if(o.kind==='chest')isle.floor.chest(o,()=>run.trail.unlocked(o))
   return {isle,run,bot:new Bot(run)}
}
