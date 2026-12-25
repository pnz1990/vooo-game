import * as T from 'three'
import {V,clamp,damp,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Solids} from '../../src/gameplay/solids'
import {Beetles} from '../actors/beetles'
import type {Run} from '../game/run'
import {axisAt} from '../stage/bole'
import {bark,core,crown,floorY,gaps,seat,wayOf} from '../stage/heartwood'
import {shelfBark,shelfTrunk} from '../stage/shelves'
import {plugs,type Pieces} from './amber'
import {breathing,rays} from './breath'
import {Flakes} from './flakes'
import {beams,heartBox} from './heartglow'
import type {Heaven} from './heaven'
import {crownDoor} from './lid'
import {fungus,fungusPaint,type Caps} from './marvels'
import type {Realm} from './realm'
import {Balances} from './scales'
import {sheer} from '../../src/render/shy'

// The wonders of the Hollow Trunk: the wind, what holds it back, and what it
// moves. Every pane of amber that breaks lets in the day, and lamp after lamp
// goes on as the wind reaches it.
const honeycap:Caps={core:0xa8693f,band:0xe8b878,old:0x7a4a3c,edge:0xfff0d6,gill:0xffd59a,pit:0xb98254},rosy:Caps={core:0xa35a4c,band:0xe6a384,old:0x6f4046,edge:0xfff0e2,gill:0xffe0c8,pit:0xb98a78}
const a0=new V()
export class Wonders{
   // In the trunk, on its bark, and whoever may go from one to the other.
   readonly inside=new T.Group()
   readonly outside=new T.Group()
   readonly beetles:Beetles
   private wind:ReturnType<typeof breathing>
   private panes:Pieces
   private lid:ReturnType<typeof crownDoor>
   private balances:Balances
   private brittle:Flakes
   private loose:Flakes
   private crack:number[]=[0,0,0,0]
   private gleam={value:.4}
   private lift=0
   constructor(readonly g:Heaven,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,{climb}=run.trail,inner=(s:{x:number;n:number;y:number})=>s.y<71&&Math.hypot(s.x-axisAt(s.y)[0],s.n-axisAt(s.y)[1])<core(wayOf(s.x,s.n,s.y),s.y)
      this.inside.name='Wonders';this.outside.name='Wonders outside'
      this.wind=breathing(u)
      this.panes=plugs(u,gaps)
      this.lid=crownDoor(u)
      this.balances=new Balances(u,climb.scales)
      const [a,b]=[true,false].map(k=>climb.crumbs.filter(c=>inner(c.slab)===k))
      this.brittle=new Flakes(u,a,true);this.loose=new Flakes(u,b,false)
      const caps=new Draft(),ledge=new Draft(),small=(d:number,r:number,y:number,w:number,seed:number)=>{const at=seat(d,r,y);fungus(caps,{at,out:seat(0,0,y).sub(at).setY(0).normalize(),reach:core(d,y)-r+.4,w,seed},w*.5,honeycap)}
      for(const g of shelfTrunk)fungus(caps,g,g.w*.5,honeycap)
      for(const [d,y,w] of [[103,55.3,.5],[118,57.2,.42],[123,55.9,.36],[139,59.4,.44],[143,57.6,.55],[157,59.2,.46],[126,59.7,.32],[137,56.6,.4]] as const)small(d,core(d,y)-w*.75,y,w,d)
      fungus(ledge,shelfBark,.9,rosy)
      for(const [e,y,w] of [[256.5,71.7,.6],[269,73.6,.7],[258,73.8,.45],[266.5,71.2,.8]] as const){const at=seat(e,bark(e,y)+w*.55,y);fungus(ledge,{at,out:at.clone().sub(seat(0,0,y)).setY(0).normalize(),reach:w*.55+.5,w,seed:e},w*.5,rosy)}
      this.inside.add(this.wind.root,rays(u),...this.panes.inner,this.panes.frame,...this.panes.shards,this.lid.root,this.balances.root,this.brittle.root,caps.mesh(fungusPaint(u,this.gleam,'1.',sheer),'Bracket fungus in the trunk'))
      this.outside.add(...this.panes.outer,this.loose.root,ledge.mesh(fungusPaint(u,{value:.1},'1.',sheer),'Bracket fungus on the bark'))
      // As long as a window is closed, the lens stays on this side of its amber.
      gaps.forEach((_,i)=>{
         const pane=new Solids(new T.Group())
         for(const m of [this.panes.inner[i],this.panes.outer[i]])pane.add(new T.Mesh(m.geometry))
         run.floor.screens.push((from,ray,far)=>climb.panes[i].burst<0?pane.arm(from,ray,far):far)
      })
      this.inside.traverse(o=>{o.userData.noShade=o.userData.noClip=true})
      this.outside.traverse(o=>{o.userData.noClip=true})
      shades.register(this.outside,2)
      realm.trunk.add(this.inside);realm.open.add(this.outside)
      this.beetles=new Beetles(u,run.beetles)
      g.scene.add(this.beetles.root);shades.register(this.beetles.root,2)
   }
   // What the lens will ask before anything is drawn.
   before(){
      const {climb}=this.run.trail
      gaps.forEach((o,i)=>{this.realm.ajar[i]=climb.panes[i].burst>=0&&climb.panes[i].id===o.id})
      this.realm.ajar[4]=climb.open.get('crownDoor')!>.03
   }
   render(t:number,dt:number){
      const {run,g,realm}=this,{climb}=run.trail,bank=g.petal,eye=g.camera.position,flags=run.journal.flags
      const breath=bank.breath.value as T.Vector2,open=bank.gapOpen.value as T.Vector4,ways=bank.beamWay.value as T.Vector4[],sun=g.u.sun.value as V,day=g.u.day.value as number
      breath.set(climb.top,climb.gust)
      const f=gaps.map(o=>climb.open.get(o.id)!),lid=climb.open.get('crownDoor')!
      open.set(f[0],f[1],f[2],f[3]);bank.crowned.value=lid
      // A beam is as strong as its window is wide open, and stronger on the
      // side the sun is on. After dark the moon does what it can.
      beams.forEach((o,i)=>{ways[i].w=(i<4?f[i]:lid)*mix(.62,1,smooth(-.3,.8,-(o.way.x*sun.x+o.way.z*sun.z)))*mix(.55,1,day)*(i<4?mix(1.05,.72,lid):.8)})
      climb.panes.forEach((o,i)=>{
         const shut=o.burst<0
         this.crack[i]=damp(this.crack[i],shut?o.cracks/o.need+(o.age<.4?.12*Math.sin(o.age*40)*(1-o.age/.4):0):0,14,dt)
         this.panes.crack.value[i]=Math.max(0,this.crack[i])
         this.panes.inner[i].visible=this.panes.outer[i].visible=shut
         this.panes.shards[i].visible=o.burst>=0&&o.burst<2.4;this.panes.age[i].value=o.burst
      })
      this.loose.render(t,dt)
      this.beetles.update(t,eye,at=>realm.shows(at)||at.distanceToSquared(eye)<36)
      if(!realm.trunk.visible)return
      this.lift=damp(this.lift,climb.gust>.05?1:0,3,dt)
      this.wind.step(dt,5.6+7*climb.gust)
      this.gleam.value=.22+.14*Math.sin(t*1.3)+.2*this.lift
      this.lid.move(lid)
      this.realm.air.blow('breath',Math.round(lid*8)/8)
      const rings=['trunkWest','trunkEast']
      this.lid.heat.forEach((h,i)=>{const on=flags.has(rings[i]),age=run.t-(run.trail.opened.get(rings[i])??-9);h.value=damp(h.value,on?1.15+1.5*Math.exp(-age*.7):.08+.04*Math.sin(t*1.7),5,dt)})
      this.balances.render(t);this.brittle.render(t,dt)
      if(eye.y<heartBox.y||eye.y>heartBox.y+heartBox.h)return
      // Lights that move: the drop, what lies in the leaf, and the lamps.
      const spark=bank.spark.value as T.Vector4[],ink=bank.sparkInk.value as V[],put=(i:number,p:V,power:number,r:number,gr:number,b:number)=>{spark[i].set(p.x,p.y,p.z,power);ink[i].set(r,gr,b)}
      const {scales}=climb
      put(0,this.balances.shine,1.5*clamp(scales.drop+Number(scales.fall>=0)),1,.62,.18)
      put(1,a0.set(scales.far.x,scales.far.y+.5,-scales.far.n),1.8*scales.load,1,.62,.18)
      const lamp=run.book.get('trunkLight').at,lit=flags.has('trunkLight')||run.journal.completed>2
      put(2,a0.copy(lamp).setY(lamp.y+1.5),lit?2.6:.35,1,.64,.30)
      put(3,seat(0,0,crown.y-.8),1.2*(this.lid.heat[0].value+this.lid.heat[1].value)*(1-lid),1,.72,.46)
      put(4,a0.set(...this.vent()),1.6+2.4*climb.gust,1,.66,.58)
      const blot=bank.blot.value as T.Vector4[];let n=0
      for(const s of [scales.near,scales.far])blot[n++].set(s.x,s.y-.2,-s.n,.9)
      for(const e of run.enemies)if(n<6&&e.hit<0&&e.p.distanceToSquared(run.hero.p)<200&&realm.shows(e.p))blot[n++].set(e.p.x,e.p.y+e.lift+.3,e.p.z,(run.beetles as unknown[]).includes(e)?.8:.5)
      while(n<6)blot[n++].w=0
   }
   private vent():[number,number,number]{const [x,n]=axisAt(floorY);return [x,floorY+.6,-n]}
}
