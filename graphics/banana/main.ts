import {Chapter} from './game/chapter'
import {Ambience} from './game/ambience'
import {Journal} from './game/journal'
import {tick} from './game/run'
import {banana,lore,story} from './ui/edition'
import {play} from '../shell/chapter'
play(({qa,replay,persist,canvas})=>{
   const log=persist?Journal.read(replay):new Journal(undefined,replay),game=new Chapter(canvas,log,qa),{run,g}=game,air=new Ambience()
   // The sea computes its waves beside the main thread, as on the first island.
   if(!qa||new URLSearchParams(location.search).has('waves'))g.water.bands.start()
   const loud=new Set(['gate','ignite','pebbleHit'])
   return {
      name:'banana',game,edition:banana,lore,story:story as never,song:4,opening:'factory',band:2,
      score:()=>['factory',.64],
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>{air.update(ctx,run,angle)}},
      warm:idle=>g.warm(idle),
      each:cue=>{if(cue.kind==='splash'&&cue.at.y<1&&cue.at.z<-31)g.water.impulse(cue.at.x,cue.at.z,game.clock,.446);if(cue.kind!=='itemGet'||!run.trail.prize)game.garden.sparks.emit(cue as never,game.clock)},
      loudness:({kind},far)=>loud.has(kind)?Math.max(.55,far):far,
      watching:()=>!!run.trail.scene||run.showEnd,
      encore:()=>{}
   }
},{tick})
