import * as T from 'three'
import {V} from '../../src/math'
import {STILL} from '../../src/render/shadow'
import {paints,type Paints} from '../../src/render/factory'
import {embers,steam,type Vent} from '../../src/render/steam'
import {Bunches} from './bunches'
import type {Foundry} from './foundry'
import {House} from '../stage/house'
import {Fittings} from '../stage/fittings'
import {Harbour} from '../stage/harbour'
import {Mailroom} from '../stage/mailroom'
import {aloft,lines,shellOf,workshop} from '../stage/aloft'
import {Kit,stuffs,type Stuffs} from '../stage/kit'
import {GreatGate} from '../stage/gate'
import {Roundhouse} from '../stage/roundhouse'
import {piles} from '../stage/roofs'
import {meadow} from '../stage/zinc'
import {overgrown,planted} from '../stage/green'
import {fires} from '../stage/lamps'
import {eaterOf,hopperMouth} from '../stage/mouths'
import {at,boilers,floorY,train} from '../stage/plan'

import {puddles} from '../../src/environment/puddle'
import {below,inside,outside} from '../stage/spills'

// The whole island, put together.
export class Realm{
   readonly inner=new T.Group();readonly outer=new T.Group();readonly deep=new T.Group();readonly shaft=new T.Group();readonly tower=new T.Group()
   // The Shipping Hall, and the doors between it and the big hall.
   readonly depot=new T.Group();readonly doors=new T.Group()
   readonly paint:Paints;readonly house:House;readonly fittings:Fittings;readonly harbour:Harbour;readonly mailroom:Mailroom
   // Bananas on their way through the hall.
   readonly bunches:Bunches
   // The paints of everything on the roofs.
   readonly stuffs:Stuffs
   readonly gate:GreatGate
   constructor(readonly g:Foundry){
      const {u}=g,p=this.paint=paints(u)
      this.house=new House(u,p);this.fittings=new Fittings(u,p);this.harbour=new Harbour(u,p);this.mailroom=new Mailroom(u,p)
      this.inner.add(this.house.inner,this.fittings.inner);this.outer.add(this.house.outer,this.fittings.outer,this.harbour.root)
      this.deep.add(this.fittings.deep);this.shaft.add(this.fittings.shaft);this.tower.add(this.mailroom.inner);this.outer.add(this.mailroom.outer)
      this.bunches=new Bunches(u,p.iron);this.inner.add(this.bunches.root)
      // What was never made by a machine: the roofs, and what stands on them.
      {
         const m=this.stuffs=stuffs(u,p),kit=(seed:number,name:string,draw:(k:Kit)=>void,to:T.Group)=>{const k=new Kit(seed,name);draw(k);to.add(k.build(m))}
         kit(1801,'the parcel eater',eaterOf,this.inner);kit(1811,'the hopper',hopperMouth,this.outer)
         kit(1901,'the quay',planted,this.outer);overgrown(u,this.outer,this.inner,this.deep)
         kit(2001,'the zinc',meadow,this.outer);kit(2101,'over the zinc',aloft,this.outer);kit(2201,'the ropes',lines,this.outer);kit(2301,'the balcony',shellOf,this.outer)
         kit(2401,'the old wheels',k=>workshop(k,piles,o=>this.tower.add(o),m.iron),this.tower)
         this.inner.add((this.gate=new GreatGate(m)).root);this.doors.add(...this.gate.doors)
         const hall=new Roundhouse(u,m);this.depot.add(hall.inner);this.outer.add(hall.outer)
      }
      const vents:Vent[]=[
         ...boilers.slice(0,3).map((b,i)=>({at:at(b.x+(i-1)*.8,b.n+.6,floorY+b.tall+1.6),rise:9+i,size:1.7,drift:new V(1.6,0,.6),puffs:9,pace:.11,power:.40})),
         {at:at(59,-22.6,24),rise:9,size:1.5,drift:new V(-1,0,1.4),pace:.13,power:.34},
         {at:at(train[1].x-2.4,train[1].n-2,floorY+.6),rise:5,size:1.5,drift:new V(-1,0,.4),pace:.14,power:.34},{at:at(27.4,16.4,floorY+.4),rise:7,size:1.4,drift:new V(1.4,0,.8),pace:.13,power:.36},
         {at:at(47,-19.6,floorY+.3),rise:7,size:2,drift:new V(1,0,1),pace:.10,power:.34},{at:at(56.5,-21,27.6),rise:11,size:1.5,drift:new V(.6,0,.5),pace:.12,power:.42},{at:at(90,18,floorY+.3),rise:8,size:2.4,drift:new V(-1,0,0),pace:.08,power:.3},
         {at:at(8,-12,8),rise:9,size:2.6,drift:new V(.4,0,-1),pace:.09,power:.4},{at:at(7.4,14,6),rise:9,size:2.8,drift:new V(.4,0,1),pace:.08,power:.36}
      ]
      this.inner.add(steam(u,vents),embers(u,fires.map(f=>({at:at(f.x,f.n+1.4,floorY+1.2),wide:1.2,high:9,many:26}))))
      const smoke:Vent[]=this.harbour.stacks.map(([x,n,y])=>({at:at(x,n,y-1),rise:26,size:7.5,drift:new V(46,0,18),puffs:16,pace:.035,power:.62,ink:0xd8c9b8}))
      smoke.push({at:at(50.5,49.4,13),rise:9,size:1.3,drift:new V(5,0,2),puffs:8,pace:.09,power:.4,ink:0xe6dccb})
      this.outer.add(steam(u,smoke,'Smoke'))
      g.scene.add(this.inner,this.outer,this.deep,this.shaft,this.tower,this.depot,this.doors)
      this.outer.add(puddles(u,outside));this.inner.add(puddles(u,inside));this.deep.add(puddles(u,below))
      // No sun gets into the cellar, and so nothing in there throws a shadow.
      for(const r of [this.inner,this.outer,this.shaft,this.tower,this.depot])g.shades.register(r,STILL)
      g.visibility.register(this.inner,this.outer,this.tower,this.depot)
   }
}
