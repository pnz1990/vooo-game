import type {Run} from '../berry/game/run'
import {follow,type Bot} from './bot'
import {canopy,falls,fields,guardian,highland,hill,meadow,terraces,Villager} from './villager'

// Berry Village from Grandmother's door to the last word with Jan, for tools/play.mjs.
export function play({run,bot,said}:{run:Run;bot:Bot<never>;said(s:string):void}){
   follow(run,bot)
   const v=new Villager(run.floor,undefined,run)
   for(const [name,part] of Object.entries({meadow,hill,fields,canopy,falls,highland,terraces,guardian})){part(v);said(`${name}, ${(bot.seconds/60).toFixed(1)} min`)}
}
