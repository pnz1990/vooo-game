import {oven} from '../src/render/bakery'
import {Chapter} from './game/chapter'
import {Ambience} from './game/ambience'
import {Journal} from './game/journal'
import {tick} from './game/run'
import {lore,story,volcano} from './ui/edition'
import {play} from '../shell/chapter'
import {clamp} from '../src/math'

oven('volcano',()=>new Worker(new URL('./render/oven.ts',import.meta.url),{type:'module'}))
play(({qa,replay,persist,canvas})=>{
   const game=new Chapter(canvas,persist?Journal.read(replay):new Journal(undefined,replay),qa),{run,g}=game,air=new Ambience()
   // The ambience listens to the same heat plan the shaders read.
   const plan=g.ash.lavaMap.value as {image:{data:Uint8Array;width:number;height:number}},box=g.ash.lavaSpan.value
   const heat=(x:number,z:number)=>{
      const {data,width,height}=plan.image
      const i=clamp(Math.floor((x-box.x)/box.z*width),0,width-1),j=clamp(Math.floor((z-box.y)/box.w*height),0,height-1)
      return data[(i+j*width)*4]/255
   }
   return {
      name:'volcano',game,edition:volcano,lore,story:story as never,song:2,opening:'ridge',band:2,
      score:()=>[run.jan.battling?run.jan.hp===1?'bossPinch':'boss':run.hero.p.y>28&&run.where==='rim'?'peak':'ridge',.64],
      air:{quiet:()=>air.quiet(),update:(ctx,angle)=>{air.update(ctx,run,angle,heat)}},
      warm:idle=>g.warm(idle)
   }
},{tick},new URL('./light.bin',import.meta.url))
