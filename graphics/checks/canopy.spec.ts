import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import type {Orders} from '../cherry/game/run'
import {vigil} from '../cherry/game/canopy'
import {barrow,bees,east,eye,gateAt,inKnot,knot,knotSpot,nest,northEast,pillars,south,southEast,southWest,standOf,stepAt,timekeeper,wheels} from '../cherry/stage/canopy'
import {aloft,reachOf} from '../cherry/stage/heartwood'
import {isleOf} from '../cherry/stage/isles'
import {V} from '../src/math'
import {Drifter} from './drifter'
import {fresh} from './orchard'
import {beeline,canopy,earned,eastBough,galeRide,glide,gulf,pinwheels,rise,topOf,watcher,xn} from './wings'

// Section four: the Canopy, from the dancers' deck to the top of the world.
const up=(checkpoint='light3',more:string[]=[],tame=true)=>fresh(checkpoint,3,[...earned,'trunkLight','westLight','light3',...more],4,tame)
const still=()=>neutral() as Orders,flags=(run:ReturnType<typeof up>)=>run.journal.flags
const at=(x:number,n:number,y:number)=>new V(x,y,-n)

describe('The Canopy',()=>{
   it('can be crossed from the deck to the top of the world',()=>{
      const run=up(),c=new Drifter(run)
      canopy(c)
      expect([...flags(run)]).toEqual(expect.arrayContaining(['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell','sawEye','watcher']))
      expect(run.journal.completed).toBe(4)
      expect(run.journal.checkpoint).toBe('light4')
      expect(run.falls).toBe(0)
      expect(run.coins).toBeGreaterThan(30)
      expect(run.t).toBeGreaterThan(70)
   },20000)
   it('can be crossed with everybody awake',()=>{
      const run=up('light3',[],false),h=run.hero
      let lost=0,hearts=run.journal.hearts
      const c=new Drifter(run,o=>{
         const near=run.bombs.find(e=>e.hit<0&&e.p.distanceTo(h.p)<1.6&&e.mood!=='doze')
         if(run.trail.aim?.foe&&!run.trail.aim.foe.hard&&h.grounded)o.shoot=true
         if(near&&h.grounded&&h.immune<=0){o.jump=o.hold=true}
         run.step(o)
         if(run.journal.hearts<hearts)lost++
         hearts=run.journal.hearts
      })
      canopy(c)
      expect(run.journal.completed).toBe(4)
      expect(lost).toBeLessThan(3)
   },20000)
   it('wakes beside each of its lamps with both feet on firm ground',()=>{
      for(const [id,list] of [['perchLight',['parasol','perchLight']],['eastLight',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight']],['light4',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell','sawEye','watcher','light4']]] as const){
         const run=up(id,[...list]),h=run.hero
         if(id==='light4')run.journal.completed=4
         for(let i=0;i<80;i++)run.step(still())
         expect(h.grounded&&run.falls===0,id).toBe(true)
         expect(run.floor.haven(h.p,new V()),id).toBe(true)
         expect(h.p.distanceTo(run.book.get(id).at),id).toBeLessThan(2.6)
      }
   })
   it('goes on from every lamp, whatever has been done so far',()=>{
      const from=(checkpoint:string,list:string[],play:(c:Drifter,run:ReturnType<typeof up>)=>void)=>{
         const run=up(checkpoint,list),c=new Drifter(run),label=checkpoint+' with '+list.join()
         c.wait(.6)
         expect(run.objective().hint,label).toBeTruthy()
         try{play(c,run)}catch(e){throw Error(label+': '+e)}
         expect(run.falls,label).toBe(0)
         expect(run.journal.completed,label).toBe(4)
      }
      const rest=(c:Drifter)=>{eastBough(c);beeline(c);watcher(c);topOf(c)}
      const outward=(c:Drifter)=>c.go(...xn(south.on(south.near(-5.4,-36).s)),.6)
      // The lamp first, and the chest behind it only now.
      from('perchLight',['perchLight'],c=>{const p=c.run.book.get('parasol').at;c.go(p.x+.5,-p.z+1.2,.5).interact().wait(.4);outward(c);gulf(c);pinwheels(c);galeRide(c);rest(c)})
      from('perchLight',['parasol','perchLight'],c=>{outward(c);gulf(c);pinwheels(c);galeRide(c);rest(c)})
      // Two of the wheels were already turning.
      from('perchLight',['parasol','perchLight','wheel1','wheel3'],c=>{
         outward(c);gulf(c)
         c.go(...xn(southEast.on(southEast.near(20.4,-19.8).s)))
         c.sling('wheel2',wheels[1].at,()=>flags(c.run).has('windRoad')).until(()=>!c.run.trail.scene,8)
         for(const s of [22.5,25,28,32.4])c.go(...xn(southEast.on(southEast.near(s,-19.8-(s-20.4)*.87).s)))
         galeRide(c);rest(c)
      })
      const blown=['parasol','perchLight','wheel1','wheel2','wheel3','windRoad']
      from('perchLight',blown,c=>{outward(c);gulf(c);for(const s of [20.4,24,28,32.4])c.go(...xn(southEast.on(southEast.near(s,-19.8-(s-20.4)*.87).s)));galeRide(c);rest(c)})
      const lit=[...blown,'eastLight']
      const bell=(c:Drifter)=>{const b=c.run.book.get('dinnerBell');c.go(...xn(east.on(east.near(22.4,-6.8).s))).sling('dinnerBell',b.at,()=>flags(c.run).has('dinnerBell')).wait(3.4)}
      from('eastLight',lit,c=>{bell(c);beeline(c);watcher(c);topOf(c)})
      from('eastLight',[...lit,'dinnerBell'],c=>{beeline(c);watcher(c);topOf(c)})
      from('eastLight',[...lit,'dinnerBell','sawEye'],c=>{beeline(c);watcher(c);topOf(c)})
      // The door has let him in once. It stays open for him.
      from('eastLight',[...lit,'dinnerBell','sawEye','watcher'],c=>{
         beeline(c)
         for(const s of [21,24,26.4])c.go(...xn(northEast.on(northEast.near(s,13+(s-19.4)*.78).s)))
         for(const a of [gateAt-1,gateAt,-1.5,.5,2.5])c.go(...xn(inKnot(a,0,0)),.45,6)
         topOf(c)
      })
   },60000)
   it('says where to go next, in every corner of it',()=>{
      const order=['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell','sawEye','watcher']
      const of=(id:string)=>{const o=standOf.get(id)!;return at(o.x,o.n,o.y+.1)}
      const spots:[string,V][]=[['deck',at(aloft.x+2,aloft.n-3,aloft.y+.1)],['south',south.on(south.near(-1,-24).s)],['perch',of('perch')],['southEast',southEast.on(southEast.near(24,-23).s)],['window',of('window')],['dock',of('dock')],['east',east.on(east.near(33,-8.6).s)],['hollyhock',of('hollyhock')],['northEast',northEast.on(northEast.near(24,16.6).s)],['lookout',of('lookout')],
         ['knot',inKnot(0,0,knot.floor+.1)],['stair',stepAt(.5)],['nest',at(nest.x,nest.n,nest.y+.1)],['orchard',at(14,-14,44.4)],['in the air',at(30,-20,112)],['west',southWest.on(southWest.near(-18,-16).s)],['far out',at(-88,-20,67.2)],['trunk',at(3,3,60)],['hall',at(10,4,34)]]
      for(let k=0;k<=order.length;k++)for(const [name,p] of spots){
         const run=up('light3',order.slice(0,k)),label=name+' after '+(order[k-1]??'nothing')
         run.hero.set(p,0)
         const o=run.objective()
         expect(o.hint,label).toBeTruthy()
         expect(Number.isFinite(o.at.x+o.at.y+o.at.z),label).toBe(true)
         expect(o.at.distanceTo(p),label).toBeGreaterThan(.2)
      }
   })
   it('opens the wind road only for all three wheels, in any order',()=>{
      for(const order of [[2,0,1],[1,2,0]]){
         const run=up('perchLight',['parasol','perchLight']),{canopy:q}=run.trail
         order.forEach((i,k)=>{expect(flags(run).has('windRoad')).toBe(false);q.spin(i);q.spin(i);expect(wheels.filter(o=>flags(run).has(o.id)).length).toBe(k+1)})
         expect(flags(run).has('windRoad')).toBe(true)
      }
   })
   it('carries him over the bees as often as he likes',()=>{
      const run=up('eastLight',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell']),c=new Drifter(run),h=run.hero
      c.wait(1)
      for(const b of run.trail.canopy.bees)expect(b.come).toBe(1)
      for(let k=0;k<2;k++){
         beeline(c)
         expect(run.falls).toBe(0)
         // Round once more, by way of the flower at the foot of the tree.
         const o=pillars[1]
         glide(c,[33,-2.2,o.foot+.2],{near:1.2,slack:1.2,limit:60,via:[[33.4,6]]})
         c.go(o.x,o.n,.6);rise(c,o,o.top-1);const e=east.on(east.near(27,-7.8).s)
         glide(c,[...xn(e),e.y] as [number,number,number],{leap:false})
         expect(h.grounded).toBe(true)
      }
      // One alone is a trampoline.
      const b=run.trail.canopy.bees[0]
      h.set(b.p.clone().add(new V(0,2.4,0)),0);h.grounded=false
      let hops=0
      for(let i=0;i<120*6;i++){const was=h.v.y,o=still(),d=Math.hypot(b.p.x-h.p.x,b.p.z-h.p.z);if(d>.06){o.east=(b.p.x-h.p.x)/d*Math.min(1,d*2);o.north=-(b.p.z-h.p.z)/d*Math.min(1,d*2)}run.step(o);if(was<0&&h.v.y>9)hops++}
      expect(hops).toBeGreaterThan(2)
      expect(bees.length).toBe(3)
   },20000)
   it('lets nobody in while the Watcher sleeps, and in time for whoever hurries',()=>{
      const run=up('eastLight',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell']),c=new Drifter(run),h=run.hero
      // Against the shut door, with everything he has.
      h.set(inKnot(gateAt-1.6,0,knot.floor+.3),0)
      for(let i=0;i<120*5;i++){const o=still(),to=inKnot(0,.3*Math.sin(i*.02),0),d=Math.hypot(to.x-h.p.x,to.z-h.p.z);o.east=(to.x-h.p.x)/d;o.north=-(to.z-h.p.z)/d;o.dash=true;o.jump=i%100===40;o.hold=true;o.bonk=i%90===0;run.step(o)}
      expect(knotSpot(h.p.x,-h.p.z).along).toBeLessThan(gateAt)
      expect(flags(run).has('watcher')).toBe(false)
      // A pebble from the bough does not reach the eye: it looks up.
      expect(run.trail.aim?.id).not.toBe('eye')
      h.set(northEast.on(northEast.near(18.6,12.4).s),0)
      c.wait(.6)
      const spent=watcher(c)
      // Whoever knows the way has time left. Everybody else has, too.
      expect(spent).toBeLessThan(vigil-3)
      expect(run.trail.canopy.ajar).toBeGreaterThan(.9)
   },20000)
   it('falls asleep again, and can be woken once more',()=>{
      const run=up('eastLight',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell']),c=new Drifter(run),{canopy:q}=run.trail,l=standOf.get('lookout')!
      run.hero.set(at(l.x+.6,l.n+1,l.y+.1),0)
      for(let k=0;k<2;k++){
         c.wait(.4).sling('eye',eye.at,()=>q.awake>0)
         c.wait(1);expect(q.ajar).toBeGreaterThan(.9)
         expect(run.trail.status).toContain('Watcher')
         c.wait(vigil);expect(q.awake).toBe(0);expect(q.ajar).toBe(0)
         expect(run.trail.status).toBe('')
         expect(flags(run).has('watcher')).toBe(false)
      }
   })
   it('answers the drum far below, once',()=>{
      const run=up('eastLight',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight']),c=new Drifter(run),{canopy:q}=run.trail,h=run.hero
      const chest=run.book.get('barrowChest'),way=new V(Math.sin(chest.angle!),0,Math.cos(chest.angle!)),before=chest.at.clone().addScaledVector(way,4.4)
      // The stone stands before the barrow, and nobody squeezes past it.
      h.set(before.clone().setY(barrow.y+.4),0);c.wait(.4)
      for(let i=0;i<120*8;i++){const o=still(),aside=3*Math.sin(i*.011),to=chest.at.clone().add(new V(way.z*aside,0,-way.x*aside)),d=Math.hypot(to.x-h.p.x,to.z-h.p.z);o.east=(to.x-h.p.x)/d;o.north=-(to.z-h.p.z)/d;o.dash=i%400<200;o.jump=i%150===70;run.step(o)}
      expect(Math.hypot(h.p.x-chest.at.x,h.p.z-chest.at.z)).toBeGreaterThan(1.7)
      expect(run.near?.id).not.toBe('barrowChest')
      const d=timekeeper.at
      h.set(east.on(east.near(d.x+1.1,-d.z-.5).s,-.1),0);c.wait(.5)
      expect(run.near?.id).toBe('timekeeper')
      c.interact().until(()=>!run.trail.scene&&q.rolled===1,8)
      expect(flags(run).has('barrow')).toBe(true)
      h.set(before.clone().setY(barrow.y+.4),0);c.wait(.4)
      c.go(chest.at.x+way.x*1.1,-(chest.at.z+way.z*1.1),.35).interact().wait(.3)
      expect(flags(run).has('barrowChest')).toBe(true)
   },15000)
   it('puts everything where he can pick it up, and turns it towards him',()=>{
      const run=up('eastLight',['parasol','perchLight','wheel1','wheel2','wheel3','windRoad','eastLight','dinnerBell','sawEye','watcher','barrow']),{floor,book}=run,contact=floor.contact!,lost:string[]=[],shut:string[]=[]
      for(let i=0;i<200;i++)run.step(still())
      for(const o of book.items){
         // What hangs in the wind is met on the way.
         if(o.area!==3||/^(gulf|over|gale|bee|home)\d/.test(o.id))continue
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r
            for(const y of [floor.surface(x,z,o.at.y+.6),o.at.y-.5,o.at.y-1,o.at.y-1.6])
               if(o.at.y-y<2.2&&contact.penetration(new V(x,y+.03,z))<.06){near=true;break}
         }
         if(!near||contact.penetration(new V(o.at.x,o.at.y-.4,o.at.z))>.12||floor.surface(o.at.x,o.at.z,o.at.y+1.3)>o.at.y)lost.push(o.id)
      }
      expect(lost).toEqual([])
      for(const o of book.places)if(o.area===3&&(o.kind==='chest'||o.kind==='sign')){
         expect(o.angle,o.id).toBeTypeOf('number')
         const x=o.at.x+Math.sin(o.angle!)*1.1,z=o.at.z+Math.cos(o.angle!)*1.1,y=floor.surface(x,z,o.at.y+.5)
         if(Math.abs(y-o.at.y)>.45||contact.penetration(new V(x,y+.03,z))>.06)shut.push(o.id)
      }
      expect(shut).toEqual([])
      expect(reachOf(0,0,60)).toBeLessThan(5)
   })
   it('hides two more chests that can be reached with the parasol',()=>{
      const open=(id:string,run:ReturnType<typeof up>,c:Drifter)=>{const o=run.book.get(id);c.go(o.at.x+Math.sin(o.angle!)*1.05,-(o.at.z+Math.cos(o.angle!)*1.05),.35).interact().wait(.3);expect(flags(run).has(id)).toBe(true);expect(run.falls).toBe(0)}
      // On the south-western bough, from the top of the first wind.
      let run=up('perchLight',['parasol','perchLight']),c=new Drifter(run)
      c.wait(.6).go(...xn(south.on(south.near(-5.4,-36).s)),.6)
      glide(c,[pillars[0].x-4.6,pillars[0].n+1.4,pillars[0].foot+.1],{near:1.2,slack:1.4,limit:60})
      rise(c,pillars[0],pillars[0].top-1)
      const land=southWest.on(southWest.near(-15.6,-14.2).s)
      glide(c,[...xn(land),land.y] as [number,number,number],{leap:false})
      const nook=southWest.near(-22.6,-20.5).s
      for(let s=southWest.near(-15.6,-14.2).s;s<nook;s+=2)c.go(...xn(southWest.on(s)),.6)
      open('westChest',run,c)
      // And on the western isles, for whoever sails off from the end of the
      // southern one and round the crown.
      run=up('perchLight',['parasol','perchLight']);c=new Drifter(run)
      c.wait(.6)
      const o=run.book.get('cloudChest'),w=isleOf.get('west2')!,ground=(x:number,n:number):[number,number,number]=>[x,n,run.floor.surface(x,-n,82)],q=pillars.find(p=>Math.hypot(p.x-isleOf.get('west1')!.x,p.n-isleOf.get('west1')!.n)<9)!
      glide(c,ground(q.x-3.8,q.n+1.6),{near:1.4,slack:1.4,limit:80,via:[[-18,-54],[-42,-46]]})
      // Every isle has a flower of its own, and the next one is not far.
      rise(c,q,q.top-1)
      glide(c,ground(w.x+2,w.n-1.6),{near:1.4,slack:1.4,limit:80,leap:false})
      expect(o.at.distanceTo(run.hero.p)).toBeLessThan(12)
      open('cloudChest',run,c)
   },30000)
})
