import {Chapter} from './game/chapter'
import {Journal} from './game/journal'
import {cotton,lore,story} from './ui/edition'
import {tick} from '../shell/motion'
import {play} from '../shell/chapter'
import {Ambience} from '../src/gameplay/ambience'
import {clamp,smooth} from '../src/math'

play(({qa,replay,persist,canvas})=>{
   const game=new Chapter(canvas,persist?Journal.read(replay):new Journal(undefined,replay),qa),{run,g}=game
   // The great fall, the air in a big room, and the hill, if it rolls.
   const air=new Ambience([{hz:620,shape:'lowpass'},{hz:1700,shape:'bandpass',q:.5},{hz:120,shape:'lowpass',q:.9}],{seed:616})
   return {
      name:'cotton',game,edition:cotton,lore,story:story as never,song:6,opening:'caverns',band:2,
      sung:({kind,tone})=>kind==='silverNote'&&tone!==undefined,
      score:()=>{const {jan,trail,journal}=run;return [trail.scene?.id==='finale'||journal.flags.has('home')&&Math.hypot(run.hero.p.x-2,run.hero.p.z)<26?'restored':jan.battling?jan.hp===1?'bossPinch':'boss':'caverns',jan.battling?.16:.9]},
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>air.breathe(ctx,run.t,say=>{
         const {x,z}=run.hero.p,side=(ax:number,az:number)=>clamp(((ax-x)*Math.cos(angle)+(az-z)*Math.sin(angle))*.06,-.8,.8)
         say(0,.12*smooth(52,5,Math.hypot(x-4,z+38)),side(4,-38),560+240*smooth(20,3,Math.hypot(x-4,z+38)))
         say(1,.006+.004*Math.sin(run.t*.31),.3*Math.sin(run.t*.17),1500+400*Math.sin(run.t*.23))
         say(2,.13*smooth(30,6,Math.abs(x+54)+Math.max(0,Math.abs(z)-20))*clamp(run.roll.speed*5),side(-54,z),110)
      })},
      warm:idle=>g.warm(idle)
   }
},{tick})
