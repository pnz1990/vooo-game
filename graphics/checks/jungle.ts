import {expect} from 'vitest'
import {breath} from '../grape/game/breath'
import type {Run} from '../grape/game/run'
import {bells,hallFire} from '../grape/parts/hollow'
import {painted,slabs} from '../grape/stage/crossing'
import {balcony,decks,fromC,halt,leafA,leafB,niche,onDeck,rest,shelf,shelfA,source,spark,toA,toB,toC} from '../grape/stage/hearths'
import {cella,climb,crest,stones} from '../grape/stage/hill'
import {den,down,drum,shelf as ledges,steps} from '../grape/stage/hollow'
import {falls} from '../grape/stage/land'
import type {DialPlan} from '../src/gameplay/dials'
import type {Orders} from '../src/gameplay/player'
import {V} from '../src/math'
import type {Bot} from './bot'
import type {Ways} from './reach'

// How one gets through the Grape Jungle: every flame, every errand, the temple
// and the walk on her back, each from wherever he happens to be. Played one
// after the other by grape-journey.spec.ts.
export interface Goer{run:Run;bot:Bot<Run>;ways:Ways}
const has=({run}:Goer,id:string)=>run.journal.flags.has(id)
export const line=(from:number,to:number,side=0)=>{const out:[number,number][]=[];for(let s=from;s<=to;s+=1.1){const p=falls.at(s,side);out.push([p.x,-p.z])}return out}
export const phase=(run:Run,from:number,to:number)=>()=>{const f=breath(run.t).phase;return from<to?f>from&&f<to:f>from||f<to}
const quiet=(m:Goer,limit=16)=>m.bot.until(()=>!m.run.trail.scene&&!m.run.chat,limit)
const to=(m:Goer,at:V,near=1.1)=>m.bot.walk(m.ways,at,{near})

