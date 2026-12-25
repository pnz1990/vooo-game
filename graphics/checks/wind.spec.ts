import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {tick,type Orders} from '../cherry/game/run'
import {east,northEast,south,southEast,southWest,thicket} from '../cherry/stage/crown'
import {pillars,standOf,windRoad} from '../cherry/stage/canopy'
import {aloft} from '../cherry/stage/heartwood'
import {V,rng} from '../src/math'
import {fresh} from './orchard'
import {earned} from './wings'

// Whatever the wind allows, and what it must not. The riddles of the crown
// are only worth something if nobody can fly round them.
const up=(more:string[]=[],checkpoint='light3')=>fresh(checkpoint,3,[...earned,'trunkLight','westLight','light3',...more],4)
const still=()=>neutral() as Orders,at=(x:number,n:number,y:number)=>new V(x,y,-n)
const near=(b:typeof south,x:number,n:number)=>b.on(b.near(x,n).s),spot=(id:string)=>{const o=standOf.get(id)!;return at(o.x,o.n,o.y+.1)}
const highs=[near(southEast,17,-16.6),near(southEast,22,-21.4),near(southEast,27,-25.8),spot('window'),at(pillars[0].x,pillars[0].n,pillars[0].top),near(south,1,-14),near(south,-3,-30),spot('perch'),near(southWest,-16,-14.6),at(aloft.x+3,aloft.n-3,aloft.y+.1)]
const wheeled=['parasol','perchLight','wheel1','wheel2','wheel3','windRoad'],lit=[...wheeled,'eastLight']

