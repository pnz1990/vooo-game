import {PerspectiveCamera} from 'three'
import {beforeAll,expect,it,vi} from 'vitest'
import {Chase} from '../grape/actors/chase'
import {crest} from '../grape/stage/hill'
import {V} from '../src/math'
import {maroon} from './castaway'

// The jungle through its own lens, with a thumb on the stick that knows only what is up and down in the picture.
beforeAll(()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))})
const aloft=()=>{
   const m=maroon(['flameWater','flameBreath','flameStone','flameLeaves','shrineOpen','bootsChest','bellWest','bellEast','bellHigh','hallOpen','seen:shadow','zilly','tablet','vines','songGate','seen:rise']),{run,bot}=m
   run.enemies.length=0;run.colossus.boughs.forEach(b=>{b.x=1e4})
   const camera=new PerspectiveCamera(49,16/9,.045,1850),lens=new Chase(camera,run);lens.reset()
   const push=(forward:number,side=0,jump=false)=>{const a=lens.frame;bot.step({east:Math.sin(a)*forward+Math.cos(a)*side,north:Math.cos(a)*forward-Math.sin(a)*side,jump,hold:jump});bot.step({east:Math.sin(a)*forward+Math.cos(a)*side,north:Math.cos(a)*forward-Math.sin(a)*side});lens.steer(1/60,forward,side);lens.render(1/60)}
   return {...m,camera,lens,push}
}
it.each([[1,'east about'],[-1,'west about']])('goes round the temple with the stick held forward, and never loses him behind a corner (%i, %s)',way=>{
   const {run,bot,camera,lens,push}=aloft(),h=run.hero,chest=new V(),line=new V(),about=()=>Math.atan2(h.p.x,-h.p.z-.5);h.set(new V(7.4,crest.y+.05,0),way>0?Math.PI:0);bot.wait(.3);lens.recover();lens.heading=way>0?0:Math.PI
   let round=0,last=about(),hidden=0,close=0,t=0,off=0
   for(;Math.abs(round)<2*Math.PI&&t<40;t+=1/60){
      // Where something stands in his way he hops over it or steers past it on the outside, as anybody would.
      off=h.pace<1.6&&t>.5?.7:Math.max(0,off-1/60)
      push(1,off>0?way:0,off>.6&&h.grounded);const a=about();round+=Math.atan2(Math.sin(a-last),Math.cos(a-last));last=a
      chest.copy(h.p).y+=.9;const far=line.subVectors(chest,camera.position).length()
      if(run.floor.matter.arm(camera.position,line.normalize(),far-.3)<far-.45)hidden+=1/60
      if(far<2)close+=1/60
   }
   if(process.env.LOG)console.log(way,(round/Math.PI*180).toFixed(0),t.toFixed(1),'hidden',hidden.toFixed(2),'close',close.toFixed(2),'falls',run.falls,h.p.toArray().map(v=>v.toFixed(1)).join(' '))
   expect(run.falls).toBe(0);expect(Math.abs(round)).toBeGreaterThan(6.28);expect(hidden).toBeLessThan(.2);expect(close).toBeLessThan(.5)
},20000)
