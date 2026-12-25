import {describe,expect,it,vi} from 'vitest'
import {PerspectiveCamera} from 'three'
import {neutral} from '../src/gameplay/player'
import {Chase} from '../cherry/actors/chase'
import {Journal,logKey,replayKey} from '../cherry/game/journal'
import type {Orders} from '../cherry/game/run'
import {isles} from '../cherry/stage/isles'
import {V,rng} from '../src/math'
import {Drifter} from './drifter'
import {fresh} from './orchard'

const still=()=>neutral() as Orders
describe('A sky without a floor',()=>{
   it('never leaves him hanging, however he is pushed into the rock',()=>{
      const r=rng(4),spots:[string,number,number][]=[['lamp',-66,-74],['root',-20,-72],['root',-25,-80],['meadow',6,-88],['mill',62,-72],['pond',36,-38],['pond',47,-40],['perch',52,-30]]
      for(let k=0;k<48;k++){
         const [,x,n]=spots[k%spots.length],run=fresh('pondLight',0,['sling','cloudBell','pondBell','highBell','orchardGate']),h=run.hero
         h.set(new V(x,run.floor.surface(x,-n),-n),0)
         const was=h.p.clone()
         let a=r(-3,3),hung=0
         for(let i=0;i<120*10;i++){
            if(i%45===0)a+=r(-.9,.9)
            run.step({...still(),east:Math.sin(a),north:Math.cos(a),dash:true,jump:i%62===0||i%62===34,hold:i%62<56})
            run.journal.hearts=3
            hung=!h.grounded&&!run.trail.ride&&!run.spill&&h.p.distanceTo(was)<1e-4?hung+1:0
            expect(hung,`hangs at ${h.p.toArray().map(v=>v.toFixed(2))}`).toBeLessThan(130)
            was.copy(h.p)
         }
      }
   },60000)
   it('brings everybody back to firm ground after a fall, for one heart',()=>{
      const r=rng(8)
      for(const o of isles.filter(o=>['first','lamp','root','meadow','slab','mill','pond','perch'].includes(o.id)))for(let k=0;k<8;k++){
         const run=fresh('pondLight',0,['sling','cloudBell','pondBell','highBell']),h=run.hero,a=k*Math.PI/4+r(-.3,.3)
         h.set(new V(o.x,run.floor.surface(o.x,-o.n,o.y+4),-o.n),0)
         for(let i=0;i<120*16&&!run.spill;i++)run.step({...still(),east:Math.sin(a),north:Math.cos(a),jump:i%80===0&&i>0,hold:true})
         if(!run.spill)continue
         expect(run.journal.hearts).toBe(2)
         for(let i=0;i<120*2.5;i++)run.step(still())
         expect(run.spill).toBeUndefined()
         expect(h.grounded,`${o.id} at ${h.p.toArray().map(v=>v.toFixed(1))}`).toBe(true)
         expect(run.falls).toBe(1)
      }
   },30000)
   it('wakes beside every lantern with both feet on the ground',()=>{
      for(const id of ['home','lampLight','millLight','pondLight','light1']){
         const run=fresh(id,id==='light1'?1:0,['sling','cloudBell'])
         for(let i=0;i<80;i++)run.step(still())
         expect(run.hero.grounded,id).toBe(true)
         expect(run.falls).toBe(0)
      }
   })
   it('leads over the rope bridge by holding forward alone',()=>{
      const run=fresh('lampLight',0),h=run.hero,camera=new PerspectiveCamera(49,1.78,.045,1850),lens=new Chase(camera,run)
      const start=run.floor.book.get('east').at
      h.set(new V(start.x-3,run.floor.surface(start.x-3,start.z+1.6),start.z+1.6),Math.PI/2)
      vi.stubGlobal('matchMedia',()=>({matches:false}))
      try{lens.reset(true)}finally{vi.unstubAllGlobals()}
      let centred=true
      for(let i=0;i<900&&!run.spill&&h.p.x< -29;i++){
         lens.steer(1/60,1,0)
         const o={...still(),east:Math.sin(lens.angle),north:Math.cos(lens.angle)}
         run.step(o);run.step({...o});lens.render(1/60)
         const q=h.p.clone().setY(h.p.y+.812).project(camera)
         if(Math.abs(q.x)>.66||Math.abs(q.y)>.7)centred=false
      }
      expect(run.falls).toBe(0)
      expect(h.p.x).toBeGreaterThan(-29.1)
      expect(centred).toBe(true)
   })
   it('keeps an old journey and the replay in independent slots',()=>{
      const slots=new Map<string,string>()
      vi.stubGlobal('localStorage',{getItem:(k:string)=>slots.get(k)??null,setItem:(k:string,v:string)=>slots.set(k,v)})
      try{
         const saved=new Journal({version:1,completed:1,checkpoint:'light1',flags:['sling','cloudBell','pondBell','highBell']})
         saved.save()
         const before=slots.get(logKey)
         const replay=Journal.read(true)
         expect(replay.flags.has('sling')).toBe(false)
         replay.checkpoint='lampLight';replay.save()
         expect(slots.get(replayKey)).toBeDefined()
         expect(slots.get(logKey)).toBe(before)
         expect(Journal.read().checkpoint).toBe('light1')
         expect(Journal.read().flags.has('sling')).toBe(true)
      }finally{vi.unstubAllGlobals()}
   })
   it('leaves the leaf where whoever steps off can still use it',()=>{
      const run=fresh('pondLight',0,['sling','cloudBell','pondBell','highBell','leaf']),{trail,hero:h}=run
      trail.leafAt=0
      const c=new Drifter(run)
      c.go(42,-51).go(34.6,-40.6,.5).go(29.4,-43.2,.4).leap(trail.leaf.x,trail.leaf.n,false)
      c.until(()=>trail.leafAt>trail.leaf.road!.length-.05,20).go(9.4,-39.4,.5)
      // Back again, without a jump over the void first.
      c.until(()=>Math.abs(trail.leafSpeed)<.01,8).leap(trail.leaf.x,trail.leaf.n,false).until(()=>trail.leafAt<.05,24)
      expect(h.grounded).toBe(true)
   })
})
