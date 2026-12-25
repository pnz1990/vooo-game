import {expect,it,vi} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {V,rng} from '../src/math'
// Every button at random, enemies awake, from every stage of an island: looks
// for crashes, impossible numbers and scenes that never end. A tool, run by hand:
// ISLE=berry SEED=1 SECONDS=90 npx vitest run checks/mash.spec.ts
const isle=process.env.ISLE??'',seed=+(process.env.SEED??1),limit=+(process.env.SECONDS??60)
const snaps=async():Promise<{pages:object[];wake:(p?:object)=>any}>=>{const pages:object[]=[],keep=(run:any)=>pages.push(JSON.parse(JSON.stringify(run.journal.snapshot())))
 if(isle==='berry'){const m=await import('./villager'),fl=m.village(),v=new m.Villager(fl);keep(v.run);for(const f of ['meadow','hill','fields','canopy','falls','highland','terraces'] as const){(m[f] as any)(v);keep(v.run)}m.guardian(v);keep(v.run);return {pages,wake:p=>new m.Villager(fl,p).run}}
 if(isle==='volcano'){const m=await import('./climber'),{book,solids}=await import('./peak'),{Run}=await import('../volcano/game/run'),{Floor}=await import('../volcano/game/floor'),{Journal}=await import('../volcano/game/journal');const wake=(p?:object)=>new Run(new Floor(book,solids),new Journal(p as never)) as any;const run=wake();run.enemies.length=0;keep(run);const c=new m.Climber(run);for(const f of ['slopes','halls','shoulder','mine','crater'] as const){m[f](c);keep(run)}m.finale(c);keep(run);return {pages,wake}}
 if(isle==='cherry'){const {solids}=await import('./orchard'),{Run}=await import('../cherry/game/run'),{Floor}=await import('../cherry/game/floor'),{Journal}=await import('../cherry/game/journal'),{Directory}=await import('../cherry/game/places'),d=await import('./drifter'),p=await import('./petals'),w=await import('./waltz'),g=await import('./wings'),e=await import('./dancer');const wake=(q?:object)=>new Run(new Floor(new Directory(),solids),new Journal(q as never)) as any
  const run=wake();run.enemies.length=0;run.enemies.push(...run.beetles);keep(run);const c=new d.Drifter(run);for(const f of [d.blossomIsles,d.rootHollows,(c:any)=>{p.hollowTrunk(c);p.crownUp(c)},g.canopy,w.terraces]){(f as any)(c);keep(run)}e.openGate(c);e.walkUp(c);keep(run);e.duel(c,{slow:.25});e.lastDance(c);keep(run);return {pages,wake}}
 const {Hand}=await import('./foreman'),{Journal}=await import('../banana/game/journal');const flags='parasol,sling,shield,westSwitch,eastSwitch,feed,light1,press,steam,wheelS,wheelM,wheelL,lift,sword,light2,light3,tunnel,liftUp,shaft,clock,spineOn,light4,pendulum,shifted,roof'.split(',')
 for(const [n,done,cp] of [[0,0,'home'],[2,0,'home'],[7,1,'light1'],[12,1,'light1'],[13,1,'light1'],[15,2,'light2'],[16,3,'light3'],[21,3,'light3'],[22,4,'light4'],[25,4,'light4'],[25,5,'light5']] as const)pages.push({version:1,completed:done,checkpoint:cp,flags:flags.slice(0,n)})
 return {pages,wake:p=>new Hand(new Journal(p as never)).run}
}
it.skipIf(!isle)('nothing breaks under random buttons',async()=>{vi.stubGlobal('matchMedia',()=>({matches:false}))
 const {pages,wake}=await snaps(),r=rng(seed*104729),bad:string[]=[],end=performance.now()+limit*1000;let runs=0,steps=0,deaths=0,falls=0
 while(performance.now()<end){runs++;const pi=Math.floor(r(0,pages.length-.001)),page=JSON.parse(JSON.stringify(pages[pi])),run=wake(page),h=run.hero;let scene=0,talk=0,down=0,a=r(0,6.28),label=''
  const o=neutral() as any
  try{
   const spots=[...run.book.places,...run.book.items].filter((q:any)=>q.area<=run.journal.completed);if(r(0,1)<.7&&spots.length){const s=(spots[Math.floor(r(0,spots.length-.001))] as any).at,y=run.floor.surface(s.x+.9,s.z+.9,s.y+1);if(y>s.y-2)h.set(new V(s.x+.9,y,s.z+.9),0)}
   for(let i=0;i<120*60;i++){steps++
    if(i%40===0){a+=r(-1.4,1.4);o.dash=r(0,1)<.5;o.guard=r(0,1)<.15;o.soft=r(0,1)<.05}
    o.east=Math.sin(a);o.north=Math.cos(a);o.jump=r(0,1)<.02;o.hold=r(0,1)<.8;o.interact=r(0,1)<.02;o.shoot=r(0,1)<.02;o.bonk=r(0,1)<.01
    const wasDown=run.down>0;run.step(o);if(run.down>0&&!wasDown)deaths++;run.sounds.length=0
    if(run.trail.prize&&r(0,1)<.01)run.trail.prize=undefined
    if(run.teaching){talk++;if(r(0,1)<.02){run.teaching=false;if(r(0,1)<.6)run.remember()}}
    if(run.trading&&r(0,1)<.02){for(const w of ['pie','chart','whistle','fern'])if(r(0,1)<.3)run.stall.take(w);run.trading=false}
    if(run.jan.story&&r(0,1)<.01)run.jan.proceed()
    if(r(0,1)<.0004&&run.gifts.fly){const l=run.gifts.lit;if(l.length)run.gifts.fly(l[Math.floor(r(0,l.length-.001))].id)}
    if(r(0,1)<.0002)run.reset()
    if(run.showEnd)run.showEnd=false
    scene=run.trail.scene?scene+1:0;down=run.down>0||run.spill?down+1:0
    const p=h.p,j=run.journal
    if(!Number.isFinite(p.x+p.y+p.z+h.v.x+h.v.y+h.v.z+h.yaw)){bad.push(`NaN page ${pi} step ${i}`);break}
    if(p.y<-61||p.y>400||Math.abs(p.x)>400||Math.abs(p.z)>400){bad.push(`far out page ${pi} step ${i} ${[p.x,-p.z,p.y].map((v:number)=>v.toFixed(0))}`);break}
    if(j.hearts<0||j.hearts>j.maxHearts||run.coins<0){bad.push(`hearts ${j.hearts}/${j.maxHearts} coins ${run.coins} page ${pi}`);break}
    if(scene>120*40){bad.push(`scene ${run.trail.scene.id} does not end, page ${pi} at ${[p.x,-p.z,p.y].map((v:number)=>v.toFixed(0))}`);break}
    if(down>120*8){bad.push(`does not get up page ${pi} down ${run.down} spill ${!!run.spill}`);break}
    run.objective()
   }
   falls+=run.falls;const again=wake(JSON.parse(JSON.stringify(run.journal.snapshot())));for(let i=0;i<90;i++)again.step(neutral());if(!again.hero.grounded&&!again.trail.ride)bad.push(`wakes in the air page ${pi} cp ${run.journal.checkpoint} ${[again.hero.p.x,-again.hero.p.z,again.hero.p.y].map((v:number)=>v.toFixed(1))}`)
  }catch(e:any){bad.push(`page ${pi}: ${e.message} ${String(e.stack).split('\n').slice(1,4).join(' < ').slice(0,300)} ${label}`)}
 }
 const count=new Map<string,number>();for(const b of bad)count.set(b,(count.get(b)??0)+1)
 process.stderr.write(`${isle} ${seed}: ${runs} runs ${Math.round(steps/7200)} min, ${deaths} defeats, ${falls} falls, ${bad.length} bad\n`+[...count].slice(0,14).map(([k,n])=>`  ${n}x ${k}\n`).join(''))
 expect(bad).toEqual([])
},900000)