export function water(m:Goer){
   const {run,bot}=m,[one,two]=run.trail.parts.filter(p=>'phase' in p) as unknown as {phase:number}[]
   to(m,falls.at(2.5).setY(1.7));bot.go(source.x,-source.z,{near:1.25}).along(line(5.5,6.6))
   bot.until(()=>one.phase>.92||one.phase<.2,6).along(line(6.6,10.8)).until(()=>two.phase>.92||two.phase<.2,6).along(line(10.8,15.4)).go(rest.x,-rest.z,{near:1.25})
   bot.along(line(16.5,24.6),{each:():Partial<Orders>=>({guard:true})})
   bot.shoot('gutter',run.trail.parts.find(p=>'paddle' in p)!['paddle' as never]).wait(.9)
   bot.along(line(25.2,28.4)).go(-83,3.4).go(shelf.x,1.0,{near:.5}).go(shelf.x,-shelf.z,{near:1.8})
   expect(has(m,'flameWater')).toBe(true);quiet(m)
   // Out again the way he came, through the water.
   bot.go(shelf.x,1.0,{near:.5}).go(-83,3.4,{near:.6}).along(line(24.4,28.4).reverse())
}
export function wind(m:Goer){
   const {run,bot}=m
   to(m,new V(19.4,1.7,-57.6));bot.until(phase(run,3.6,4.2),12).go(spark.x,-spark.z,{near:1.25}).go(10,58.6).go(halt.x,-halt.z,{near:1.25})
   bot.until(phase(run,8.75,9.3),12).leap(leafA.x,-leafA.z,{two:false,dash:false,high:1.4})
   bot.until(phase(run,3.3,3.9),6,()=>({guard:breath(run.t).phase<3.6||breath(run.t).phase>9.2}))
   bot.leap(leafB.x,-leafB.z,{two:false,dash:false,wide:1.6}).go(leafB.x,-leafB.z).until(phase(run,8.7,9.2),6)
   bot.leap(7.6,67.4,{dash:true}).go(niche.x-1,-niche.z+1.2,{near:1.4}).go(niche.x,-niche.z,{near:1.7})
   expect(has(m,'flameBreath')).toBe(true);quiet(m)
   // Down over the edge, on both feet.
   bot.go(8,66.6,{near:.5});drop(m,8,59.5)
}
/** Over an edge and down, with the second leap just above the ground. */
export function drop(m:Goer,x:number,n:number){
   const {run,bot}=m,h=run.hero,hearts=run.journal.hearts
   bot.until(()=>!h.grounded,4,()=>bot.towards(x,n))
   bot.until(()=>h.grounded||h.p.y-run.floor.surface(h.p.x,h.p.z,h.p.y)<1.5&&h.v.y<0,6,()=>bot.flat(x,n)>.4?bot.towards(x,n):{})
   if(!h.grounded)bot.step({jump:true,hold:true}).until(()=>h.grounded,4,()=>({}))
   bot.wait(.3);expect(run.journal.hearts,'down without a scratch').toBe(hearts)
}
// Rings that turn two at a time keep something: half of all positions can
// never be reached from the other half. Nobody shifts a stone uncounted.
export const turns=({rings,steps,turns}:DialPlan)=>{
   const m=(x:number)=>(x%steps+steps)%steps,done=(t:readonly number[])=>{let want=0;for(const [i,q] of rings.entries()){if(m(q.in+t[i])!==m(want))return false;want=q.out+t[i]}return m(want)===0}
   const seen=new Set<string>(),queue:{t:number[];by:[string,number][]}[]=[{t:rings.map(q=>m(q.start)),by:[]}]
   for(const {t,by} of queue){
      if(done(t))return by
      for(const [id,which] of Object.entries(turns))for(const d of [1,-1]){const n=t.map((x,i)=>which.includes(i)?m(x+d):x);if(!seen.has(n.join())){seen.add(n.join());queue.push({t:n,by:[...by,[id,d]]})}}
   }
}
export function floor(m:Goer){
   const {run,bot}=m
   to(m,new V(balcony.x-balcony.wide-7,2,-balcony.n));bot.go(balcony.x-balcony.wide+1,balcony.n-.4)
   for(const [id,d] of turns(run.dials.o)!){const {at}=run.book.get(id);bot.go(at.x+d*.42,-at.z-1.5,{near:.18}).go(at.x+d*.42,-at.z-.98,{near:.14}).act(id).wait(1.3)}
   bot.until(()=>has(m,'flameStone'),8);quiet(m)
}
/** Up to the first deck, by two mushrooms, with a flame in his hand. */
export function upTheTree(m:Goer){
   const {run,bot}=m,h=run.hero,cap=run.book.get('groveCap').at,shelf=run.book.get('shelfCap').at,a=decks.a
   bot.go(61.2,33.2,{near:.4}).go(cap.x+1.3,-cap.z-1.6).go(cap.x,-cap.z,{near:.5}).until(()=>h.p.y>4,3,()=>bot.towards(shelf.x,-shelf.z))
   bot.until(()=>h.p.y>8,5,()=>bot.towards(shelf.x,-shelf.z))
   const e=onDeck(a,shelfA.a+.95,2.7);bot.until(()=>h.grounded&&h.p.y>a.y-.2,4,()=>bot.towards(e.x,-e.z))
}
export function overTheTrees(m:Goer){
   const {run,bot}=m,{trail,hero:h}=run,[leafA,leafB,heart]=['leafA','leafB','flameLeaves'].map(id=>run.fires.bowls.find(o=>o.id===id)!)
   bot.go(leafA.at.x-.2,-leafA.at.z-.7,{near:.9});const edge=onDeck(decks.a,toB,3.3);bot.go(edge.x,-edge.z,{near:.3}).shoot('leafB',leafB.at).wait(1.2);expect(has(m,'leafB'),'the flame has flown over').toBe(true)
   // The vine comes by, he leaps, and leaps again when it is over there.
   const v=run.vine,l=onDeck(decks.b,toA,2.4);bot.until(()=>v.angle>-.4,8).until(()=>v.angle<-.6,8).step({jump:true,north:0,east:0}).until(()=>trail.ride===v,2,()=>bot.towards(v.point(8.6).x,-v.point(8.6).z))
   bot.until(()=>v.angle>.52,4).step({jump:true}).until(()=>h.grounded,3,()=>bot.towards(l.x,-l.z));expect(h.p.y).toBeCloseTo(decks.b.y,0)
   bot.go(leafB.at.x+.3,-leafB.at.z+1.1,{near:.5})
   const e=onDeck(decks.b,toC,2.9),knot=onDeck(decks.c,fromC,3.9,.9);bot.go(e.x,-e.z,{near:.3}).shoot('leafTie',knot).wait(1);expect(has(m,'leafTie')).toBe(true);bot.wait(3.2)
   bot.go(leafB.at.x+.3,-leafB.at.z+1.1,{near:.6}).go(e.x,-e.z,{near:.4})
   const over=onDeck(decks.c,fromC,2.8),side=onDeck(decks.c,1.2,2.9);bot.go(over.x,-over.z,{near:.5}).go(side.x,-side.z,{near:.5}).go(heart.at.x+1.2,-heart.at.z,{near:.5});expect(has(m,'leafKnot'),'it burns when he comes near').toBe(true)
   bot.until(()=>has(m,'flameLeaves'),5,()=>bot.towards(heart.at.x,-heart.at.z))
}
export function leaves(m:Goer){to(m,new V(57.4,2.4,-33.2));upTheTree(m);overTheTrees(m);quiet(m)}

