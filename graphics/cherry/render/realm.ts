import * as T from 'three'
import {V} from '../../src/math'
import {Solids} from '../../src/world/solids'
import {STILL} from '../../src/render/shadow'
import type {Directory} from '../game/places'
import {caps} from '../stage/caps'
import {crags,roots} from '../stage/crag'
import {flags,halls,lanterns,windmill} from '../stage/crafts'
import {elder} from '../stage/elder'
import {falls} from '../stage/falls'
import {firm} from '../stage/firm'
import {hollow} from '../stage/hollow'
import {sakuras} from '../stage/sakura'
import {rubble,shrubs,turfs} from '../stage/turf'
import {verges} from '../stage/verge'
import {ways} from '../stage/ways'
import {winds} from '../stage/winds'
import {cranes,drift,type Current} from './drift'
import {islets} from './props'
import type {Heaven} from './heaven'

// Everything in Cherry Sky that would be there without Vooo.
export class Realm{
   // What a shoulder meets, and what only the lens has to mind.
   readonly solids:Solids
   readonly veil:Solids
   readonly air:ReturnType<typeof drift>
   private sails:T.Object3D
   constructor(readonly g:Heaven,book:Directory){
      const {u,scene,shades,visibility}=g
      const tops=caps(u),rocks=crags(u),limbs=roots(u),mill=windmill(u,shades),pavilions=halls(u,shades),stones=rubble(u,shades),gate=hollow(u,shades),roads=ways(u,shades)
      for(const o of [tops,rocks,limbs]){scene.add(o);shades.register(o,STILL)}
      const tree=elder(u,shades),grove=sakuras(u,shades)
      // Room for feet, props and gems.
      const taken=(x:number,n:number,r:number)=>book.places.some(o=>!o.hung&&Math.hypot(x-o.at.x,n+o.at.z)<r+(o.kind==='breeze'?1.25:o.kind==='chest'?.8:.5))||
         book.places.some(o=>!!o.hung?.crook&&Math.hypot(x-o.hung.from.x,n+o.hung.from.z)<r+.7)
      const loose=book.slabs.filter(s=>s.kind==='stone').map(s=>({at:new V(s.x,s.y,-s.n),w:s.w+.06,d:s.d+.06,deep:1.6+s.w*1.3}))
      const lawn=turfs(u,taken),brink=verges(u,loose),dress=[lanterns(u,shades),flags(u,shades),shrubs(u,shades)]
      // Loose stones hang in the air wherever a leap needs one.
      const floes=islets(u,loose)
      floes.name='Floating stones'
      shades.register(floes,STILL)
      scene.add(tree,grove,falls(u),mill,pavilions,stones,gate,roads,lawn,brink,floes,...dress)
      visibility.register(grove,lawn,brink)
      const streams:Current[]=book.places.filter(o=>o.line).map(o=>({id:o.id,line:o.line!,wide:2.6,petals:o.asks?420:3000,strokes:o.asks?5:15,ribbons:o.asks?3:12,core:.55,turns:o.asks?3:6,speed:.05,thick:.03,span:.085}))
      this.air=drift(u,[...winds,...streams])
      scene.add(this.air.root,cranes(u,[{at:new V(-30,88,40),r:46,count:7,speed:.07},{at:new V(66,74,96),r:30,count:5,speed:-.085}]))
      this.sails=mill.userData.turn as T.Object3D
      this.solids=firm(u,{crags:rocks,halls:pavilions,mill,stones,gate})
      const near=new T.Group()
      near.add(...rocks.children.filter(m=>!m.userData.noShade).map(m=>m.clone()),...tops.children.filter(m=>!m.userData.noClip).map(m=>m.clone()))
      this.veil=new Solids(near)
      this.veil.add(floes)
      for(const name of ['Planks','Living roots','Stone steps']){
         const m=roads.getObjectByName(name) as T.Mesh,twin=new T.Mesh(m.geometry)
         twin.name=name
         this.veil.add(twin)
      }
      const passage=gate.getObjectByName('Passage') as T.Mesh
      this.veil.add(new T.Mesh(passage.geometry))
   }
   render(t:number,eye:V){
      const {wind}=this.g.state
      this.air.step(eye,t,wind)
      this.sails.rotation.z=-t*(.22+wind*1.7)
   }
}

