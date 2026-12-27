import {vi} from 'vitest'
import {Journal} from '../cotton/game/journal'
import {Run} from '../cotton/game/run'
import {canes} from '../cotton/parts/roll'
import {middle,phrases} from '../cotton/parts/steps'
import {comb,offTop,onTop,roll} from '../cotton/stage/land'
import {island} from '../cotton/stage/island'
import {lights} from '../src/render/field'
import {V} from '../src/math'
import {Bot} from './bot'
import {onFoot,type Ways} from './reach'

// The cave without a screen, and somebody in it who can be told where to go.
vi.stubGlobal?.('matchMedia',()=>({matches:false}))
export function lower(flags:readonly string[]=[],checkpoint='home',more:object={}){
   const isle=island(lights()),run=new Run(isle,new Journal({version:1,flags:['awake',...flags],inventory:['boots'],completed:0,clock:9,checkpoint,hearts:3,...more}))
   for(const o of isle.site.book.places)if(o.kind==='chest')isle.floor.chest(o,()=>run.trail.unlocked(o))
   return {isle,run,bot:new Bot(run)}
}
export interface Goer{run:Run;bot:Bot<Run>;ways:Ways}
/** Everywhere he can walk to from the way in. */
export const ways=()=>{const {run}=lower();run.enemies.length=0;return onFoot(run,[run.hero.p.clone()])}
const at=(x:number,n:number,run:Run)=>new V(x,run.floor.surface(x,-n,40),-n)
/** Knocks the three canes out from under the hill. */
export function wedges({run,bot,ways}:Goer){
   canes.forEach((c,i)=>{
      const x=c.x-c.way*1.35
      bot.walk(ways,at(x-c.way*.5,c.n,run),{near:.9})
      bot.until(()=>run.journal.flags.has('cane'+i),12,()=>bot.flat(c.x,c.n)>1.45?bot.towards(c.x,c.n):{look:Math.atan2(c.x-bot.p.x,-(c.n+bot.p.z)),bonk:run.t%1<.02})
   })
   bot.until(()=>!run.trail.scene,20)
}
/** Over the hill from south to north while it turns. */
export function across({run,bot,ways}:Goer){
   bot.walk(ways,at(onTop.x,onTop.n,run),{near:.9})
   for(let n=onTop.n+3;n<=offTop.n;n+=2)bot.go(roll.x-.6,n,{near:.8,patience:6,dash:true})
   bot.go(offTop.x,offTop.n,{near:1.5}).until(()=>run.journal.flags.has('works:hill'),4).until(()=>!run.trail.scene,20)
}
/** Jumps on the eight steps what they have shown him. */
export function keys({run,bot,ways}:Goer){
   bot.walk(ways,at(comb.x-1.4,comb.n+1,run),{near:1.4}).wait(.4)
   const s=run.steps,onto=(i:number)=>{const m=middle(i);bot.go(m.x,-m.z,{near:.5});bot.step({jump:true,hold:true}).until(()=>run.hero.grounded,3).wait(.1)}
   onto(0)
   for(let k=0;k<phrases.length;k++){bot.until(()=>s.listening,20);while(s.stage===k&&!s.done)onto(s.next)}
   bot.until(()=>run.journal.flags.has('works:steps'),4).until(()=>!run.trail.scene,20)
}
