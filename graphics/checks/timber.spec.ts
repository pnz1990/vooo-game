import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {neutral} from '../src/gameplay/player'
import {Chase} from '../cherry/actors/chase'
import type {Orders} from '../cherry/game/run'
import {aloft,balconies,bark,boards,brackets,core,floorY,gapOf,gapSpot,inGap,off,plates,reachOf,seat,vine,wayOf} from '../cherry/stage/heartwood'
import {V,rng} from '../src/math'
import {Drifter} from './drifter'
import {fresh} from './orchard'
import {crownUp,hollowTrunk} from './petals'

const been=['sling','cloudBell','pondBell','highBell','orchardGate','sawGate','sawHollows','sealLight','sealGlow','bloom','caps','farLight','beachLight','light2','sawTrunk','trunkLight']
const all=[...been,'rootDoor','paneNorth','windowWest','westLight','trunkWest','trunkEast','windowEast','crownDoor']
const up=(checkpoint:string,flags:string[],done=2)=>fresh(checkpoint,done,flags,3)
const still=()=>neutral() as Orders
const label=(p:V)=>p.toArray().map(v=>v.toFixed(2)).join(' ')

describe('The wood of the great tree',()=>{
   const spots:[string,V][]=[
      ['floor',seat(20,6,floorY+.3)],['door',inGap(gapOf.get('rootDoor')!,0,12.5,46.9)],['stair',inGap(gapOf.get('rootDoor')!,.3,16.5,46.9)],['first',seat(70,6.2,54.75)],['niche',seat(138,8.2,50.7)],['walk',seat(190,5.8,61.4)],['perch',seat(290,5.8,65)],['sillWest',seat(325,6.2,70)],['sillEast',seat(38,6.2,71.2)],['loft',seat(170,6.2,79.5)],
      ['west',inGap(balconies[0].gap,.4,9.8,70)],['east',inGap(balconies[1].gap,.4,9.9,71.2)],['fungus',off([263,72.75,1.85,1.35])],['nest',off([201.5,71.8,2.05,1.45])],['vine',vine.road.at(6).setY(vine.road.at(6).y+.05)],['deck',new V(aloft.x-1.2,aloft.y+.03,4.2)],
      ...brackets.map(([d,r,y],i)=>['bracket'+i,seat(d,r,y+.05)] as [string,V]),...boards.map((o,i)=>['board'+i,seat(o.deg,bark(o.deg,o.y)+.9,o.y+.05)] as [string,V]),...plates.map((o,i)=>['plate'+i,off([o[0],o[1]+.05,o[2],o[3]])] as [string,V])
   ]
   it('holds together, however he is pushed about in it',()=>{
      const r=rng(31),run=up('trunkLight',all),h=run.hero,rock=run.floor.contact!.world,a=new V(),way=new V(),was=new V()
      for(let k=0;k<54;k++){
         const [name,at]=spots[k%spots.length]
         run.trail.reset();run.spill=undefined;run.down=0;run.journal.hearts=3
         h.set(new V(at.x,run.floor.surface(at.x,at.z,at.y+.5),at.z),0);h.safe.copy(h.p);was.copy(h.p)
         let angle=r(-3,3),hung=0
         for(let i=0;i<120*8;i++){
            if(i%45===0)angle+=r(-.9,.9)
            run.step({...still(),east:Math.sin(angle),north:Math.cos(angle),dash:true,jump:i%62===0||i%62===34,hold:i%62<56})
            run.journal.hearts=3
            const p=h.p,d=p.distanceTo(was),busy=run.trail.busy||!!run.spill
            hung=!h.grounded&&!busy&&d<1e-4?hung+1:0
            expect(hung,`${name}: hangs at ${label(p)}`).toBeLessThan(130)
            if(!busy&&d>1e-4&&d<.6){
               // His spine never slips through a skin of wood.
               a.copy(was).y+=.73;way.subVectors(p,was).multiplyScalar(1/d)
               const hit=rock.hit(a,way,d)
               expect(!!hit&&hit.distance<d-1e-6,`${name}: through the wood at ${label(p)}`).toBe(false)
               // And he is never inside it.
               const q=reachOf(p.x,-p.z,p.y),deg=wayOf(p.x,-p.z,p.y)
               if(p.y>50&&p.y<84&&q>core(deg,p.y)+.35&&q<bark(deg,p.y)-.45)expect(Math.min(...[...gapOf.values()].map(o=>Math.abs(gapSpot(o,p.x,-p.z).side)-o.half)),`${name}: in the wood at ${label(p)}`).toBeLessThan(.6)
            }
            was.copy(p)
         }
      }
   },60000)
   it('gives a good view from every ledge, and never one through a wall',()=>{
      const run=up('trunkLight',all),h=run.hero,rock=run.floor.contact!.world,lens=new T.PerspectiveCamera(49,16/9),c=new Chase(lens,run)
      const poor:string[]=[]
      let seen=0
      for(const mode of ['auto','manual'] as const)for(const [name,at] of spots)for(let k=0;k<(mode==='auto'?3:8);k++){
         const heading=k*Math.PI*2/(mode==='auto'?3:8)
         h.set(new V(at.x,run.floor.surface(at.x,at.z,at.y+.5),at.z),Math.PI-heading);h.grounded=true
         c.mode=mode;c.reset();c.heading=heading;(c as unknown as {bearing:number}).bearing=heading
         for(let i=0;i<150;i++){run.t+=1/60;c.steer(1/60,0,0);c.render(1/60)}
         const eye=lens.position,to=new V(h.p.x,h.p.y+.95,h.p.z).sub(eye),far=to.length()
         seen++
         if(rock.hit(eye,to.normalize(),far-.35)||far<1.25)poor.push(`${mode} ${name} ${k} ${far.toFixed(1)}`)
      }
      // Whoever turns the lens into a wall himself gets it close.
      expect(poor.length/seen,poor.join('; ')).toBeLessThan(.12)
      expect(poor.filter(o=>o.startsWith('auto')),'the automatic one').toEqual([])
   },60000)
   it('follows him all the way up, and is hardly ever behind something',()=>{
      const run=fresh('light2',2,been.slice(0,14),3),h=run.hero,rock=run.floor.contact!.world,lens=new T.PerspectiveCamera(49,16/9),c=new Chase(lens,run),held=c as unknown as {rest:number},dt=1/120
      run.enemies.push(...run.beetles)
      c.mode='auto'
      const poor:string[]=[],to=new V()
      let frames=0,streak=0,longest=0,hidden=0
      const bot=new Drifter(run,o=>{
         const l=Math.hypot(o.east,o.north)
         if(l>.3&&!run.trail.busy){
            // Somebody who looks where he runs, but not all of the time.
            const f=(o.north*Math.cos(c.angle)+o.east*Math.sin(c.angle))/l,q=(o.east*Math.cos(c.angle)-o.north*Math.sin(c.angle))/l
            if(c.tower<.05&&held.rest<=run.t+.01&&(Math.abs(q)>.5||f<0)){const d=Math.atan2(q,f);c.rotate(Math.sign(d)*Math.min(Math.abs(d),1.9*dt),0);held.rest=run.t}
            c.steer(dt,f,q)
         }
         run.step(o)
         if(run.trail.guide){if(!run.trail.ride)c.point(run.trail.guide,run.trail.aside);run.trail.guide=undefined;run.trail.aside=0}
         c.render(dt)
         if(!run.trail.climb.here||run.trail.scene||run.spill)return
         frames++
         const shut=[.8,1.25].every(y=>{to.set(h.p.x,h.p.y+y,h.p.z).sub(lens.position);const far=to.length();return !!rock.hit(lens.position,to.normalize(),far-.3,true)}),near=lens.position.distanceTo(to.set(h.p.x,h.p.y+.9,h.p.z))<1.15
         if(shut||near){hidden++;streak++;if(streak===12)poor.push(`${run.t.toFixed(1)} ${run.trail.climb.where()} ${near?'close':'shut'}`);longest=Math.max(longest,streak)}else streak=0
      })
      hollowTrunk(bot);crownUp(bot)
      expect(frames*dt).toBeGreaterThan(50)
      expect(longest*dt,poor.join('; ')).toBeLessThan(.4)
      expect(hidden/frames,poor.join('; ')).toBeLessThan(.015)
   },30000)
})
