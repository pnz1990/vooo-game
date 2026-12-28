import {tick} from '../shell/motion'
import {play} from '../shell/chapter'
import {Ambience} from '../src/gameplay/ambience'
import {Chapter} from './game/chapter'
import {Journal} from './game/journal'
import {lore,mallow,story} from './ui/edition'

play(({qa,replay,persist,canvas})=>{
   const game=new Chapter(canvas,persist?Journal.read(replay):new Journal(undefined,replay),qa),{run,g}=game
   const air=new Ambience([{hz:900,shape:'bandpass',q:.5}],{seed:717})
   return {
      name:'mallow',game,edition:mallow,lore,story:story as never,song:7,opening:'marshmallow',band:2,
      score:()=>[run.jan.battling?'boss':'marshmallow',.9],
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>air.breathe(ctx,run.t,say=>say(0,.02,.3*Math.sin(run.t*.17+angle),900))},
      warm:idle=>g.warm(idle)
   }
},{tick})