export function kids(m:Goer){
   const {run,bot}=m,{brood}=run,elders=run.book.get('elders').at,mama=run.book.get('mama').at
   const visit=(i:number)=>{const k=brood.kids[i];to(m,k.def.at,1);bot.until(()=>k.state!=='hidden',2,()=>bot.towards(k.def.at.x,-k.def.at.z)).wait(1.7);expect(has(m,'found:'+k.def.id)).toBe(true)}
   to(m,mama,1.5);bot.act('mama').wait(.2);to(m,elders,1.6);bot.act('elders').wait(.2)
   visit(1);visit(0);visit(4);visit(3)
   // The last one sits out on the serpent, a few leaps from the shore.
   serpent(m,false);const mi=brood.kids[2].def.at;if(brood.found<5)bot.leap(mi.x,-mi.z,{near:.9,wide:1.5});bot.wait(1.7);expect(brood.found).toBe(5)
   serpent(m,true);to(m,new V(-57.4,1.5,12));to(m,mama,1.5);bot.until(()=>brood.complete,6).act('mama');expect(has(m,'muscat')).toBe(true);pick(m,'star1')
}
export function pick(m:Goer,id:string){const at=m.run.book.items.find(o=>o.id===id)!.at;to(m,at,.6);m.bot.go(at.x,-at.z,{near:.3}).wait(.3);expect(m.run.journal.inventory.has(id)).toBe(true)}
/** Over the stones on her tail, out from the landing as far as the one before the child's, or back. */
export function serpent(m:Goer,back:boolean){
   const {bot,run}=m,mi=run.brood.kids[2].def.at,row=[...stones].reverse(),far=row.reduce((b,o,i)=>Math.hypot(o.x-mi.x,o.n+mi.z)<Math.hypot(row[b].x-mi.x,row[b].n+mi.z)?i:b,0),way=row.slice(0,far)
   if(!back)to(m,new V(-8.6,1.2,47.6),.6)
   for(const o of back?way.reverse():way)bot.leap(o.x,o.n,{wide:1}).go(o.x,o.n,{near:.35})
   if(back)bot.leap(-8.6,-47.8,{near:.8,wide:1.6})
}

