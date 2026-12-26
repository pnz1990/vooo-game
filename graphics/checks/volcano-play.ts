import type {Run} from '../volcano/game/run'
import {follow,type Bot} from './bot'
import {Climber,crater,finale,halls,mine,shoulder,slopes} from './climber'

// Strawblaze Volcano from the first step to Strawfuzz asleep, for tools/play.mjs.
export function play({run,bot,said}:{run:Run;bot:Bot<never>;said(s:string):void}){
   run.enemies.length=0;follow(run,bot)
   const c=new Climber(run)
   for(const [name,part] of Object.entries({slopes,halls,shoulder,mine,crater,finale})){part(c);said(`${name}, ${(bot.seconds/60).toFixed(1)} min`)}
}
