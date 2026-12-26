import type {Run} from '../cherry/game/run'
import {follow,type Bot} from './bot'
import {duel,lastDance,openGate,walkUp} from './dancer'
import {blossomIsles,Drifter,rootHollows} from './drifter'
import {crownUp,hollowTrunk} from './petals'
import {terraces} from './waltz'
import {canopy} from './wings'

// Cherry Sky from the first breeze to the last dance, for tools/play.mjs.
export function play({run,bot,said}:{run:Run;bot:Bot<never>;said(s:string):void}){
   run.enemies.length=0;run.enemies.push(...run.beetles);follow(run,bot)
   const c=new Drifter(run),fight=(c:Drifter)=>duel(c,{slow:.25})
   for(const [name,part] of Object.entries({blossomIsles,rootHollows,hollowTrunk,crownUp,canopy,terraces,openGate,walkUp,fight,lastDance})){part(c);said(`${name}, ${(bot.seconds/60).toFixed(1)} min`)}
}
