import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import type {Orders} from '../cherry/game/run'
import {helpless} from '../cherry/game/beetles'
import {brink,healed} from '../cherry/game/climb'
import {aloft,balconies,brittle,crown,draught,floorY,gapOf,gapSpot,inGap,off,reachOf,scales,seat,shelfOf} from '../cherry/stage/heartwood'
import {V} from '../src/math'
import {Drifter} from './drifter'
import {fresh} from './orchard'
import {ascend,barkRoad,bottom,crownUp,eastWindow,gapAt,hollowTrunk,lift,lure,shelvesUp,spotOf,weigh} from './petals'

// Section three: the Hollow Trunk, from the flower to the lantern in the crown.
const came=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','sealLight','sealGlow','bloom','caps','farLight','beachLight','light2'],been=[...came,'sawTrunk','trunkLight']
const up=(checkpoint='light2',flags=came,tame=true)=>{
   const run=fresh(checkpoint,2,flags,3,tame)
   // The beetles are part of the riddle.
   if(tame)run.enemies.push(...run.beetles)
   return run
}
const still=()=>neutral() as Orders,flags=(run:ReturnType<typeof up>)=>run.journal.flags

describe('The Hollow Trunk',()=>{
   it('can be climbed from the flower to the lantern in the crown',()=>{
      const run=up(),c=new Drifter(run)
      hollowTrunk(c);crownUp(c)
      expect([...flags(run)]).toEqual(expect.arrayContaining(['sawTrunk','rootDoor','paneNorth','windowWest','trunkWest','trunkEast','windowEast','crownDoor','trunkLight','westLight']))
      expect(run.journal.completed).toBe(3)
      expect(run.journal.checkpoint).toBe('light3')
      expect(run.falls).toBe(0)
      expect(run.coins).toBeGreaterThan(30)
      // About as long as the hall below it.
      expect(run.t).toBeGreaterThan(75)
   },20000)
   it('can be climbed with everybody awake',()=>{
      const run=up('light2',came,false),h=run.hero
      let lost=0,hearts=run.journal.hearts
      const c=new Drifter(run,o=>{
         const near=run.bombs.find(e=>e.hit<0&&e.p.distanceTo(h.p)<1.5&&e.mood!=='doze')
         if(run.trail.aim?.foe&&!run.trail.aim.foe.hard&&!run.trail.climb.borne)o.shoot=true
         if(near&&h.grounded&&h.immune<=0){o.jump=o.hold=true}
         run.step(o)
         if(run.journal.hearts<hearts)lost++
         hearts=run.journal.hearts
      })
      hollowTrunk(c);crownUp(c)
      expect(run.journal.completed).toBe(3)
      expect(lost).toBeLessThan(3)
   },20000)
   it('wakes beside each of its lamps with both feet on firm ground',()=>{
      for(const [id,list] of [['trunkLight',been],['westLight',[...been,'rootDoor','paneNorth','windowWest','westLight']],['light3',[...been,'rootDoor','paneNorth','windowWest','westLight','trunkWest','trunkEast','windowEast','crownDoor','light3']]] as const){
         const run=up(id,[...list]),h=run.hero
         if(id==='light3')run.journal.completed=3
         for(let i=0;i<80;i++)run.step(still())
         expect(h.grounded&&run.falls===0,id).toBe(true)
         expect(run.floor.haven(h.p,new V()),id).toBe(true)
         expect(h.p.distanceTo(run.book.get(id).at),id).toBeLessThan(2.6)
      }
   })
   it('goes on from every lamp, whatever has been done so far',()=>{
      const from=(checkpoint:string,list:string[],play:(c:Drifter,run:ReturnType<typeof up>)=>void)=>{
         const run=up(checkpoint,list),c=new Drifter(run),label=checkpoint+' with '+list.slice(been.length).join()
         c.wait(.6)
         expect(run.objective().hint,label).toBeTruthy()
         try{play(c,run)}catch(e){throw Error(label+': '+e)}
         expect(run.falls,label).toBe(0)
         expect(run.journal.completed,label).toBe(3)
      }
      const rest=(c:Drifter)=>{barkRoad(c);eastWindow(c);crownUp(c)}
      from('trunkLight',been,c=>{bottom(c);shelvesUp(c);weigh(c);rest(c)})
      from('trunkLight',[...been,'rootDoor'],c=>{shelvesUp(c);weigh(c);rest(c)})
      from('trunkLight',[...been,'rootDoor','paneNorth'],c=>{lift(c,spotOf(181,5.6,61.3),61.3);weigh(c);rest(c)})
      from('trunkLight',[...been,'rootDoor','paneNorth','windowWest'],c=>{lift(c,spotOf(322,6,69.95),69.95);rest(c)})
      // He went past the little pane, and only comes back for it now.
      from('trunkLight',[...been,'rootDoor','windowWest'],(c,run)=>{
         expect(run.trail.climb.goal).toBe(draught.tops[1])
         shelvesUp(c)
         expect(run.trail.climb.stage).toBe(3)
         c.go(...spotOf(176,6,61.3));lift(c,spotOf(322,6,69.95),69.95);rest(c)
      })
      const west=[...been,'rootDoor','paneNorth','windowWest','westLight']
      from('westLight',west,rest)
      from('westLight',[...west,'trunkWest'],rest)
      // Both bells have rung, and the game was closed before the door opened.
      from('westLight',[...west,'trunkWest','trunkEast'],(c,run)=>{c.until(()=>flags(run).has('crownDoor')&&!run.trail.climb.scene,14);rest(c)})
      from('westLight',[...west,'trunkWest','trunkEast','crownDoor'],rest)
      // Everything is open. Only the lantern is still dark.
      from('trunkLight',[...west,'trunkWest','trunkEast','crownDoor','windowEast'],(c,run)=>{ascend(c);const l=run.book.get('light3').at;c.go(l.x+.9,-l.z,.6).wait(.3)})
   },60000)
   it('says where to go next, in every corner of it',()=>{
      const order=['rootDoor','paneNorth','windowWest','trunkWest','trunkEast','windowEast','crownDoor']
      const spots:[string,V][]=[['floor',seat(60,6,floorY+.2)],['first',seat(70,6,54.75)],['walk',seat(190,5.8,61.35)],['perch',seat(291,5.7,64.95)],['sill',seat(325,6,70)],['west',inGap(gapOf.get('windowWest')!,0,10,69.97)],['fungus',off([263,72.72,1.85,1.35])],['east',inGap(gapOf.get('windowEast')!,0,10,71.17)],['loft',seat(180,6,79.45)],['foot',inGap(gapOf.get('rootDoor')!,0,13,46.75)]]
      for(let n=0;n<=order.length;n++)for(const [name,at] of spots){
         const run=up('trunkLight',[...been,...order.slice(0,n)]),label=name+' after '+(order[n-1]??'nothing')
         run.hero.set(at,0)
         const o=run.objective()
         expect(o.hint,label).toBeTruthy()
         expect(Number.isFinite(o.at.x+o.at.y+o.at.z),label).toBe(true)
         expect(o.at.distanceTo(at),label).toBeGreaterThan(.2)
      }
   })
   it('opens the brittle amber in the doorway with pebbles or with the shield, and not before the fourth knock',()=>{
      for(const shield of [false,true]){
         const run=up('trunkLight',[...been,'shield']),{climb}=run.trail,c=new Drifter(run),pane=gapOf.get('rootDoor')!
         run.enemies.length=0
         c.wait(.5).go(...gapAt('rootDoor',0,shield?9.6:7.4),.4)
         // One cannot squeeze past it first.
         for(let i=0;i<120*3;i++){const o=still(),to=inGap(pane,0,16,pane.y),d=Math.hypot(to.x-run.hero.p.x,to.z-run.hero.p.z);o.east=(to.x-run.hero.p.x)/d;o.north=-(to.z-run.hero.p.z)/d;o.dash=true;o.jump=i%50===0;run.step(o)}
         expect(gapSpot(pane,run.hero.p.x,-run.hero.p.z).out).toBeLessThan(climb.panes[0].depth-.3)
         c.wait(.6)
         for(let k=1;k<=4;k++){
            expect(flags(run).has('rootDoor')).toBe(false);expect(climb.panes[0].cracks).toBe(k-1)
            if(shield){const o=still();o.bonk=true;run.step(o);c.wait(.7)}
            else c.sling('rootDoor',inGap(pane,0,16,pane.y),()=>climb.panes[0].cracks>=k||flags(run).has('rootDoor')).wait(.4)
         }
         expect(flags(run).has('rootDoor'),shield?'shield':'pebbles').toBe(true)
      }
   })
   const eastward=()=>{
      const run=up('westLight',[...been,'rootDoor','paneNorth','windowWest','westLight','trunkWest','trunkEast'],false),[x,n]=gapAt('windowEast',0,8.9)
      run.hero.set(new V(x,run.floor.surface(x,-n,gapOf.get('windowEast')!.y+1),-n),0)
      return run
   }
   it('lets nothing but a horn through the thick amber',()=>{
      const run=eastward(),{climb}=run.trail,c=new Drifter(run)
      run.enemies.length=0
      c.wait(.5)
      for(let i=0;i<6;i++)climb.crack(climb.panes[3],false)
      for(let i=0;i<120*2;i++){const o=still();o.bonk=i%90===0;run.step(o)}
      expect(flags(run).has('windowEast')).toBe(false)
   })
   it('sends another beetle as long as the amber holds, and lets the last one lie in the sun',()=>{
      const run=eastward(),beetle=run.beetles[1]
      expect(beetle.def.breaks).toBe('windowEast')
      run.enemies.length=0;run.enemies.push(beetle)
      const c=new Drifter(run)
      // Both bells: the Crown Door takes its time, and everybody watches.
      beetle.hit=0
      c.wait(2.4).until(()=>!run.trail.scene,12)
      expect(beetle.hit).toBeGreaterThan(0)
      c.until(()=>beetle.hit<0,6)
      expect(flags(run).has('windowEast')).toBe(false)
      lure(c,1,gapOf.get('windowEast')!,gapAt('windowEast',0,8.7),gapAt('windowEast',-1.7,10.4))
      c.wait(9)
      expect(beetle.peace).toBe(true)
      expect(beetle.mood).toBe('bask')
      expect(beetle.p.distanceTo(beetle.def.sun!)).toBeLessThan(.6)
      // It is nobody's enemy now, however close he stands.
      const hearts=run.journal.hearts
      c.go(...gapAt('windowEast',.9,10.2),.5).wait(5)
      expect(run.journal.hearts).toBe(hearts)
   },15000)
   it('makes a drum of a beetle on its back',()=>{
      const run=up('trunkLight',been,false),beetle=run.beetles[0],h=run.hero
      run.enemies.length=0;run.enemies.push(beetle);beetle.p.copy(seat(60,4.6,floorY))
      beetle.flip(beetle.p.clone().add(new V(.5,0,0)))
      for(let i=0;i<120;i++)run.step(still())
      expect(beetle.mood).toBe('flipped')
      h.set(beetle.p.clone().add(new V(0,1.6,0)),0);h.grounded=false
      let high=0
      for(let i=0;i<120*1.2;i++){const o=still();o.hold=true;run.step(o);high=Math.max(high,h.p.y-beetle.p.y)}
      // Higher than two jumps carry him.
      expect(high).toBeGreaterThan(3.2)
      expect(run.journal.hearts).toBe(3)
      for(let i=0;i<120*(helpless+1);i++)run.step(still())
      expect(beetle.mood).not.toBe('flipped')
   })
   it('weighs the honey against him as often as he likes',()=>{
      const run=up('trunkLight',[...been,'rootDoor','paneNorth']),{scales:pan}=run.trail.climb,c=new Drifter(run),near=run.book.slabs.find(s=>s.id==='panNear')!
      c.wait(.6)
      lift(c,spotOf(181,5.6,61.3),61.3)
      c.go(...spotOf(209,5.8,61.3),.3)
      for(const [d,r,y] of brittle)c.leap(...spotOf(d,r,y))
      c.leap(...spotOf(286,6,64.9)).go(...spotOf(291,5.7,64.9),.3).leap(near.x,near.n,false)
      for(let k=0;k<3;k++){
         expect(near.y).toBeCloseTo(scales.y,1)
         c.sling('honey',pan.at,()=>pan.drop<.5).until(()=>pan.f>.99,6)
         expect(run.hero.p.y).toBeCloseTo(scales.y+scales.throw,1)
         // It stays up long enough to step off, and then sets him down again.
         const t=run.t
         c.until(()=>pan.f<.99,9)
         expect(run.t-t).toBeGreaterThan(2)
         c.until(()=>pan.f===0&&pan.ripe,14)
         expect(run.hero.grounded).toBe(true)
      }
      // From below, the window is out of reach.
      expect(shelfOf.get('sillWest')!.y-near.y).toBeGreaterThan(2.7)
   },20000)
   it('gives way under him on the brittle bark, and grows again',()=>{
      const run=up('trunkLight',[...been,'rootDoor']),h=run.hero,crumb=run.trail.climb.crumbs[1],[d,r,y]=brittle[1]
      h.set(seat(d,r,y+.02),0)
      let gone=-1
      for(let i=0;i<120*2&&gone<0;i++){run.step(still());if(crumb.slab.gone)gone=i/120}
      expect(gone).toBeGreaterThan(brink-.05)
      expect(gone).toBeLessThan(brink+.3)
      for(let i=0;i<120*(healed+3);i++)run.step(still())
      expect(crumb.slab.gone).toBe(false)
      // A fall in the shaft costs nothing: it ends on moss.
      expect(run.falls).toBe(0)
      expect(h.p.y).toBeLessThan(floorY+1)
   })
   it('catches whoever slips from the bark, and puts him back beside the slip',()=>{
      const run=up('westLight',[...been,'rootDoor','paneNorth','windowWest','westLight','trunkWest']),h=run.hero,c=new Drifter(run)
      c.wait(.5).go(...gapAt('windowWest',1.2,9.9),.4)
      const hearts=run.journal.hearts
      const safe=h.safe.clone()
      h.set(seat(300,12.6,71),0);h.safe.copy(safe)
      for(let i=0;i<120*9&&!run.spill;i++)run.step(still())
      expect(run.spill?.cloud).toBe(true)
      for(let i=0;i<120*4;i++)run.step(still())
      expect(run.journal.hearts).toBe(hearts-1)
      expect(h.grounded).toBe(true)
      expect(Math.abs(h.p.y-balconies[0].y)).toBeLessThan(.2)
   })
   it('puts everything where he can pick it up, and turns it towards him',()=>{
      const run=up('trunkLight',[...been,'rootDoor','paneNorth','windowWest','windowEast','trunkWest','trunkEast','crownDoor']),{floor,book}=run,contact=floor.contact!,lost:string[]=[],shut:string[]=[]
      for(let i=0;i<200;i++)run.step(still())
      for(const o of book.items){
         // What hangs in the wind is met on the way up.
         if(o.area!==2||reachOf(o.at.x,-o.at.z,Math.min(o.at.y,90))<draught.r+.5)continue
         let near=false
         for(let r=0;r<=1.2&&!near;r+=.4)for(let k=0;k<(r?8:1)&&!near;k++){
            const x=o.at.x+Math.sin(k*Math.PI/4)*r,z=o.at.z+Math.cos(k*Math.PI/4)*r
            for(const y of [floor.surface(x,z,o.at.y+.6),o.at.y-.5,o.at.y-1,o.at.y-1.6])
               if(o.at.y-y<2.2&&contact.penetration(new V(x,y+.03,z))<.06){near=true;break}
         }
         if(!near||contact.penetration(new V(o.at.x,o.at.y-.4,o.at.z))>.12||floor.surface(o.at.x,o.at.z,o.at.y+1.3)>o.at.y)lost.push(o.id)
      }
      expect(lost).toEqual([])
      for(const o of book.places)if(o.area===2&&(o.kind==='chest'||o.kind==='sign')){
         expect(o.angle,o.id).toBeTypeOf('number')
         const x=o.at.x+Math.sin(o.angle!)*1.1,z=o.at.z+Math.cos(o.angle!)*1.1,y=floor.surface(x,z,o.at.y+.5)
         if(Math.abs(y-o.at.y)>.45||contact.penetration(new V(x,y+.03,z))>.06)shut.push(o.id)
      }
      expect(shut).toEqual([])
   })
   it('hides two chests that can be reached',()=>{
      // One lies below the first ledge, the other under the roof.
      let run=up('trunkLight',[...been,'rootDoor']),c=new Drifter(run)
      c.wait(.6)
      const niche=run.book.get('nicheChest'),front=niche.at.clone().add(new V(Math.sin(niche.angle!)*1.05,0,Math.cos(niche.angle!)*1.05))
      lift(c,spotOf(80,6,54.7),54.7)
      c.go(...spotOf(91,6.4,54.7),.3).leap(...spotOf(134,8.2,50.6),false,true)
      c.go(front.x,-front.z,.35).interact().wait(.3)
      expect(flags(run).has('nicheChest')).toBe(true)
      expect(run.falls).toBe(0)
      run=up('trunkLight',[...been,'rootDoor','paneNorth','windowWest','windowEast']);c=new Drifter(run)
      c.wait(.6)
      const loft=run.book.get('loftChest'),at=loft.at.clone().add(new V(Math.sin(loft.angle!)*1.05,0,Math.cos(loft.angle!)*1.05))
      lift(c,spotOf(200,5.7,79.4),79.4)
      c.go(at.x,-at.z,.35).interact().wait(.3)
      expect(flags(run).has('loftChest')).toBe(true)
      expect(run.falls).toBe(0)
      expect(crown.y).toBeLessThan(aloft.y)
   },15000)
})
