import {Island} from './game/island'
import {islandLook} from './game/day'
import {Journal} from './game/journal'
import {Ambience} from './game/ambience'
import {tick} from './game/run'
import {berryEdition} from './ui/screen'
import {STORY} from '../../src/game/story'
import {play} from '../shell/chapter'
import {ready} from '../shell/ready'

play(({qa,replay,persist,canvas})=>{
   const game=new Island(canvas,persist?Journal.read(replay):new Journal(undefined,'berry',replay),qa),{run,g}=game,air=new Ambience()
   // Locked-clock captures use the exact requested sample on the same thread.
   if(!qa||new URLSearchParams(location.search).has('waves'))g.lake.bands.start()
   return {
      name:'berry',game,edition:berryEdition,story:STORY[1] as never,song:1,opening:'meadow',band:1,
      score:()=>[run.jan.battling?run.jan.hp===1?'bossPinch':'boss':'meadow',.64],
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>{air.update(ctx,run,angle)}},
      warm:idle=>ready(g.renderer,g.scene,g.camera,idle),
      settled:quality=>{
         g.state.reflection=quality>=3?0:1
         if(g.state.reflection)g.lake.last=-100
      },
      framed:()=>{if(!game.playing){g.open('lake');Object.assign(g.state,islandLook)}},
      each:({kind,at})=>{if(kind==='splash'&&at.y<1)g.lake.impulse(at.x,at.z,game.clock,.446)},
      loudness:({kind},far)=>kind==='splash'?1.56:far
   }
},{tick})
