import {Chapter} from './game/chapter'
import {Journal} from './game/journal'
import {grape,lore,story} from './ui/edition'
import {tick} from '../shell/motion'
import {play} from '../shell/chapter'
import {Ambience} from '../src/gameplay/ambience'
import {clamp,smooth} from '../src/math'
import {breath} from './game/breath'
import {nostrils,skull} from './stage/hill'

play(({qa,replay,persist,canvas})=>{
   const game=new Chapter(canvas,persist?Journal.read(replay):new Journal(undefined,replay),qa),{run,g}=game
   // Leaves, water, and somebody very large who breathes.
   const air=new Ambience([{hz:1500,shape:'bandpass',q:.4},{hz:760,shape:'lowpass'},{hz:190,shape:'lowpass',q:1.1}],511)
   return {
      name:'grape',game,edition:grape,lore,story:story as never,song:5,opening:'jungle',band:2,
      score:()=>['jungle',.8],
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>air.update(ctx,run.t,say=>{
         const {x,z}=run.hero.p,day=g.u.day.value as number,side=(ax:number,az:number)=>clamp(((ax-x)*Math.cos(angle)+(az-z)*Math.sin(angle))*.06,-.8,.8)
         say(0,(.010+.008*day)*(.8+.4*Math.sin(run.t*.37)*Math.sin(run.t*.91)),.3*Math.sin(run.t*.21),1200+500*Math.sin(run.t*.33)+900*(1-day))
         const falls=Math.hypot(x+79,z-1);say(1,.11*smooth(46,4,falls),side(-79,1),700+260*smooth(20,3,falls))
         const head=Math.hypot(x-skull.x,z-nostrils[0].z),b=breath(run.t);say(2,(.016+.10*smooth(34,5,head))*b.wind,side(skull.x,nostrils[0].z),150+110*b.wind)
      })},
      warm:idle=>g.warm(idle)
   }
},{tick})
