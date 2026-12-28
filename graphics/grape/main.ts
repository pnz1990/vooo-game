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
   const air=new Ambience([{hz:1500,shape:'bandpass',q:.4},{hz:760,shape:'lowpass'},{hz:190,shape:'lowpass',q:1.1}],{seed:511})
   return {
      name:'grape',game,edition:grape,lore,story:story as never,song:5,opening:'jungle',band:2,
      // Under the hill there is nothing but her heart, until he knows whose it is. While she walks she has
      // a march of her own, and once she is awake the jungle gets its song back.
      score:()=>{
         const {jan,hollow,colossus,journal:{flags},trail:{scene},hero:{p}}=run,id=scene?.id,age=scene?.age??0
         const back=id==='wake'?age>2.2:flags.has('mama')&&Math.hypot(p.x-skull.x,p.z+skull.n)<34
         const quiet=id==='drum'||id==='stir'||id==='rise'&&age<8.6||id==='wake'||hollow.below&&!flags.has('zilly')
         const track=back?'restored':quiet?null:colossus.up&&!flags.has('mama')?jan.hp===1?'bossPinch':'boss':'jungle'
         return [track,track===null?1.1:track==='boss'||track==='bossPinch'?.16:.8]
      },
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>air.breathe(ctx,run.t,say=>{
         const {x,z}=run.hero.p,day=g.u.day.value as number,side=(ax:number,az:number)=>clamp(((ax-x)*Math.cos(angle)+(az-z)*Math.sin(angle))*.06,-.8,.8)
         say(0,(.010+.008*day)*(.8+.4*Math.sin(run.t*.37)*Math.sin(run.t*.91)),.3*Math.sin(run.t*.21),1200+500*Math.sin(run.t*.33)+900*(1-day))
         const up=run.colossus.up,under=run.hollow.below
         // Up on her back the falls are far below, and there is a wind; under the hill one hears neither.
         const falls=Math.hypot(x+79,z-1),gust=.6+.4*Math.sin(run.t*.53)*Math.sin(run.t*.29);if(up)say(1,.052*gust,.25*Math.sin(run.t*.4),380+240*gust);else say(1,under?0:.11*smooth(46,4,falls),side(-79,1),700+260*smooth(20,3,falls))
         const head=Math.hypot(x-skull.x,z-nostrils[0].z),b=breath(run.t);say(2,(up?.07:under?.05:.016+.10*smooth(34,5,head))*b.wind,up||under?0:side(skull.x,nostrils[0].z),(up||under?110:150)+110*b.wind)
      })},
      warm:idle=>g.warm(idle)
   }
},{tick},new URL('./light.bin',import.meta.url))
