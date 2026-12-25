import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import type {Orders} from '../cherry/game/run'
import {homing,wink} from '../cherry/game/terraces'
import type {Flurry} from '../cherry/game/flurries'
import {nest,pillars} from '../cherry/stage/canopy'
import {isleOf} from '../cherry/stage/isles'
import {bar,belfry,byCrane,cradle,court,eyes,forecourt,grand,landing,mount,pairs,steps,stone,stoneAt,terraceAt,threshold,tier,upon} from '../cherry/stage/terraces'
import {V} from '../src/math'
import {Drifter} from './drifter'
import {fresh} from './orchard'
import {crown,dance,firstTerrace,grandStair,higher,peal,terraces,twinEyes} from './waltz'
import {glide,rise,xn} from './wings'

// Section five: the King's Terraces, from the cranes' nest to the king's door.
const up=(checkpoint='light4',more:string[]=[],tame=true,completed=4)=>fresh(checkpoint,completed,[...higher,'trunkLight','westLight','light3','light4',...more],5,tame)
const still=()=>neutral() as Orders,flags=(run:ReturnType<typeof up>)=>run.journal.flags
const at=(x:number,n:number,y:number)=>new V(x,y,-n)
const ridden=['stepsLight','sawTwin','crane','flown'],risen=[...ridden,'bellLight']