describe('The wind in the crown',()=>{
   it('carries him three and a half times as far as he sinks, and no further',()=>{
      const run=up(['parasol','perchLight'],'perchLight'),h=run.hero
      // Far out in the open, with nothing in the way.
      for(const dash of [false,true]){
         run.trail.canopy.reset();h.set(at(0,-120,100),0);h.grounded=false;h.v.set(0,0,0)
         for(let i=0;i<120;i++){const o=still();o.north=-1;o.hold=true;o.jump=i===30;o.dash=dash;run.step(o)}
         const from=h.p.clone()
         for(let i=0;i<120*5;i++){const o=still();o.north=-1;o.hold=true;o.dash=dash;run.step(o)}
         const drop=from.y-h.p.y,way=h.p.z-from.z
         expect(run.trail.canopy.up).toBe(true)
         expect(way/drop).toBeLessThan(3.6)
         if(!dash)expect(way/drop).toBeGreaterThan(3)
         else expect(way/5).toBeGreaterThan(7.6)
      }
      run.trail.canopy.reset()
      h.set(at(aloft.x+2.6,aloft.n-4,aloft.y+.02),0);let high=0,second=false
      for(let i=0;i<120*3;i++){const o=still();o.hold=true;if(i===2)o.jump=true;else if(!second&&i>3&&h.v.y<.3){o.jump=true;second=true}run.step(o);high=Math.max(high,h.p.y-aloft.y)}
      expect(high).toBeLessThan(2.6)
   })
   it('never holds anybody in the air, and never in a corner',()=>{
      const r=rng(5),run=up([...lit,'dinnerBell','sawEye','watcher','barrow'],'eastLight'),h=run.hero,{canopy:q}=run.trail,slow:string[]=[],stuck:string[]=[]
      const from=[...highs,spot('dock'),spot('lookout'),spot('hollyhock'),near(east,30,-8.3),near(northEast,24,16.6),at(34.7,18.5,121.6),at(35,-20,118),at(-20,10,118),at(10,30,112),at(-40,-10,110)]
      for(let k=0;k<90;k++){
         run.trail.reset();run.spill=undefined;run.down=0;run.journal.hearts=3
         const a=from[k%from.length];h.set(a.clone(),0);h.immune=9;h.grounded=false
         // He makes up his mind once, and sticks to it. Only the wind lifts.
         const d=r(0,Math.PI*2);let up=0,since=0
         for(let i=0;i<30/tick;i++){
            const o=still();o.east=Math.sin(d);o.north=Math.cos(d);o.hold=true
            if(h.grounded?i<200&&i%40===0:h.v.y<.4&&!q.up)o.jump=true
            const y=h.p.y;run.step(o)
            if(run.spill||run.down)break
            // Put back on the last ground, or on any ground at all: that is not hanging.
            if(i>60&&h.p.distanceTo(a)<.02)break
            up=h.grounded||q.pillar||q.blown>.1||h.v.y>1?0:up+(h.p.y>y-.0045?tick:-up)
            if(up>1.2&&!h.grounded){slow.push('hangs at '+h.p.toArray().map(v=>v.toFixed(1))+' thicket '+thicket(h.p.x,-h.p.z,h.p.y+.8).toFixed(2)+(run.trail.busy?' busy':'')+' '+(run.trail.prize?.id??'')+' tick '+i+' trial '+k+' up '+q.up+' stun '+h.stun+' v '+h.v.toArray().map(v=>v.toFixed(1))+' d '+d.toFixed(2));break}
            since=h.grounded?since+tick:0
            if(since>1.5)break
         }
         if(!h.grounded||run.spill||run.down)continue
         // From wherever he has come down, some way leads on.
         const p=h.p.clone();let far=0
         for(let e=0;e<8&&far<.8;e++){h.set(p.clone(),0);for(let i=0;i<70;i++){const o=still();o.east=Math.sin(e*Math.PI/4);o.north=Math.cos(e*Math.PI/4);o.hold=true;o.jump=i===1||i===40;run.step(o)}far=Math.max(far,Math.hypot(h.p.x-p.x,h.p.z-p.z))}
         if(far<.8)stuck.push(p.toArray().map(v=>v.toFixed(1)).join())
      }
      expect(slow).toEqual([])
      expect(stuck).toEqual([])
   },60000)
   it('blows only where it has been woken',()=>{
      const o=pillars[1],w=windRoad.getPointAt(.4)
      for(const [flags,lifted] of [[wheeled,false],[lit,true]] as const){
         const run=up([...flags],'perchLight'),h=run.hero
         h.set(at(o.x,o.n,o.foot+.05),0)
         for(let i=0;i<120*3;i++)run.step(still())
         expect(h.p.y>o.foot+8,flags.join()).toBe(lifted)
      }
      for(const [flags,carried] of [[['parasol','perchLight'],false],[wheeled,true]] as const){
         const run=up([...flags],'perchLight'),h=run.hero
         h.set(w.clone(),0);h.grounded=false
         for(let i=0;i<120*2;i++){const q=still();q.hold=true;q.jump=i===2;run.step(q)}
         expect(Math.hypot(h.p.x-w.x,h.p.z-w.z)>12,flags.join()).toBe(carried)
      }
   })
   it('waits in a flower on every isle, and the way back from each leads to the tree',()=>{
      const bad:string[]=[]
      // The one below the terraces only wakes with the fourth lantern, and the
      // one beside the court when the king has his tune back.
      for(const o of pillars.filter(o=>o.id!=='skyWell'&&o.id!=='courtWell')){
         const run=up([...lit],'perchLight'),h=run.hero
         // Into it on foot, from most sides at least.
         let ways=0
         for(let e=0;e<8;e++){
            const a=e*Math.PI/4,x=o.x+Math.sin(a)*2.5,n=o.n+Math.cos(a)*2.5,y=run.floor.surface(x,-n,o.foot+.9)
            if(Math.abs(y-o.foot)>.9)continue
            run.trail.canopy.reset();h.set(at(x,n,y+.02),0)
            for(let i=0;i<130&&Math.hypot(h.p.x-o.x,-h.p.z-o.n)>.7;i++){const q=still();q.east=-Math.sin(a);q.north=-Math.cos(a);run.step(q)}
            if(Math.hypot(h.p.x-o.x,-h.p.z-o.n)<1)ways++
         }
         if(ways<(o.id==='lookoutWell'?2:5))bad.push(o.id+': only '+ways+' ways in')
         run.trail.canopy.reset();h.set(at(o.x,o.n,o.foot+.05),0)
         let high=0;for(let i=0;i<120*14;i++){run.step(still());high=Math.max(high,h.p.y)}
         if(high<o.top-2.6)bad.push(o.id+': lifts to '+high.toFixed(1)+' of '+o.top)
         if(o.foot>80||Math.hypot(o.x,o.n)<36)continue
         // And home, with nothing but the parasol.
         for(let i=0;i<120*40&&!h.grounded&&!run.spill;i++){const q=still(),l=Math.hypot(h.p.x,h.p.z);q.hold=true;q.jump=!run.trail.canopy.up&&i%20===0;if(l>16){q.east=-h.p.x/l;q.north=h.p.z/l}run.step(q)}
         if(!h.grounded||run.falls||Math.hypot(h.p.x,h.p.z)>38)bad.push(o.id+': comes down at '+h.p.toArray().map(v=>v.toFixed(1)))
      }
      expect(bad).toEqual([])
   },20000)
   it('takes a heart for a fall until he has the parasol, and lets him fly after that',()=>{
      const edge=south.on(south.near(-.8,-23.9).s,0)
      let run=up([],'light3'),h=run.hero
      h.set(edge.clone(),0);for(let i=0;i<60;i++)run.step(still())
      for(let i=0;i<120*3;i++){const o=still();o.east=1;run.step(o);if(run.spill)break}
      for(let i=0;i<120*4&&!run.spill;i++)run.step(still())
      expect(run.spill).toBeTruthy()
      for(let i=0;i<120*4;i++)run.step(still())
      expect(run.journal.hearts).toBe(2);expect(run.falls).toBe(1)
      expect(h.grounded).toBe(true);expect(h.p.y).toBeGreaterThan(94)
      // With it, the way down is a way like any other, even at the last moment.
      run=up(['parasol','perchLight'],'perchLight');h=run.hero
      h.set(edge.clone(),0);for(let i=0;i<60;i++)run.step(still())
      for(let i=0;i<120*16&&!(h.grounded&&h.p.y<60);i++){const o=still();o.east=h.p.y>93?1:0;o.jump=h.p.y<52&&!run.trail.canopy.up&&i%8===0;o.hold=h.p.y<52;run.step(o)}
      expect(run.falls).toBe(0);expect(run.journal.hearts).toBe(3)
      expect(h.grounded).toBe(true);expect(h.p.y).toBeGreaterThan(43);expect(h.p.y).toBeLessThan(48)
      // Beside the isles there is only cloud, as ever.
      h.p.copy(at(0,-125,70));h.last.copy(h.p);h.v.set(0,0,0);h.grounded=false
      for(let i=0;i<120*9&&!run.spill;i++)run.step(still())
      expect(run.spill).toBeTruthy()
      for(let i=0;i<120*4;i++)run.step(still())
      expect(run.journal.hearts).toBe(2);expect(h.grounded).toBe(true)
   })
   it('turns him round far out over the clouds',()=>{
      const run=up(['parasol','perchLight'],'perchLight'),h=run.hero
      for(const [e,n] of [[-1,0],[0,-1],[-.7,.7],[1,-.2]] as const){
         run.trail.canopy.reset();h.set(at(0,-60,132),0);h.grounded=false
         let far=0
         for(let i=0;i<120*40&&h.p.y>60;i++){const o=still();o.east=e;o.north=n;o.hold=true;o.jump=i===3||!run.trail.canopy.up&&i%20===0;run.step(o);far=Math.max(far,Math.hypot(h.p.x,-h.p.z+60))}
         expect(far).toBeLessThan(230)
      }
   })
})
