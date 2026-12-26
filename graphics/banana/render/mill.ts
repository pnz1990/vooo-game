import * as T from 'three'
import {V,TAU,clamp,damp,smooth} from '../../src/math'
import {LIVE} from '../../src/render/shadow'
import {lit} from '../../src/render/glow'
import {boilers,cellarY,floorY,landingY,pit,press,racks,slabs,vents} from '../stage/plan'
import {Smith,at,brass,bronze,copper,cream,dark,gear,iron,steel,tooth} from '../stage/smith'
import {driven,driver,home,onWall,pitch,plate,radius,sizes,slotOf,teeth,wallN,type Size} from '../stage/wheels'
import {slabThick} from '../game/scales'
import {strong} from '../game/steam'
import {bend,size as hoopSize,swingLong,swingTop,swingWide,swings,tumble} from '../game/hoop'
import {gap,type Cog} from '../game/board'
import type {Run} from '../game/run'
import type {Foundry} from './foundry'
import type {Realm} from './realm'
import {steam} from '../../src/render/steam'

// Everything in the machine that moves by the rules.
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),yellow=0xc8892b,red=0xa33a22
const railY=landingY+5.36
// The lens rides four metres over the boards of the lift. Its roof is well above that.
const headroom=1.3
export const inks:Record<Size,number>={S:0xd9a441,M:0xb5623a,L:0x9a7a3a,F:0x7d8f86}
// A wheel with teeth of the size that fits the board.
export const boardGear=(n:number,ink:number,wide=.17)=>gear(n,wide,ink,{spokes:n>18?6:n>13?5:4,rim:.20,hub:.2},pitch/tooth)
const cord=(r=.035)=>{const s=new Smith(2);s.drum(new V(0,0,0),new V(0,1,0),r,dark,{sides:6,caps:''});return s.geometry()}
export class MillArt{
   readonly root=new T.Group()
   private stamps:T.InstancedMesh;private blanks:T.InstancedMesh;private tins:T.InstancedMesh
   private door=new T.Group()
   private slabs:T.Mesh[];private cords:T.InstancedMesh;private pulleys:T.Mesh[]=[]
   private hoop:T.Mesh;private lead=new T.Group();private crates:T.Group[]
   private cogs=new Map<Cog|Size,T.Group>();private angle=new Map<T.Group,number>();private ring:T.Mesh;private glow={value:0}
   private held=new V(39,landingY+1.6,28)
   private lift=new T.Group();private ropes:T.InstancedMesh;private lamp={value:0}
   private jets={value:new Float32Array(2)}
   private fires={value:0}
   private hook=railY-.9
   private pose=new T.Object3D();private p=new V();private was=0
   private trolley:T.Mesh;private chains:T.InstancedMesh
   private driverCog:T.Group;private drivenCog:T.Group
   // On the plate over the board: which way the lift goes, and whether it does.
   private pointer:T.Mesh;private drives={value:0}
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      const {u,shades}=g,{iron:metal,board,slab}=realm.paint
      this.root.name='The machine'
      const add=<O extends T.Object3D>(o:O,live=true)=>{this.root.add(o);if(live)shades.register(o,LIVE);return o}
      const many=(geo:T.BufferGeometry,m:T.Material,n:number,name:string,live=true)=>{const i=new T.InstancedMesh(geo,m,n);i.name=name;i.frustumCulled=false;i.instanceMatrix.setUsage(T.DynamicDrawUsage);return add(i,live)}
      // ---------------------------------------------------------- the stamps
      const s=new Smith(700),w=press.half,d=press.wide
      s.solid(new V(0,.26,0),X,Y,Z,w,.26,d,steel);s.solid(new V(0,.03,0),X,Y,Z,w-.10,.05,d-.1,0x8a8378);s.solid(new V(0,.80,0),X,Y,Z,w-.16,.30,d-.2,red);s.solid(new V(0,1.26,0),X,Y,Z,w-.34,.24,d-.5,iron)
      for(const z of [-d+.02,d-.02])for(let i=0;i<5;i++)s.solid(new V(-w+.34+i*(2*w-.68)/4,.80,z*.965),new V(.8,.6,0),new V(-.6,.8,0),Z,.10,.30,.03,0xe0a93a)
      for(const x of [-w+.01,w-.01])for(let i=0;i<8;i++)s.solid(new V(x*.93,.80,-d+.55+i*(2*d-1.1)/7),new V(0,.6,.8),new V(0,.8,-.6),X,.10,.30,.03,0xe0a93a)
      for(const z of [-1.35,1.35]){s.drum(new V(0,1.4,z),new V(0,10.2,z),.30,0x9a9488,{sides:16,caps:''});s.drum(new V(0,1.45,z),new V(0,1.75,z),.46,brass,{sides:16})}
      s.solid(new V(0,9.6,0),X,Y,Z,.34,.26,1.9,iron)
      this.stamps=many(s.geometry(),metal,5,'Stamps')
      const blank=new Smith(701);blank.drum(new V(0,0,0),new V(0,.16,0),.62,0xe2b040,{sides:18,top:.55});this.blanks=many(blank.geometry(),metal,9,'Blanks',false)
      const tin=new Smith(702);tin.solid(new V(0,.035,0),X,Y,Z,.86,.035,.62,0xd9b24a);for(let i=0;i<8;i++){const a=-2.6+i*.30,b=a+.31,r=.52,t=.05+.12*Math.sin((i+.5)/8*Math.PI);tin.beam(new V(Math.cos(a)*r,.08,Math.sin(a)*r+.34),new V(Math.cos(b)*r,.08,Math.sin(b)*r+.34),t*1.7,.05,0xf6d560)}
      this.tins=many(tin.geometry(),metal,9,'Tins',false)
      const bars=new Smith(703),[a,e]=press.door
      for(let i=0;i<=6;i++){const x=a+.08+(e-a-.16)*i/6;bars.drum(at(x,press.n0+.15,floorY+.05),at(x,press.n0+.15,floorY+3.3),.035,dark,{sides:6,caps:''})}
      for(const y of [floorY+.12,floorY+1.7,floorY+3.25])bars.beam(at(a,press.n0+.15,y),at(e,press.n0+.15,y),.09,.14,yellow)
      this.door.add(bars.mesh(metal,'Cage door'));add(this.door)
      // ---------------------------------------------------------- the floors
      this.slabs=slabs.map((q,i)=>{
         const k=new Smith(710+i),t=new Smith(715+i),hx=(q.x1-q.x0)/2,hz=(q.n1-q.n0)/2,h=slabThick
         k.solid(new V(0,-h/2,0),X,Y,Z,hx-.14,h/2,hz-.14,[0xb9a88c,0xad9a7e,0xb5a286][i],{foot:.6})
         for(const z of [-1,1])t.solid(new V(0,-h/2-.02,z*(hz-.07)),X,Y,Z,hx,h/2+.03,.07,yellow);for(const x of [-1,1])t.solid(new V(x*(hx-.07),-h/2-.02,0),X,Y,Z,.07,h/2+.03,hz-.14,yellow)
         for(let j=0;j<4;j++)t.beam(new V(-hx+.2,-h-.18,-hz+1+j*(2*hz-2)/3),new V(hx-.2,-h-.18,-hz+1+j*(2*hz-2)/3),.24,.36,iron)
         for(const x of [-1,1])for(const z of [-1,1]){t.solid(new V(x*(hx-.35),.08,z*(hz-.35)),X,Y,Z,.24,.09,.24,iron);t.drum(new V(x*(hx-.35),.16,z*(hz-.35)-.07),new V(x*(hx-.35),.16,z*(hz-.35)+.07),.16,steel,{sides:12})}
         // One, two or three rounds of brass let into the stone, so that one
         // can talk about them.
         for(let j=0;j<=i;j++){const c=new V((j-i/2)*1.5,.004,0);t.drum(c,c.clone().setY(.018),.52,brass,{sides:24});t.drum(c.clone().setY(.012),c.clone().setY(.024),.36,0x5a4a3c,{sides:24})}
         const m=k.mesh(slab,'Moving floor');m.add(t.mesh(metal,'Its frame'));m.position.copy(at((q.x0+q.x1)/2,(q.n0+q.n1)/2,floorY))
         return add(m)
      })
      this.cords=many(cord(.045),metal,12,'Floor cords')
      const wheel=new Smith(720);wheel.drum(new V(-.12,0,0),new V(.12,0,0),.62,bronze,{sides:22});wheel.drum(new V(-.16,0,0),new V(.16,0,0),.16,dark,{sides:10});for(let i=0;i<6;i++){const g=i/6*TAU;for(const x of [-.13,.13])wheel.drum(new V(x*.9,Math.cos(g)*.38,Math.sin(g)*.38),new V(x*1.12,Math.cos(g)*.38,Math.sin(g)*.38),.10,0x3a2f2a,{sides:10})}
      for(const x of [racks[1],racks[2]])for(const n of [-1.6,-12.4]){const m=wheel.mesh(metal,'Pulley');m.rotation.y=Math.PI/2;m.position.copy(at(x,n,27.6));this.pulleys.push(m);this.root.add(m)}
      // ------------------------------------------------------- the big wheel
      this.hoop=boardGear(teeth.L,inks.L,.26).mesh(metal,'The big wheel');this.lead.add(this.hoop);add(this.lead)
      const box=realm.fittings.crateShape
      this.crates=swings.map(o=>{
         const g=new T.Group(),c=new T.Mesh(box,board),l=new Smith(730),k=swingWide*2
         c.scale.setScalar(k);c.position.y=-swingLong-swingWide;c.name='Swinging crate'
         for(const x of [-.5,.5])for(const z of [-.5,.5])l.beam(new V(x*k*.9,-swingLong+swingWide,z*k*.9),new V(0,-swingLong+swingWide+1.3,0),.035,.035,dark)
         l.drum(new V(0,-swingLong+swingWide+1.3,0),new V(0,0,0),.05,dark,{sides:6,caps:''});l.drum(new V(-.2,0,0),new V(.2,0,0),.3,bronze,{sides:16});l.solid(new V(0,.42,0),X,Y,Z,.5,.12,.5,iron)
         g.add(c,l.mesh(metal,'Its chain'));g.position.copy(at(o.x,o.n,swingTop));return add(g)
      })
      // ------------------------------------------------------ the gear board
      const cog=(n:number,ink:number,name:string)=>{const g=new T.Group(),m=boardGear(n,ink).mesh(metal,name);g.add(m);return add(g)}
      this.driverCog=cog(driver.teeth,0x6d5530,'First wheel');this.drivenCog=cog(driven.teeth,0x4f6f68,'Wheel of the lift')
      onWall(driver.x,driver.y,this.driverCog.position);onWall(driven.x,driven.y,this.drivenCog.position)
      this.cogs.set(driver as Cog,this.driverCog);this.cogs.set(driven as Cog,this.drivenCog)
      for(const k of sizes){const g=cog(teeth[k],inks[k],'Wheel '+k);onWall(slotOf.get(home[k])!.x,landingY+1.7,g.position);this.cogs.set(k,g)}
      const arrow=new Smith(742),clay=0xb8482a;arrow.solid(new V(0,0,0),X,Y,Z,.04,.265,.012,clay);for(const s of [-1,1])arrow.solid(new V(s*.08,-.265,0),new V(.707*s,.707,0),new V(-.707,.707*s,0),Z,.14,.038,.012,clay)
      this.pointer=arrow.mesh(lit(u,this.drives),'Which way the lift goes');this.pointer.position.copy(at(plate.x,plate.n,plate.y));add(this.pointer)
      const cart=new Smith(741);cart.solid(new V(0,-.06,0),X,Y,Z,.24,.10,.13,red);for(const x of [-.15,.15])cart.drum(new V(x,.06,-.12),new V(x,.06,.12),.08,dark,{sides:12});cart.drum(new V(0,-.18,-.10),new V(0,-.18,.10),.12,brass,{sides:14})
      this.trolley=cart.mesh(metal,'Little hoist');onWall(39,railY,this.trolley.position).setZ(-(wallN+.5));this.root.add(this.trolley)
      this.chains=many(cord(.022),metal,3,'Hoist chains',false)
      const halo=new Smith(740);for(let i=0;i<24;i++){const a=i/24*TAU,b=(i+.62)/24*TAU;halo.beam(new V(Math.cos(a)*.40,Math.sin(a)*.40,0),new V(Math.cos(b)*.40,Math.sin(b)*.40,0),.03,.055,0xffd98a)}
      this.ring=halo.mesh(lit(u,this.glow),'Where he looks');this.ring.userData.noShade=true;this.root.add(this.ring)
      // --------------------------------------------------- the freight lift
      const {x0,x1,n0,n1}=pit,hx=(x1-x0)/2-.1,hz=(n1-n0)/2-.1,f=new Smith(750),planks=new Smith(751),light=new Smith(752)
      for(let i=0;i<14;i++)planks.solid(new V(0,-.05,-hz+(i+.5)*2*hz/14),X,Y,Z,hx-.04,.05,hz/14-.014,i%2?0x94703f:0x876238)
      for(const x of [-1,1])f.solid(new V(x*(hx-.05),-.14,0),X,Y,Z,.10,.16,hz,yellow);for(const z of [-1,1])f.solid(new V(0,-.14,z*(hz-.05)),X,Y,Z,hx,.16,.10,yellow);for(const x of [-.5,.5])f.solid(new V(x*hx,-.26,0),X,Y,Z,.12,.14,hz-.1,iron)
      // Open to the landing in the west, and to the cellar in the north. Its roof is so high that the lens rides below it.
      const over=headroom,rail=(line:V[])=>f.rail(line,copper)
      rail([new V(-hx+.7,0,hz-.12),new V(hx-.14,0,hz-.12),new V(hx-.14,0,-hz+.7)])
      for(const x of [-hx+.55,hx-.55])for(const z of [-hz+.55,hz-.55]){f.beam(new V(x,0,z),new V(x,3.9+over,z),.12,.12,iron)}
      for(const z of [-hz+.55,hz-.55])f.girder(new V(-hx+.4,4+over,z),new V(hx-.4,4+over,z),.2,.34,yellow);for(const x of [-hx+.55,0,hx-.55])f.beam(new V(x,4.1+over,-hz+.4),new V(x,4.1+over,hz-.4),.14,.2,iron)
      f.drum(new V(-.5,4.45+over,0),new V(.5,4.45+over,0),.4,bronze,{sides:18});light.lathe(0,0,[[0,3.32+over],[.14,3.4+over],[.18,3.55+over],[.08,3.72+over]],0xffd48a,12);f.lathe(0,0,[[.6,3.6+over],[.36,3.86+over],[.1,3.98+over]],0x3d5a50,16)
      this.lift.add(planks.mesh(board,'Lift boards'),f.mesh(metal,'Lift frame'),light.mesh(lit(u,this.lamp),'Lift lamp'))
      this.lift.position.copy(at((x0+x1)/2,(n0+n1)/2,landingY));add(this.lift)
      this.ropes=many(cord(.05),metal,2,'Lift ropes',false)
      // -------------------------------------------------- steam and its fires
      this.root.add(steam(u,vents.map(v=>({at:at(v.x,v.n,v.y+.1),rise:strong+.8,size:1.5,puffs:30,pace:.42,power:.52,ink:0xfff6e4})),'Jets',this.jets))
      const ember=new Smith(760)
      for(const q of boilers){const {x,n,r}=q,face=n<-10?1:-1,p=(o:number)=>at(x-Math.cos(.15)*(r+o),n-face*Math.sin(.15)*(r+o),floorY+3.1);ember.drum(p(.17),p(.20),.40,0xffa050,{sides:16})}
      const eyes=ember.mesh(lit(u,this.fires),'Boiler fires');eyes.userData.noShade=true;this.root.add(eyes)
   }
   private set(m:T.InstancedMesh,i:number){this.pose.updateMatrix();m.setMatrixAt(i,this.pose.matrix)}
   private rope(m:T.InstancedMesh,i:number,x:number,n:number,y0:number,y1:number){const {pose}=this;pose.rotation.set(0,0,0);pose.position.copy(at(x,n,y0));pose.scale.set(1,Math.max(.01,y1-y0),1);this.set(m,i)}
   render(t:number){
      const {run,pose}=this,{mill,docks}=run.trail,dt=clamp(t-this.was,0,.05);this.was=t
      this.root.visible=this.g.sees.inner
      if(!this.root.visible)return
      // ---------------------------------------------------------- the stamps
      const {stamps,blanks,tins}=this
      mill.press.heads.forEach((b,i)=>{const k=mill.press.struck[i],shake=k<.3?.05*Math.sin(k*60)*(1-k/.3):0;pose.position.copy(at(press.stamps[i],press.mid,b.y0+Math.max(0,shake)));pose.rotation.set(0,0,0);pose.scale.set(1,1,1);this.set(stamps,i)})
      stamps.instanceMatrix.needsUpdate=true
      // Golden lumps come out of the last cell, and are bananas after the first
      // stamp that hits them.
      blanks.count=tins.count=0
      const long=press.cell-press.x0+1.4,apart=4.1,n=Math.floor(long/apart)
      for(let i=0;i<n;i++){
         const s=((docks.belts.run.line+i*apart)%(n*apart)),x=press.cell+.4-s,grow=smooth(0,.8,s)*smooth(long-.1,long-.9,s);if(s>long)continue
         pose.position.copy(at(x,press.mid+((i*.618)%1-.5)*1.5,press.y));pose.rotation.set(0,(i*2.4)%6,0);pose.scale.setScalar(Math.max(.01,grow))
         if(x>press.stamps[4]-.2)this.set(blanks,blanks.count++);else this.set(tins,tins.count++)
      }
      blanks.instanceMatrix.needsUpdate=tins.instanceMatrix.needsUpdate=true
      this.door.position.y=damp(this.door.position.y,mill.has('wheelS')?3.3:0,2.6,dt)
      // ---------------------------------------------------------- the floors
      mill.scales.slabs.forEach((b,i)=>{
         this.slabs[i].position.y=b.y1
         ;[[b.x0+.35,b.n0+.35],[b.x1-.35,b.n0+.35],[b.x0+.35,b.n1-.35],[b.x1-.35,b.n1-.35]].forEach(([x,n],k)=>this.rope(this.cords,i*4+k,x,n,b.y1+.2,27.4))
      })
      this.cords.instanceMatrix.needsUpdate=true
      this.pulleys.forEach((m,i)=>{m.rotation.z=(mill.scales.slabs[i<2?0:2].y1)/.62;m.rotation.order='YXZ'})
      // ------------------------------------------------------- the big wheel
      const {hoop}=mill,free=!hoop.done||hoop.falling>=0
      this.lead.visible=free
      if(free){
         this.lead.position.copy(hoop.p).y+=hoopSize
         // Its axis lies across the way it rolls.
         this.lead.rotation.set(0,Math.atan2(-hoop.way.z,hoop.way.x),0);this.hoop.rotation.z=-hoop.roll
         if(hoop.falling>=0){const f=smooth(tumble-.5,tumble,hoop.falling);this.lead.rotation.y*=1-f}
         else this.lead.rotation.z=0
      }
      this.crates.forEach((g,i)=>{g.rotation.x=-bend(swings[i],run.t)})
      // ------------------------------------------------------ the gear board
      this.gears(dt,t)
      // --------------------------------------------------- the freight lift
      const {lift}=mill;this.lift.position.y=lift.y1;this.lamp.value=mill.has('lift')?1.5+.2*Math.sin(t*2):.1
      ;[-1.2,1.2].forEach((x,i)=>this.rope(this.ropes,i,50+x*.2,-25,lift.y1+4.6+headroom,46.4));this.ropes.instanceMatrix.needsUpdate=true
      for(const i of [0,1])this.jets.value[i]=mill.steam.high[i]/strong
      this.fires.value=damp(this.fires.value,mill.steam.on?1.5+.35*Math.sin(t*7):.05,1.5,dt)
   }
   private gears(dt:number,t:number){
      const {board}=this.run.trail.mill,{p}=this,chain=board.chain
      // The great belt turns the first of them. Every other one takes its angle
      // from the wheel its teeth reach into.
      this.angle.set(this.driverCog,board.angle)
      // Down with three wheels, and round it goes with four.
      this.pointer.rotation.z=damp(this.pointer.rotation.z,board.pull<0?Math.PI:board.pull?0:this.pointer.rotation.z>1.5?Math.PI:0,5,dt)
      this.drives.value=damp(this.drives.value,board.pull&&board.running>.5?.9+.25*Math.sin(t*3):0,4,dt)
      for(const {cog,from} of chain){
         if(!from)continue
         const a=this.of(from),b=this.of(cog)
         if(!a||!b)continue
         const g=Math.atan2(cog.y-from.y,cog.x-from.x),want=g+Math.PI+((g-(this.angle.get(a)??0))*from.teeth-Math.PI)/cog.teeth
         this.angle.set(b,want)
      }
      for(const [k,g] of this.cogs){
         if(typeof k==='string'){
            const there=board.has(k),falls=k==='L'&&this.run.trail.mill.hoop.falling>=0
            g.visible=there&&!falls
            if(!there)continue
            const id=board.at.get(k)
            if(id){const s=slotOf.get(id)!;onWall(s.x,s.y,p)}
            else{
               // In his hands, before whatever peg he looks at.
               const c=board.cursor,shake=board.refused<.4?.10*Math.sin(board.refused*50)*(1-board.refused/.4):0
               onWall(c.x+shake,c.y+.05*Math.sin(t*3),p).setZ(p.z-.62)
               this.held.copy(p)
            }
            if(g.position.distanceToSquared(p)>9)g.position.copy(p);else g.position.lerp(p,1-Math.exp(-dt*13))
         }
         g.children[0].rotation.z=this.angle.get(g)??0
      }
      // The hoist runs along above whatever he looks at. One chain goes down to
      // the wheel, and the other two to his hands.
      const c=board.cursor,h=this.run.hero.p,cart=this.trolley.position,z=-(wallN+.5)
      if(board.manned)cart.x+=(onWall(c.x,c.y,p).x-cart.x)*(1-Math.exp(-dt*13))
      const down=board.hand?this.held.y+radius(teeth[board.hand])*.5:board.manned?c.y+.55:railY-.9,{pose}=this
      this.hook=damp(this.hook,down,11,dt)
      this.rope(this.chains,0,cart.x,-z,this.hook,railY-.16)
      for(const e of [-1,1]){
         const x=cart.x+e*.10,to=board.manned?h.x+e*.035:x,y=board.manned?h.y+.95:landingY+1.4,l=railY-.16-y
         pose.position.set(x,railY-.16,z);pose.rotation.set(0,0,Math.PI+Math.atan2(x-to,l)*-1);pose.scale.set(1,Math.hypot(to-x,l),1)
         if(board.manned){const dz=h.z-.27-z;pose.rotation.set(Math.PI-Math.atan2(dz,l),0,0)}
         this.set(this.chains,1.5+e*.5)
      }
      this.chains.instanceMatrix.needsUpdate=true
      this.ring.visible=board.manned
      if(board.manned){const c=board.cursor;onWall(c.x,c.y,p).setZ(p.z-.34);this.ring.position.lerp(p,1-Math.exp(-dt*22));this.ring.rotation.z=t*.5;const o=board.on(c);this.ring.scale.setScalar(damp(this.ring.scale.x,o||board.hand?Math.max(.8,radius(teeth[(board.hand??o)!])/.34):1,14,dt));this.glow.value=1.1+.4*Math.sin(t*5)}
   }
   private of(c:Cog){return c.size?this.cogs.get(c.size):this.cogs.get(c)}
}
void gap;void cellarY;void wallN;void cream
