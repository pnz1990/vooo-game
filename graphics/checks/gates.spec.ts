import * as T from 'three'
import {describe,expect,it} from 'vitest'
import {V} from '../src/math'
import type {Run} from '../volcano/game/run'
import {fence} from '../volcano/game/trio'
import {relief} from '../volcano/stage/mountain'
import {Climber,crater,halls,mine,shoulder,slopes} from './climber'
import {fresh,works} from './peak'

const order=(heading:number,jump=false,hold=false)=>({east:Math.sin(heading),north:Math.cos(heading),dash:true,soft:false,jump,hold,interact:false,guard:false,bonk:false})
// Runs and double jumps from one spot, turning in the air to feel for a gap.
function charge(run:Run,from:V,headings:number[],turns:number[],past:(p:V)=>boolean){
   const h=run.hero
   for(const a of headings)for(const turn of [undefined,...turns]){
      h.set(from);h.immune=9
      run.spill=undefined;run.down=0;run.journal.hearts=3
      let second=false,air=0
      for(let i=0;i<(turn===undefined?66:230)&&!run.spill;i++){
         const leap=turn!==undefined&&i===14&&h.grounded,again=turn!==undefined&&!second&&!h.grounded&&++air>16&&h.v.y<.4
         if(again)second=true
         run.step(order(second?a+turn!:a,leap||again,true))
         if(past(h.p))return `${from.toArray().map(v=>v.toFixed(1))} heading ${a.toFixed(2)} turning ${turn} reached ${h.p.toArray().map(v=>v.toFixed(1))}`
         if(i>20&&h.grounded&&turn!==undefined)break
      }
   }
}
const closed:Record<string,()=>Run>={
   smelter:()=>fresh(undefined,0,['west']),
   crucible:()=>fresh('light3',3,['smelter','seal1','seal2']),
   songGate:()=>fresh('light5',5,['smelter','crucible','tablet','ember'])
}
describe('What the mountain keeps shut',()=>{
   it.each(Object.keys(closed))('%s holds from every spot in front of it',id=>{
      const run=closed[id](),{at,angle=0}=run.book.get(id),front=new V(Math.sin(angle),0,Math.cos(angle)),side=new V(front.z,0,-front.x)
      const heading=Math.atan2(-front.x,front.z),ahead=(p:V)=>(p.x-at.x)*front.x+(p.z-at.z)*front.z
      let spots=0
      for(let d=.5;d<4.4;d+=.9)for(let w=-2.55;w<=2.56;w+=.85){
         const p=at.clone().addScaledVector(front,d).addScaledVector(side,w)
         p.y=run.floor.surface(p.x,p.z,at.y+1.3)
         if(Math.abs(p.y-at.y)>1.1||run.floor.contact!.penetration(p)>.02)continue
         spots++
         // The rim runs on past the song gate. What counts there is the ring.
         const past=(q:V)=>id==='songGate'?Math.hypot(q.x,q.z+100)<fence-.05:ahead(q)<-.55
         expect(charge(run,p,[-1.3,-.65,0,.65,1.3].map(a=>heading+a),[0,1.4,-1.4],past),id).toBeUndefined()
      }
      expect(spots).toBeGreaterThan(14)
      expect(run.trail.unlocked(run.book.get(id))).toBe(false)
   },40000)
   it.each(['smelter','crucible'])('%s is set between walls, with no daylight at either end',id=>{
      const {at,angle=0}=fresh().book.get(id)
      for(const s of [-1,1]){
         // His best double jump is 2.49 m.
         const x=at.x+Math.cos(angle)*3.1*s,z=at.z-Math.sin(angle)*3.1*s
         expect(relief(x,-z),`${id} side ${s}`).toBeGreaterThan(at.y+2.9)
      }
   })
   it('never lets a lantern be lit from the wrong side of a gate',()=>{
      const {places}=fresh().book
      for(const g of places)if(g.kind==='gate')for(const l of places)if(l.kind==='lantern'&&l.area>=g.area&&g.needs){
         const {angle=0}=g,reach=(g.at.x-l.at.x)*Math.sin(angle)+(g.at.z-l.at.z)*Math.cos(angle)
         if(g.at.distanceTo(l.at)<6)expect(reach,`${l.id} behind ${g.id}`).toBeGreaterThan(2.41)
      }
   })
   it('burns whoever tries to jump the moat, all the way round, until the song is played',()=>{
      const run=closed.songGate(),r=(p:V)=>Math.hypot(p.x,p.z+100)
      for(let a=0;a<360;a+=6){
         const t=a*Math.PI/180,p=new V(Math.sin(t)*15.4,0,-100+Math.cos(t)*15.4)
         p.y=run.floor.surface(p.x,p.z,33)
         if(run.floor.contact!.penetration(p)>.02)continue
         expect(charge(run,p,[-.5,0,.5].map(k=>Math.atan2(-Math.sin(t),Math.cos(t))+k),[0,.8],q=>r(q)<fence-.05)).toBeUndefined()
      }
      const h=run.hero
      h.set(new V(0,run.floor.surface(0,-85,33),-85));h.immune=0;run.journal.hearts=3
      for(let i=0;i<60;i++)run.step(order(0))
      expect(run.journal.hearts).toBe(2)
      expect(run.message).toContain('Too hot')
      // The song calms it. The same jump now lands him among the Triplets.
      run.journal.flags.add('songGate')
      h.set(new V(0,run.floor.surface(0,-85,33),-85));h.immune=9
      for(let i=0;i<200&&(i<30||!h.grounded);i++)run.step(order(0,i===14||i===48,true))
      expect(r(h.p)).toBeLessThan(10.3)
   })
   it('lets a player who is already past a gate walk back through it',()=>{
      const run=fresh('light4',4)
      expect(run.trail.unlocked(run.book.get('crucible'))).toBe(true)
      expect(run.trail.unlocked(run.book.get('smelter'))).toBe(true)
      expect(run.trail.unlocked(run.book.get('songGate'))).toBe(false)
      expect(fresh('light3',3).trail.unlocked(run.book.get('crucible'))).toBe(false)
   })
})
it('turns every chest, sign and gate to face whoever comes up the road',()=>{
   // Walk the whole road once, and remember where each thing is first seen.
   const seen=new Map<string,V>(),run=fresh(),eye=new V(),ray=new V()
   let tick=0
   const c=new Climber(run,o=>{
      run.step(o)
      if(++tick%12||run.trail.ride)return
      for(const [o] of works.props)if(['chest','sign','gate','tablet'].includes(o.kind)&&!seen.has(o.id)){
         const p=run.hero.p,d=Math.hypot(p.x-o.at.x,p.z-o.at.z)
         if(d>8.5||d<1.2||Math.abs(p.y-o.at.y)>3)continue
         eye.copy(p).y+=1.2
         ray.copy(o.at).setY(o.at.y+.9).sub(eye)
         const far=ray.length()
         if(!run.floor.rock?.hit(eye,ray.normalize(),far-.9))seen.set(o.id,p.clone())
      }
   })
   c.explore=true
   for(const part of [slopes,halls,shoulder,mine,crater])part(c)
   // The side that carries the latch, the arrow, the lamps or the notes.
   const faces:Record<string,string>={chest:'Cedar lid',sign:'Waymark',gate:'Seal lamp',songGate:'Nine embers',tablet:'The island’s memory'}
   const wrong:string[]=[]
   for(const [o,prop] of works.props){
      const name=faces[o.id]??faces[o.kind]
      if(!name||o.id==='tablet')continue
      const turned=prop.rotation.y,box=new T.Box3()
      prop.rotation.y=0;prop.updateWorldMatrix(true,true)
      prop.traverse(m=>{if(m.name===name)box.expandByObject(m)})
      const front=box.getCenter(new V()).sub(prop.position).setX(0).setY(0).normalize().applyAxisAngle(new V(0,1,0),turned)
      prop.rotation.y=turned;prop.updateWorldMatrix(true,true)
      const from=seen.get(o.id)
      expect(from,o.id+' is never seen from the road').toBeDefined()
      const angle=front.angleTo(from!.clone().sub(o.at).setY(0))*180/Math.PI
      if(!(angle<78))wrong.push(`${o.id} is ${angle.toFixed(0)}° away`)
   }
   expect(wrong).toEqual([])
},30000)
