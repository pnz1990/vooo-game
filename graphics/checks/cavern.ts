import {vi} from 'vitest'
import {Journal} from '../cotton/game/journal'
import {Run} from '../cotton/game/run'
import {canes} from '../cotton/parts/roll'
import {middle,phrases} from '../cotton/parts/steps'
import {clouds} from '../cotton/parts/climb'
import {liquorice} from '../cotton/parts/flock'
import {leaves,mouth} from '../cotton/parts/frogs'
import {stars} from '../cotton/parts/mobile'
import {showers} from '../cotton/parts/needles'
import {steps} from '../cotton/parts/stage'
import {bale,coil,comb,corner,meadow,offTop,onTop,pond,roll,shelf,stage} from '../cotton/stage/land'
import {gate} from '../cotton/stage/village'
import {hold} from '../src/gameplay/hands'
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

export function lift({run,bot,ways}:Goer){
   bot.walk(ways,new V(pond.x-1.6,run.floor.surface(pond.x-1.6,-(pond.n-6),40),-(pond.n-6)),{near:.9})
   // The bubble may take him along while he is still in the air. That is just as well.
   for(const l of leaves)try{if(!run.frogs.riding)bot.leap(l.x,l.n,{two:false,dash:false,near:.3,wide:1.1})}catch(e){if(!run.frogs.riding&&run.hero.p.y<9)throw e}
   if(run.hero.p.y<9)bot.until(()=>!!run.frogs.riding,14,()=>bot.towards(mouth.x,-mouth.z))
   bot.until(()=>!run.frogs.riding,16).until(()=>run.hero.grounded,3)
}
const along=(m:Goer,to:number)=>{const {bot,run}=m;for(let x=run.hero.p.x-2;x>to;x-=2)bot.go(x,shelf.edge+2.4,{near:.9,patience:5})}
/** Up in the gum, the spell, through the needles, once round with the key, and down the slide. How long the winding took. */
export function spring(m:Goer){
   const {run,bot}=m;lift(m)
   const g=run.book.get('bubble').at;bot.go(g.x+1.2,-g.z,{near:.7}).act('bubble');
   bot.go(showers[0][0]+1.2,shelf.edge+2.4,{near:.6});run.bubble.cast();along(m,shelf.west+2)
   bot.go(coil.x+4.9,coil.n+2.8,{near:.6}).go(coil.x+3,coil.n+1.6,{near:.5});
   let t=0;bot.until(()=>run.great.has('coil'),60,()=>{t++;const a=Math.atan2(run.hero.p.x-coil.x,run.hero.p.z+coil.n)+.42;return bot.towards(coil.x+Math.sin(a)*2.9,coil.n-Math.cos(a)*2.9)})
   bot.until(()=>!run.trail.scene,20)
   const q=run.coil;bot.go(coil.x+Math.sin(-.30)*4.6,coil.n-Math.cos(-.30)*4.6,{near:.5,patience:30}).until(()=>q.sliding>=0,6,()=>bot.towards(coil.x+Math.sin(-.34)*coil.slide,coil.n-Math.cos(-.34)*coil.slide))
   bot.until(()=>q.sliding<0,30).until(()=>run.hero.grounded,4);
   return t/120
}
/** Stands still beside the little cloud until it comes, and learns its song. */
export function cry({run,bot}:Goer){
   bot.go(corner.x+.4,corner.n-7,{near:.8,patience:12}).until(()=>run.near?.id==='drizzle',40).act('drizzle')
   run.teaching=false;run.sing()
}
/** Rains on the bale and takes what lay in it into his hand. */
export function melt({run,bot,ways}:Goer){
   bot.walk(ways,at(bale.x-4.2,bale.n+3,run),{near:1.4});run.sing()
   bot.until(()=>run.journal.flags.has('bale'),6).until(()=>!run.trail.scene,14).go(bale.x,bale.n,{near:1.1}).act('moon');hold(run.journal,'boomerang')
}
/** Brings all seven through the gate. */
export function herd({run,bot,ways}:Goer){
   const f=run.flock;bot.walk(ways,at(meadow.x-4,meadow.n,run),{near:1})
   bot.until(()=>f.done,240,()=>{
      const s=f.sheep.filter(s=>s.state==='free').sort((a,b)=>Math.hypot(a.p.x-gate.x,a.p.z+gate.n)-Math.hypot(b.p.x-gate.x,b.p.z+gate.n)).find(s=>s.i!==liquorice)??f.sheep[liquorice]
      if(s.state!=='free')return {}
      if(s.i===liquorice)return bot.flat(gate.x-.8,gate.n-.8)>.6?bot.towards(gate.x-.8,gate.n-.8):{}
      // Round the sheep in a wide bow until it stands between him and the gate, and then straight at it.
      const now=Math.atan2(bot.p.x-s.p.x,-bot.p.z+s.p.z),want=Math.atan2(s.p.x-gate.x,-s.p.z-gate.n),off=Math.atan2(Math.sin(want-now),Math.cos(want-now))
      if(Math.abs(off)<.35)return bot.towards(s.p.x,-s.p.z)
      const a=now+Math.sign(off)*Math.min(.5,Math.abs(off));return {...bot.towards(s.p.x+Math.sin(a)*4.4,-s.p.z+Math.cos(a)*4.4),dash:true}
   }).until(()=>!run.trail.scene,20)
}
const spots:readonly (readonly [i:number,x:number,n:number])[]=[[5,-4.6,15.6],[6,-4.6,17],[4,-6.6,15.6],[3,-9,15.4],[2,-13,17],[1,-16.6,17.6],[0,-19,15]]
/** Along the north shore, with the moon at one star after the other. */
export function wake({run,bot,ways}:Goer){
   bot.walk(ways,at(-12,21,run),{near:1});const from=bot.seconds
   for(const [i,x,n] of spots){
      bot.go(x,n,{near:.8,dash:true,patience:8});const q=stars[i]
      bot.until(()=>run.mobile.left[i]>8,12,()=>({look:Math.atan2(q.x-bot.p.x,-(q.z-bot.p.z)),shoot:!!run.trail.aim&&!run.sling.disc.out&&run.t%.3<.02}))
   }
   bot.until(()=>!run.trail.scene,20);return bot.seconds-from
}
/** From the rock in the west up from cloud to cloud. */
export function clouds_({run,bot}:Goer){
   for(const c of clouds)bot.leap(c.x,c.n,{near:.5,wide:c.r+.3}).wait(.08);void run
}
export function seed({run,bot}:Goer,id:string){const o=run.book.items.find(o=>o.id===id)!;bot.go(o.at.x,-o.at.z,{near:.5,patience:12}).until(()=>run.journal.inventory.has(id),4)}
/** Over the three stones to the round thing in the lake. */
export function out({run,bot}:Goer){
   bot.go(steps[0].x,-19.6,{near:.5}).wait(.3)
   for(const s of steps)bot.leap(s.x,s.n,{two:false,dash:false,near:.4,wide:1})
   bot.leap(stage.x,stage.n-stage.r+1.6,{two:false,dash:false,near:.6,wide:2});void run
}
/** Fights as one would: steps aside from the lance, jumps over it, and jumps on him when he is stuck. */
export function fight({run,bot}:Goer,limit=240){
   const k=run.jan,h=run.hero
   bot.until(()=>!!k.story,8,()=>bot.towards(stage.x,stage.n-3));k.proceed()
   bot.until(()=>k.awake,limit,()=>{
      const dx=h.p.x-k.p.x,dz=h.p.z-k.p.z,d=Math.hypot(dx,dz)||1
      if(k.phase==='stuck')return d>1.9||!h.grounded?bot.towards(k.p.x,-k.p.z):{...bot.towards(k.p.x,-k.p.z),jump:true,hold:true}
      if(k.phase==='dance'){
         const x=h.p.x-stage.x,z=h.p.z+stage.n,near=d<4,q=((Math.atan2(dx,dz)-k.yaw)%6.283+6.283)%6.283
         return {...(near&&Math.hypot(x,z)<stage.r-1.6?{east:dx/d,north:-dz/d}:{east:-x*.1,north:z*.1}),jump:near&&h.grounded&&q<1.5&&q>.3,hold:true}
      }
      if(k.phase==='charge'||k.phase==='aim'&&k.f>.66){
         // To the side, but never into the lake.
         const ax=k.goal.x-k.from.x,az=k.goal.z-k.from.z,l=Math.hypot(ax,az)||1,s=(dx*az-dz*ax)>0?1:-1
         return Math.hypot(h.p.x+az/l*s-stage.x,h.p.z-ax/l*s+stage.n)<stage.r-1?{east:az/l*s,north:ax/l*s,dash:true}:{}
      }
      return bot.flat(stage.x,stage.n)>2?bot.towards(stage.x,stage.n):{}
   }).until(()=>k.phase==='friend',8).until(()=>k.story==='after',12,()=>bot.towards(stage.x,stage.n));k.proceed()
   bot.until(()=>run.journal.flags.has('container'),14,()=>bot.towards(k.gift.x,-k.gift.z)).until(()=>run.trail.scene?.id==='finale',8).until(()=>run.showEnd,40)
}
/** What the tablet teaches, played once. */
export function lullaby({run}:Goer){run.journal.flags.add('tablet');run.teaching=false;run.remember();if(!run.journal.flags.has('lullaby'))throw Error('nobody has learned the Lullaby')}
