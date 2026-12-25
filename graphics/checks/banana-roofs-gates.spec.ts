import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {Directory} from '../banana/game/places'
import {Floor} from '../banana/game/floor'
import {Journal} from '../banana/game/journal'
import {Run,tick} from '../banana/game/run'
import {railHigh} from '../banana/stage/plan'
import {balcony,car,dovecote,east,flues,hub,palms,roofY,starDeck,tank,west,whistleDeck} from '../banana/stage/roofs'
import {arm,backAt} from '../banana/stage/emblem'
import {V} from '../src/math'

// By day one flies, by night the baskets run, and nobody gets from the one to
// the other but over the banana. The best flight there is has been flown once,
// with the real rules. Here it starts from everything one can stand on, from
// every railing, and from the top of every column of warm air, and it never
// gets as far as where one should not be yet.
const flags=['parasol','sling','shield','westSwitch','eastSwitch','feed','light1','press','steam','lift','sword','light2','light3','tunnel','liftUp','shaft','clock','spineOn','light4','pendulum','shifted','roof']
function make(more:string[]=[]){const j=new Journal();j.completed=4;j.checkpoint='light4';for(const f of [...flags,...more])j.flags.add(f);const run=new Run(new Floor(new Directory()),j);for(const e of run.enemies)e.hit=9;run.trail.reset();return run}
// How high above where he left he still is, so many metres on.
function best(air:boolean){
   const run=make(),{hero:h}=run,top:number[]=[]
   for(const dash of [false,true])for(const late of [0,1,2,3]){
      run.trail.reset();h.set(new V(1,200,-20),0);h.immune=99
      // High over the hall there is nothing in the way, and no wind to turn him round.
      let two=false
      if(air){h.grounded=false;h.hops=1;h.liftAge=1}
      run.floor.land=()=>-60
      for(let t=0;t<40;t+=tick){
         const o={...neutral(),east:1,dash,hold:true,jump:false}
         if(!air&&t===0)o.jump=true
         else if(!two&&t>late*.12+.13&&h.v.y<.4){o.jump=true;two=true}
         else if(two&&!run.glide.up&&h.v.y<-.3)o.jump=true
         if(t===0){h.grounded=!air}
         run.glide.step(tick,o);h.step(tick,o,true)
         const d=Math.floor((h.p.x-1)/.5);for(let k=d;k>=0&&!(top[k]>=h.p.y-200);k--)top[k]=h.p.y-200
      }
   }
   return (d:number)=>top[Math.max(0,Math.min(top.length-1,Math.floor(d/.5)))]??-99
}
const stand=best(false),aloft=best(true)
interface From{x:number;n:number;y:number;what:string;air?:boolean}
const q={x:0,n:0,y:0}
const baskets=(line:0|1)=>{const l=[west,east][line],all:{x:number;n:number;y:number;r:number;what:string}[]=[];for(let s=0;s<l.long;s+=1){l.at(s,q);all.push({...q,r:car.r,what:'basket '+line+' at '+[q.x,q.n].map(v=>v.toFixed(0)).join()})}return all}
const onTank={x:tank.x,n:tank.n,y:tank.y,r:tank.r,what:'tank'},onGallery={x:whistleDeck.x,n:whistleDeck.n,y:whistleDeck.y,r:whistleDeck.r1,what:'whistle'}
// Everything on the roofs one can stand on, metre by metre.
function ground(run:Run){
   const all:From[]=[]
   for(const c of run.trail.roofs.cable.cars)c.gone=true
   for(let x=-1.5;x<=113.5;x+=1.5)for(let n=-31.5;n<=31.5;n+=1.5){const y=run.floor.land(x,-n);if(y>43&&y<79&&Math.hypot(x-tank.x,n-tank.n)>tank.r+.6&&!run.floor.under(x,-n,y).ring?.slick)all.push({x,n,y,what:'roof'})}
   for(let g=0;g<6.3;g+=.2)all.push({x:balcony.x+Math.sin(g)*balcony.r,n:balcony.n+Math.cos(g)*balcony.r,y:balcony.y+railHigh+.03,what:'parapet'},{x:hub.x+Math.sin(g)*hub.r,n:hub.n+Math.cos(g)*hub.r,y:hub.y,what:'hub'},{x:starDeck.x+Math.sin(g)*starDeck.r1,n:starDeck.n+Math.cos(g)*starDeck.r1,y:starDeck.y+1,what:'star'})
   all.push({x:61,n:-42.5,y:81.1,what:'parapet'})
   return all.filter(o=>o.what!=='parapet'||o.n>-46)
}
const reach=(from:From[],to:{x:number;n:number;y:number;r:number;what:string}[])=>{
   const holes=new Set<string>();let tight=99
   for(const a of from)for(const b of to){
      const d=Math.max(0,Math.hypot(a.x-b.x,a.n-b.n)-b.r-.26),spare=b.y-.27-(a.y+(d>108?-99:(a.air?aloft:stand)(d)))
      if(spare<tight)tight=spare
      if(spare<0)holes.add(`${a.what} ${a.x.toFixed(0)},${a.n.toFixed(0)},${a.y.toFixed(0)} -> ${b.what} by ${(-spare).toFixed(1)}`)
   }
   return {holes:[...holes].sort((a,b)=>Number(b.split(' by ')[1])-Number(a.split(' by ')[1])).slice(0,6),tight}
}
const vents=(ids:string[]):From[]=>flues.filter(o=>ids.includes(o.id)).flatMap(o=>[0,1,2,3,4,5].map(k=>({x:o.x+Math.sin(k*1.05)*o.r,n:o.n+Math.cos(k*1.05)*o.r,y:o.top+.1,what:o.id,air:true})))
const banana=(angle:number):From[]=>Array.from({length:47},(_,i)=>{const u=-arm+i*arm/23;return {x:hub.x+u*Math.cos(angle),n:hub.n+u*Math.sin(angle),y:backAt(u),what:'banana'}})
describe('the gates of the rooftops',()=>{
   it('knows the longest flight there is',()=>{
      expect(stand(0)).toBeGreaterThan(2.2);expect(stand(0)).toBeLessThan(2.7);expect(stand(20)).toBeLessThan(-2);expect(stand(60)).toBeLessThan(stand(20)-9)
   })
   it('has no way into a basket or onto the tank by day: not from the roofs, the balcony, the banana or a flue',()=>{
      const r=reach([...ground(make(['stayA','stayB','stayC'])),...vents(['homeFlue','mastFlue','doveFlue']),...banana(0)],[...baskets(0),...baskets(1),onTank,onGallery])
      expect(r.holes).toEqual([]);expect(r.tight).toBeGreaterThan(.3)
   })
   it('has none by night either, as long as the banana is tied down',()=>{
      const r=reach([...ground(make(['nightShift'])),...banana(0)],[...baskets(0),...baskets(1),onTank,onGallery])
      expect(r.holes).toEqual([])
   })
   it('has one from the tip of the banana, once the wind has turned it',()=>{
      expect(reach(banana(Math.PI/2),baskets(0)).holes.length).toBeGreaterThan(0)
      // But not from there onto the second line, nor all the way to the tank.
      expect(reach(banana(Math.PI/2),[...baskets(1),onTank,onGallery]).holes).toEqual([])
   })
   it('needs the big flues for the whistle, and both of the last two',()=>{
      const run=make(['stayA','stayB','stayC']),all=ground(run),up={x:tank.x,n:tank.n,y:tank.y,what:'tank'}
      expect(reach([...all,up,...baskets(1).map(o=>({...o})),...vents(['homeFlue','mastFlue','doveFlue','draft1','draft2'])],[onGallery]).holes).toEqual([])
      expect(reach(vents(['draft3']),[onGallery]).holes.length).toBeGreaterThan(0)
      // Without the wheel on the tank they are shut, and by night they are cold.
      for(const f of [[],['draft','nightShift']]){const o=make(f).trail.roofs;o.reset();expect([3,4,5].map(i=>o.breath.blows(i))).toEqual([false,false,false])}
   })
   it('lets nobody at a rope of the banana by the wrong shift',()=>{
      // The hole in the floor of the dovecote is too high for two jumps, and so is
      // the last moonflower.
      expect(dovecote.y-roofY(dovecote.n-1.6)).toBeGreaterThan(stand(0)+4);expect(62.3-1.9-palms.y).toBeGreaterThan(stand(0)+1)
   })
})