export function murals(m:Goer){
   const {run,bot}=m,{book}=run,elders=book.get('elders').at,bowl=(id:string)=>run.fires.bowls.find(o=>o.id===id)!.at
   to(m,elders,1.7);bot.act('elders').wait(.2);if(!has(m,'walls:asked'))bot.act('elders').wait(.2);expect(has(m,'walls:asked')).toBe(true)
   // With a torch in his hand he may have come past it before, and it is free already. Then he looks at it once more.
   const burn=(i:number)=>{
      const w='wall'+i,{at}=painted[i],free=has(m,w);to(m,book.get(w).at,.8)
      if(free)bot.act(w);else bot.until(()=>has(m,w),4,()=>bot.towards(at.x,-at.z))
      bot.until(()=>run.trail.scene?.id===w,5);quiet(m)
   }
   to(m,new V(19.4,1.7,-57.6));bot.until(phase(run,3.6,4.2),12).go(spark.x,-spark.z,{near:1.25}).go(10,58.6).go(halt.x,-halt.z,{near:1.25});burn(1)
   to(m,bowl('groveFire').clone().setY(2).add(new V(-3,0,1)),.8);bot.go(bowl('groveFire').x,-bowl('groveFire').z,{near:1.3});burn(0)
   const s=bowl('fallsFire'),f=bowl('wallRest');to(m,falls.at(3.4).setY(1.6),.8);bot.go(s.x,-s.z,{near:1.3});to(m,new V(-57.4,1.5,12),.8)
   to(m,f.clone().setY(1.3),1.2);bot.go(f.x+1.8,-f.z,{near:.4}).until(()=>run.trail.ember>17,3,()=>bot.towards(f.x,-f.z));burn(2)
   to(m,new V(-57.4,1.5,12));to(m,elders,1.7);for(let i=0;i<3;i++)bot.act('elders').wait(.4);expect(has(m,'walls')).toBe(true);pick(m,'star2')
}
/** Off the deck behind Zip, twelve rings, and down on the landing. He is up there already. */
export function race(m:Goer){
   const {run,bot}=m,h=run.hero,z=run.zip.flight,[a]=z.o.line,o=z.o.from,p=run.book.get('zip').at
   // Round the trunk, from the hearth to where he hangs.
   for(const a of [1.2,.4,-.4,-1.2]){const q=onDeck(decks.c,a,2.9);bot.go(q.x,-q.z,{near:.5})}
   bot.go(p.x,-p.z,{near:1.5}).act('zip').wait(.1);expect(z.state).toBe('ready')
   const go=()=>({...bot.towards(a.x,-a.z),hold:true})
   bot.go(o.x,-o.z,{near:.4}).until(()=>!h.grounded||h.p.distanceTo(o)>1,3,go).step({...go(),jump:true}).until(()=>h.v.y<-.2,2,go).step({...go(),jump:true}).until(()=>h.v.y<-.2||run.trail.glide.up,2,go)
   if(!run.trail.glide.up)bot.step({...go(),jump:true}).wait(.2,{hold:true})
   bot.until(()=>!z.on,40,()=>{const q=z.point(z.along+6);return {...bot.towards(q.x,-q.z),hold:true}}).until(()=>h.grounded,4,()=>({...bot.towards(0,-51),hold:true})).wait(.5)
   expect(has(m,'zip')).toBe(true);pick(m,'star3')
}
/** Over the broken causeway and round the hill to the terrace of the temple. */
export function upTheHill(m:Goer){
   const {bot}=m;to(m,new V(0,1.1,43),.5)
   for(const o of slabs){const gap=bot.flat(o.x,o.n)-o.half[1]-1.15;if(gap>.6)bot.leap(o.x,o.n,{two:gap>1,dash:gap>1.9,wide:1.5});else bot.go(o.x,o.n,{near:.6})}
   bot.leap(0,-19.6,{wide:1.4})
   for(let s=5.4;s<climb.length;s+=1.2){const p=climb.at(s);quiet(m);bot.go(p.x,-p.z,{near:.6,patience:4})}
   bot.go(0,-7.4,{near:.5});expect(m.run.hero.p.y).toBeCloseTo(crest.y,0)
}
export function boots(m:Goer){
   const {bot}=m,top=()=>bot.go(cella.x,cella.n-1.9,{near:.4});top();bot.until(()=>has(m,'shrineOpen'),12);quiet(m);bot.wait(3.4)
   bot.go(cella.x,cella.n-.1,{near:.3}).act('bootsChest').wait(.5);expect(m.run.journal.carries('boots')).toBe(true);top()
   // Round the corner to the great door.
   bot.go(-7.4,-5.6,{near:.5}).go(-5.4,-7.7,{near:.5}).go(0,-7.3,{near:.5})
}
export const between=(id:string,f:number)=>{const b=bells.find(o=>o.id===id)!.at;return [hallFire.x+(b.x-hallFire.x)*f,-(hallFire.z+(b.z-hallFire.z)*f)] as const}
export function hall(m:Goer){
   const {run,bot}=m
   bot.go(1.6,-2.4).go(...between('bellEast',.30),{near:.1}).wait(1.3).go(...between('bellWest',.34),{near:.1}).wait(1.3).go(...between('bellHigh',.24),{near:.1}).wait(.3)
   for(let k=0;k<9&&!has(m,'bellHigh');k++)bot.step({jump:true,hold:true}).step({hold:true},9).until(()=>run.hero.grounded,4,()=>({hold:true})).wait(.12)
   expect(has(m,'hallOpen')).toBe(true);quiet(m)
}
/** From the foot of the stair round the wall to the one who throws the shadow. */
export function ledge(m:Goer){
   const {run,bot}=m
   bot.until(()=>!run.trail.scene&&run.hero.grounded,9)
   // Whoever sees it coming holds up the shield, and nothing happens to him.
   const mind=():Partial<Orders>=>({guard:run.hollow.falls.stones.some(s=>s.landed<0&&Math.hypot(s.at.x-run.hero.p.x,s.at.z-run.hero.p.z)<1.2)})
   bot.go(-2.5,-4.1,{near:.3})
   for(const o of [...steps,...ledges,...down]){const d=bot.flat(o.x,o.n);if(d>1.2||o.y>run.hero.p.y+.1)bot.leap(o.x,o.n,{two:d>2.1,dash:false,wide:1.1});else bot.go(o.x,o.n,{near:.4,each:mind})}
}
export const meet=(m:Goer)=>{m.bot.until(()=>!!m.run.trail.scene,4,()=>m.bot.towards(den.x,-den.z)).until(()=>has(m,'zilly'),40);quiet(m)}
export const play=(m:Goer)=>{const {run,bot}=m;bot.go(-.5,drum.n-2.6,{near:.3}).until(()=>run.near?.id==='heartDrum',2);bot.act('heartDrum');expect(run.teaching).toBe(true);run.teaching=false;run.remember(false)}
export const learn=(m:Goer)=>{const {run,bot}=m,at=run.book.get('tablet').at;to(m,at,1.5);bot.act('tablet');expect(run.teaching).toBe(true);run.teaching=false;run.remember(false);expect(has(m,'vines')).toBe(true)}
/** Whoever sees a bough coming jumps over it, and he also jumps where something stands in his way. */
export function knots(m:Goer){
   const {run,bot}=m,h=run.hero,col=run.colossus,{mama}=col
   let was=new V(),slow=0
   const each=()=>{const near=col.boughs.some(b=>Math.abs(h.p.z-b.lane)<3&&b.x-h.p.x>0&&b.x-h.p.x<2.9);slow=h.p.distanceTo(was)<.004?slow+1:0;was=h.p.clone();return h.grounded&&(near||slow>9)?{jump:true,hold:true}:{hold:true}}
   const walk=(list:readonly (readonly [number,number])[],id='')=>{for(const [x,n] of list){if(id&&has(m,id))return;bot.go(x,n,{near:.7,patience:9,each})}}
   const take=(id:string,i:number)=>{bot.until(()=>run.near?.id===id,3);bot.step({interact:true}).wait(.1);expect(col.yarn.held).toBe(i)}
   walk([[0,-7.6]]);take('knotDoor',0);bot.go(6.6,-7.5,{near:.4,patience:9,each});expect(has(m,'knotDoor')).toBe(true)
   walk([[0,-7.7],[-5.6,-7.9],[-7.6,-6.1],[-7.3,-4.4]]);take('knotTemple',2);walk([[-7.6,-6.1],[-5.2,-7.9],[0,-7.9],[5.6,-7.3],[6.5,-4.6],[6.7,-1],[7.0,6.0],[0,7.6],[-6.4,7.0],[-9.3,3.6],[-9.1,-2.4],[-7.9,-4.4],[-7.5,-6.0],[-5.2,-7.7],[0,-7.9],[5.6,-7.3],[6.5,-4.6],[6.7,-1]],'knotTemple');expect(has(m,'knotTemple')).toBe(true)
   // Back along the terrace, and out on her tail.
   walk([[7,6],[0,7.6],[-6.4,7],[-9.3,3.6]])
   const tail=(list:readonly (readonly [number,number])[])=>{for(const [i,x] of list)for(let k=0;;k++){const p=mama.tail[i].localToWorld(new V(x,2.4,0));if(bot.flat(p.x,-p.z)<.6)break;bot.step(bot.towards(p.x,-p.z));if(k===900)bot.fail('no way over the tail')}}
   bot.until(()=>h.p.x<-14.6,12,()=>({...bot.towards(-15,0),...each()}));tail([[0,-2],[0,-7],[1,-1],[1,-6],[2,-1],[2,-5.2]]);take('knotTail',1);tail([[2,-3],[1,-6],[1,-1],[0,-7],[0,-2]]);expect(has(m,'knotTail')).toBe(true)
   // Right across to the other end of her.
   bot.until(()=>h.p.x>-9.6,12,()=>({...bot.towards(-9.3,2),...each()}));walk([[-6.4,7],[0,7.6],[7,6]]);bot.until(()=>h.p.x>19.4,14,()=>({...bot.towards(20,0),...each()}))
   bot.until(()=>col.lift>.97,8)
   const neck=(list:readonly number[],mind:()=>Partial<Orders>=()=>({}))=>{for(const x of list)for(let k=0;;k++){const p=mama.neck.localToWorld(new V(x,8,0));if(bot.flat(p.x,-p.z)<.6)break;bot.step({...bot.towards(p.x,-p.z),...mind()});if(k===900)bot.fail('no way up the neck')}}
   neck([4,8,11,13]);take('knotNeck',3);neck([8,4,0]);bot.go(6.6,0,{near:.5,each});expect(has(m,'knotNeck')).toBe(true)
   bot.until(()=>h.p.x>19.4,14,()=>({...bot.towards(20,0),...each()}));neck([4,8,11,12.6])
   // From the neck up between the leaves of her crest, then on to the brow.
   let since=0;const brow=()=>run.book.get('knotBrow').at
   bot.until(()=>run.near?.id==='knotBrow',14,()=>{since++;const o=bot.towards(brow().x,-brow().z);return h.grounded&&since>30?(since=0,{...o,jump:true,hold:true}):since===22?{...o,jump:true,hold:true}:{...o,hold:true}});take('knotBrow',4)
   let last=0;bot.until(()=>run.trail.scene?.id==='wake',9,()=>{last++;const n=col.nose(14),jump=h.p.x>col.nose().x-1.4&&(h.grounded||h.v.y<.4&&last>20);if(jump)last=0;return {...bot.towards(n.x,-n.z),jump,hold:true}})
   bot.until(()=>has(m,'mama'),30).until(()=>!run.trail.scene,14).wait(.5)
}
