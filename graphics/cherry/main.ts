import {oven} from '../src/render/bakery'
import {Chapter} from './game/chapter'
import {Ambience} from './game/ambience'
import {Journal} from './game/journal'
import {tick} from './game/run'
import {cherry,lore,story} from './ui/edition'
import {musicMeter} from '../shell/sound/player'
import {play} from '../shell/chapter'

oven('cherry',()=>new Worker(new URL('./render/oven.ts',import.meta.url),{type:'module'}))
play(({qa,replay,persist,audio,muted,canvas})=>{
   const log=persist?Journal.read(replay):new Journal(undefined,replay),game=new Chapter(canvas,log,qa),{run,g}=game,air=new Ambience()
   const loud=new Set(['bellRing','gate','silverNote'])
   return {
      name:'cherry',game,edition:cherry,lore,story:story as never,song:3,opening:'grove',band:2,
      // When the paper opens the island holds its breath. Then the king's own
      // waltz, twice as fast as he remembers it, and after that nothing but the
      // notes that somebody dances. The rest of the tune comes back with the last.
      score:()=>{
         const {jan,trail:{court}}=run,{scene}=court
         const quiet=scene?.id==='arrive'||jan.phase==='settle'||jan.phase==='after'||jan.phase==='arrive'||jan.phase==='before'||court.king.awake&&!log.flags.has('danced')&&court.here
         const track=jan.battling?(jan.hp===1?'bossPinch':'boss'):scene?.id==='finale'||log.flags.has('home')&&court.here?'restored':quiet?null:'grove'
         return [track,track==='boss'||track==='bossPinch'?.12:track===null?.9:.64]
      },
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>{
         // Now and then the wind finds a bell that has not been rung yet.
         const touched=air.update(ctx,run,angle)
         return touched?{tone:[86,83,79][touched.bell.phrase??0],volume:touched.volume}:undefined
      }},
      warm:idle=>{const {open,hall,trunk}=game.realm;return new Promise<void>(here=>{void g.warmAll(idle,{open,hall,trunk},log.completed===2?'trunk':log.completed===1?'hall':'open',here)})},
      begun:()=>{if(run.gifts.late())run.speak('The chests we opened had false bottoms! Everything we found is in our bag now.',8)},
      // He dances to what one really hears, so the rules follow the band.
      before:()=>{
         const {jan,trail:{court}}=run,ctx=audio.context
         if(!jan.battling&&court.scene?.id!=='finale'||!ctx||ctx.state!=='running'||muted())return
         if(musicMeter.tune!==(jan.battling?jan.hp===1?'bossPinch':'boss':'restored'))return
         const late=ctx.currentTime-musicMeter.origin-(ctx.outputLatency||ctx.baseLatency||0)
         if(late>=0)court.hear(late/(jan.battling?jan.bar:180/122))
      },
      each:cue=>{if(cue.kind!=='itemGet'||!run.trail.prize)game.garden.sparks.emit(cue as never,game.clock)},
      loudness:({kind},far)=>loud.has(kind)?Math.max(.55,far):far,
      // A silver note is a bell of its own. It takes its pitch from the tune.
      sung:({kind,tone})=>kind==='silverNote'&&tone!==undefined,
      // The gate has heard all it wants to hear. Nobody should miss the answer.
      answered:()=>run.trail.scene?.id==='unroll',
      watching:()=>!!run.trail.scene||run.showEnd,
      // Behind the last page the king goes on dancing.
      encore:()=>{}
   }
},{tick},new URL('./light.bin',import.meta.url))