describe('The King’s Terraces',()=>{
   it('can be crossed from the nest to the last lantern',()=>{
      const run=up(),c=new Drifter(run)
      terraces(c)
      expect([...flags(run)]).toEqual(expect.arrayContaining(['stepsLight','crane','flown','bellLight','grandStair']))
      expect(run.journal.completed).toBe(5)
      expect(run.journal.checkpoint).toBe('light5')
      expect(run.falls).toBe(0)
      expect(run.coins).toBeGreaterThan(20)
      expect(run.t).toBeGreaterThan(80)
   },20000)
   it('can be crossed with everybody awake',()=>{
      const run=up('light4',[],false),h=run.hero
      let lost=0,hearts=run.journal.hearts
      const c=new Drifter(run,o=>{
         // What somebody does who has read the sign: shield up for a gust, a
         // hop over a beetle, a pebble for whatever stands in the way.
         const gust=run.trail.terraces.gusts.find(g=>g.spent<0&&!g.back&&g.p.distanceTo(h.p)<3.2)
         const near=run.bombs.find(e=>e.hit<0&&e.p.distanceTo(h.p)<1.6&&e.mood!=='doze')
         if(gust&&h.grounded){o.guard=true;const d=Math.hypot(gust.way.x,gust.way.z);o.east=-gust.way.x/d*.12;o.north=gust.way.z/d*.12;o.jump=false}
         else if(run.trail.aim?.foe&&!run.trail.aim.foe.hard&&h.grounded)o.shoot=true
         if(near&&h.grounded&&h.immune<=0){o.jump=o.hold=true}
         run.step(o)
         if(run.journal.hearts<hearts)lost++
         hearts=run.journal.hearts
      })
      terraces(c)
      expect(run.journal.completed).toBe(5)
      expect(lost).toBeLessThan(3)
   },20000)
   it('wakes beside each of its lamps with both feet on firm ground',()=>{
      for(const [id,list,done] of [['light4',[],4],['stepsLight',['stepsLight'],4],['bellLight',risen,4],['light5',[...risen,'grandStair'],5]] as [string,string[],number][]){
         const run=up(id,list,true,done),h=run.hero
         for(let i=0;i<80;i++)run.step(still())
         expect(h.grounded&&run.falls===0,id).toBe(true)
         expect(run.floor.haven(h.p,new V()),id).toBe(true)
         expect(h.p.distanceTo(run.book.get(id).at),id).toBeLessThan(2.6)
      }
   })
   it('goes on from every lamp, whatever has been done so far',()=>{
      const from=(checkpoint:string,list:string[],play:(c:Drifter)=>void)=>{
         const run=up(checkpoint,list),c=new Drifter(run),label=checkpoint+' with '+list.join()
         c.wait(.6)
         expect(run.objective().hint,label).toBeTruthy()
         try{play(c)}catch(e){throw Error(label+': '+e)}
         expect(run.falls,label).toBe(0)
         expect(run.journal.completed,label).toBe(5)
      }
      const rest=(c:Drifter)=>{crown(c);peal(c);grandStair(c)}
      from('stepsLight',['stepsLight'],c=>{dance(c);twinEyes(c);rest(c)})
      from('stepsLight',['stepsLight','sawTwin'],c=>{dance(c);twinEyes(c);rest(c)})
      // She is awake already, and he has gone out in between.
      from('stepsLight',['stepsLight','sawTwin','crane'],c=>{dance(c);rest(c)})
      from('stepsLight',ridden,c=>{dance(c);rest(c)})
      from('light4',ridden,c=>{firstTerrace(c);dance(c);rest(c)})
      from('bellLight',risen,c=>{peal(c);grandStair(c)})
      from('bellLight',[...risen,'grandStair'],c=>grandStair(c))
      // All of it done, and once more from the nest.
      from('light4',[...risen,'grandStair'],c=>{firstTerrace(c);dance(c);crown(c);grandStair(c)})
   },60000)
   it('says where to go next, in every corner of it',()=>{
      const order=['stepsLight','sawTwin','crane','flown','bellLight','grandStair'],well=pillars.find(o=>o.id==='skyWell')!
      const spots:[string,V][]=[['nest',at(nest.x,nest.n,nest.y+.1)],['steps',at(steps.x,steps.n,steps.y+.3)],['over the stones',pairs[1].at.clone().add(new V(0,4,0))],['roost',byCrane(7,5,.3)],['behind her',byCrane(-9,0,.3)],['bell house',at(84,16,belfry.y+.3)],
         ['ledge',at(tier.x,tier.n,tier.y+.1)],['stair',grand.at(20).add(new V(0,.1,0))],['landing',at(landing.x,landing.n,landing.y+.1)],['cradle',at(cradle.x,cradle.n,cradle.y+.3)],['forecourt',at(forecourt.x,forecourt.n,forecourt.y+.3)],
         ['wind flower',at(well.x,well.n+3,well.foot+.3)],['far below',at(-60,-74,38)],['deck',at(3,3,96.2)],['in the air',at(60,20,118)],['orchard',at(14,-14,44.4)]]
      for(let k=0;k<=order.length;k++)for(const [name,p] of spots){
         const run=up('light4',order.slice(0,k)),label=name+' after '+(order[k-1]??'nothing')
         run.hero.set(p,0)
         const o=run.objective()
         expect(o.hint,label).toBeTruthy()
         expect(Number.isFinite(o.at.x+o.at.y+o.at.z),label).toBe(true)
         expect(o.at.distanceTo(p),label).toBeGreaterThan(.2)
      }
   })
   it('dances in time, and carries whoever stands on a stone',()=>{
      const run=up('stepsLight',['stepsLight']),h=run.hero,{terraces:q}=run.trail,p=new V()
      for(let i=0;i<6;i++){
         q.spots.forEach((_,k)=>stoneAt(k>>1,k&1,run.t,q.spots[k]))
         h.set(q.spots[i].clone().add(new V(.5,.05,-.4)),0)
         let low=Infinity,high=-Infinity
         // Four times round, without lifting a foot.
         for(let k=0;k<120*bar*6*4;k++){run.step(still());low=Math.min(low,h.p.y);high=Math.max(high,h.p.y);expect(q.on,'stone '+i).toBe(i)}
         expect(h.grounded&&run.falls===0).toBe(true)
         expect(high-low).toBeGreaterThan(stone.rise-.1)
         // Low side to high side, and there it stands still for a moment.
         const a=stoneAt(i>>1,i&1,0,p).y,b=stoneAt(i>>1,i&1,bar*3,new V()).y
         expect(Math.abs(Math.abs(a-b)-stone.rise)).toBeLessThan(.01)
      }
      // The two of a pair never meet, and no stone ever meets the next pair.
      const spots=pairs.map((_,i)=>[0,1].map(k=>({i,k})))
      let close=Infinity
      for(let t=0;t<bar*6;t+=.02)for(const a of spots.flat())for(const b of spots.flat())if(a.i<b.i||a.i===b.i&&a.k<b.k)close=Math.min(close,stoneAt(a.i,a.k,t,new V()).distanceTo(stoneAt(b.i,b.k,t,p)))
      expect(close).toBeGreaterThan(stone.r*2+.3)
   },20000)
   it('wakes the crane only with both eyes open at once',()=>{
      const run=up('stepsLight',['stepsLight']),c=new Drifter(run),{terraces:q}=run.trail
      run.hero.set(byCrane(7.4,4.4,.2),0);c.wait(.5)
      // From the front there is only a beak to aim at, and no way onto her back.
      expect(q.prompt(run.book.get('crane'))).toBe('')
      c.sling('eye1',eyes[1].at,()=>q.lids[1]>0)
      expect(run.trail.status).toContain('Crane')
      expect(flags(run).has('crane')).toBe(false)
      c.wait(wink+.3)
      expect(q.lids).toEqual([0,0])
      expect(run.trail.status).toBe('')
      // Once more, and this time in a hurry.
      const took=twinEyes(c)
      expect(took).toBeLessThan(wink-.8)
      expect(q.awake).toBe(true)
      expect(run.trail.aim?.id??'').not.toContain('eye')
   },15000)
   it('takes him round as often as he likes, and comes home for him',()=>{
      const run=up('stepsLight',['stepsLight','sawTwin','crane']),c=new Drifter(run),{terraces:q}=run.trail
      run.hero.set(byCrane(5.6,5.6,.2),0);c.wait(.4)
      const first=crown(c)
      expect(first).toBeGreaterThan(20)
      expect(q.home).toBe(false)
      c.wait(homing+.2);expect(q.home).toBe(true)
      // The second time he may skip it.
      run.hero.set(byCrane(5.6,5.6,.2),0);c.wait(.4)
      c.go(...xn(byCrane(1,5)),.7).go(...xn(mount),.5).interact()
      expect(q.ride).toBeDefined()
      const from=run.t
      c.until(()=>!q.ride&&run.hero.grounded,40,()=>{const o=still();o.interact=run.t>from+2;return o})
      expect(run.t-from).toBeLessThan(6)
      expect(terraceAt(run.hero.p.x,-run.hero.p.z,run.hero.p.y)?.id).toBe('belfry')
   },15000)
   it('answers the bells only in the order of the waltz',()=>{
      for(const order of [[1],[2,0],[0,2],[0,1,0],[0,0,1,1]]){
         const run=up('bellLight',risen),{terraces:q}=run.trail
         let row=0
         for(const i of order){
            // The one that rang last may ring again. Anything else starts over.
            row=i===row?row+1:i===row-1?row:0
            q.toll(i);expect(q.row,order.join()).toBe(row)
         }
         expect(flags(run).has('grandStair')).toBe(false)
      }
      const run=up('bellLight',risen),{terraces:q}=run.trail
      ;[2,1,0,1,2].forEach(i=>q.toll(i))
      expect(flags(run).has('grandStair')).toBe(true)
      for(let i=0;i<120*12;i++)run.step(still())
      expect(q.called).toBe(1)
      // And from then on they are just bells.
      q.toll(1);q.toll(0);expect(q.row).toBe(3)
      for(let i=0;i<120*3;i++)run.step(still())
      expect(q.called).toBe(1)
   })
   it('blows him along, unless he stands behind his shield',()=>{
      const trial=(how:'none'|'guard'|'bonk')=>{
         const run=up('stepsLight',['stepsLight'],false),h=run.hero,{terraces:q}=run.trail
         run.enemies.splice(0,run.enemies.length,...run.enemies.filter(e=>e.def.id==='flurry0'))
         const e=run.enemies[0] as unknown as Flurry,from=e.p.clone().add(new V(-3,.1,2.4))
         h.set(from,Math.atan2(e.p.x-from.x,e.p.z-from.z))
         let far=0,blown=false
         for(let i=0;i<120*9;i++){
            const o=still(),g=q.gusts.find(g=>g.spent<0&&!g.back)
            if(how==='guard')o.guard=true
            if(how==='bonk'&&g&&g.p.distanceTo(h.p)<2.4)o.bonk=true
            run.step(o)
            far=Math.max(far,Math.hypot(h.p.x-from.x,h.p.z-from.z))
            if(e.mood==='tumble'||e.mood==='dizzy')blown=true
         }
         return {far,blown,hearts:run.journal.hearts}
      }
      const bare=trial('none'),firm=trial('guard'),back=trial('bonk')
      expect(bare.far).toBeGreaterThan(1.2);expect(bare.blown).toBe(false);expect(bare.hearts).toBe(3)
      expect(firm.far).toBeLessThan(.3);expect(firm.hearts).toBe(3)
      expect(back.blown).toBe(true)
   },15000)
   it('puts him back on firm ground after a fall, and takes one heart',()=>{
      const drop=(checkpoint:string,list:string[],from:V,east:number,north:number)=>{
         const run=up(checkpoint,list),h=run.hero,c=[from.x,-from.z] as const
         h.set(from,0);for(let i=0;i<60;i++)run.step(still())
         // With a parasol in his bag he falls until it is really too late for it.
         for(let i=0;i<120*12&&!run.spill;i++){const o=still();if(h.grounded||h.p.y>from.y-1){o.east=east;o.north=north}run.step(o)}
         expect(run.spill,c.join()).toBeTruthy()
         for(let i=0;i<120*4;i++)run.step(still())
         expect(run.journal.hearts,c.join()).toBe(2)
         expect(h.grounded&&run.floor.haven(h.p,new V()),c.join()).toBe(true)
         return terraceAt(h.p.x,-h.p.z,h.p.y)?.id
      }
      expect(drop('stepsLight',['stepsLight'],at(steps.x-3,steps.n+2,steps.y+.4),-1,.4)).toBe('steps')
      expect(drop('stepsLight',['stepsLight'],byCrane(4,9,.4),-1,.2)).toBe('roost')
      expect(drop('bellLight',risen,at(84,14,belfry.y+.4),.2,-1)).toBe('belfry')
      expect(drop('light5',[...risen,'grandStair'],at(122,32,forecourt.y+.4),1,0)).toBe('forecourt')
   },15000)
   it('puts everything where he can pick it up, and turns it towards him',()=>{
      const run=up('bellLight',[...risen,'grandStair']),{floor,book}=run,contact=floor.contact!,lost:string[]=[],shut:string[]=[]
      for(let i=0;i<200;i++)run.step(still())
      for(const o of book.items){
         // What hangs in the air is met on the way.
         if(o.area!==4||/^(sail\d+k|turn\d|crane\d+)$/.test(o.id))continue
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r,y=floor.surface(x,z,o.at.y+.6)
            if(o.at.y-y<2.2&&contact.penetration(new V(x,y+.03,z))<.06)near=true
         }
         if(!near||contact.penetration(new V(o.at.x,o.at.y-.4,o.at.z))>.12)lost.push(o.id)
      }
      expect(lost).toEqual([])
      for(const o of book.places)if(o.area===4&&(o.kind==='chest'||o.kind==='sign')){
         expect(o.angle,o.id).toBeTypeOf('number')
         const x=o.at.x+Math.sin(o.angle!)*1.1,z=o.at.z+Math.cos(o.angle!)*1.1,y=floor.surface(x,z,o.at.y+.5)
         if(Math.abs(y-o.at.y)>.45||contact.penetration(new V(x,y+.03,z))>.06)shut.push(o.id)
      }
      expect(shut).toEqual([])
   })
   it('hides two more chests: behind her back, and under the king’s chair',()=>{
      const open=(id:string,run:ReturnType<typeof up>,c:Drifter)=>{const o=run.book.get(id);c.go(o.at.x+Math.sin(o.angle!)*1.05,-(o.at.z+Math.cos(o.angle!)*1.05),.35).interact().wait(.3);expect(flags(run).has(id)).toBe(true);expect(run.falls).toBe(0)}
      let run=up('stepsLight',['stepsLight']),c=new Drifter(run)
      run.hero.set(byCrane(5.6,5.6,.2),0)
      c.wait(.4).go(...xn(byCrane(-1,6.4))).go(...xn(byCrane(-5,5.4)))
      open('roostChest',run,c)
      // From the upper flight down to the side, and by mushroom back up.
      run=up('bellLight',[...risen,'grandStair']);c=new Drifter(run)
      run.hero.set(grand.at(grand.near(115.6,14.2).station).add(new V(0,.1,0)),0);c.wait(.4)
      glide(c,[cradle.x+.2,cradle.n-.4,cradle.y],{near:.8,slack:1})
      open('cradleChest',run,c)
      const m=run.book.get('sling2').at
      c.go(m.x,-m.z,.6).until(()=>!!run.trail.ride,2).until(()=>!run.trail.ride&&run.hero.grounded,6)
      expect(Math.abs(run.hero.p.y-landing.y)).toBeLessThan(.3)
      expect(run.falls).toBe(0)
   },15000)
   it('has a way back up from the isles far below',()=>{
      const run=up('stepsLight',['stepsLight']),c=new Drifter(run),well=pillars.find(o=>o.id==='skyWell')!,s=isleOf.get('east2')!
      run.hero.set(upon(s,well.x+3,well.n+2.4,.1),0);c.wait(.4)
      rise(c,well,well.top-1)
      glide(c,[steps.x+1,steps.n-2,steps.y],{near:1.4,slack:1,leap:false,limit:40})
      expect(run.falls).toBe(0)
      // Before the light burned in the nest it only blew as high as the crown.
      const early=fresh('eastLight',3,higher,5),h=early.hero
      h.set(upon(s,well.x,well.n,.1),0);let high=0
      for(let i=0;i<120*14;i++){early.step(still());high=Math.max(high,h.p.y)}
      expect(high).toBeGreaterThan(85);expect(high).toBeLessThan(97)
   },15000)
   it('keeps the king’s door shut, with everything he has',()=>{
      const run=up('light5',[...risen,'grandStair'],true,5),h=run.hero
      h.set(at(threshold.x,threshold.n-3,forecourt.y+.4),0)
      let far=-Infinity
      for(let i=0;i<120*24;i++){
         const o=still(),a=3.2*Math.sin(i*.009);o.east=clampTo((threshold.x+a-h.p.x)*.8);o.north=1;o.dash=i%500<250;o.jump=i%110===50||i%110===84;o.hold=i%700>200;o.bonk=i%90===0
         run.step(o)
         if(h.grounded)far=Math.max(far,h.p.y)
      }
      expect(far).toBeLessThan(court.y-2)
      expect(terraceAt(h.p.x,-h.p.z,h.p.y)?.id).not.toBe('court')
   },15000)
})
const clampTo=(v:number)=>Math.max(-1,Math.min(1,v))
