import * as T from 'three'
import {V,TAU,clamp,mix,rng,smooth} from '../../src/math'
import {LIVE,STILL} from '../../src/render/shadow'
import {lit} from '../../berry/render/glow'
import {boxed,hall,hatch,mouth,runway,upper} from '../stage/plan'
import {Smith,at,bronze,copper,cream,dark,ink,iron,rust,steel,wood} from '../stage/smith'
import {Flaps,atEater,atHopper} from '../stage/mouths'
import {Belts,inside,mainLong,parcel,parcelAt} from '../game/belts'
import {rope} from '../game/lines'
import type {Run} from '../game/run'
import type {Place} from '../game/places'
import type {Foundry} from './foundry'
import type {Realm} from './realm'
import {barDrop,signal,trolley} from './props'

// Everything in the factory that moves by the rules: the crane and what hangs
// from it, what lies on the belts, the barrels, the basket and the lines.
const X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1),top=34.42
const unit=(r:number,colour:number)=>{const s=new Smith(2);s.drum(new V(0,-1,0),new V(0,0,0),r,colour,{sides:7,caps:''});return s.geometry()}
// Four containers, each in the colour of somebody who waits for it.
const coats=[0xa5402d,0x2f7d78,0xd09b33,0x5e7a4b]
function container(k:number){
   const s=new Smith(400+k),c=coats[k%4],shade=ink(c).clone().multiplyScalar(.80),w=boxed.half,h=boxed.tall,e=.075
   s.solid(new V(0,h/2,0),X,Y,Z,w-.06,h/2-.05,w-.06,shade)
   // Corrugated all round, with a frame of thick corner posts.
   for(let i=0;i<10;i++){const u=-w+.24+(2*w-.48)*(i+.5)/10;for(const q of [-1,1]){s.solid(new V(u,h/2,q*(w-.05)),X,Y,Z,.072,h/2-.12,.045,c);s.solid(new V(q*(w-.05),h/2,u),Z,Y,X,.072,h/2-.12,.045,c)}}
   for(const a of [-1,1])for(const b of [-1,1])s.solid(new V(a*(w-e),h/2,b*(w-e)),X,Y,Z,e,h/2,e,c)
   for(const y of [e,h-e])for(const a of [-1,1]){s.solid(new V(0,y,a*(w-e)),X,Y,Z,w,e,e,c);s.solid(new V(a*(w-e),y,0),X,Y,Z,e,e,w,c)}
   for(const a of [-1,1])for(const b of [-1,1])for(const y of [.10,h-.10])s.solid(new V(a*(w-.09),y,b*(w-.09)),X,Y,Z,.105,.10,.105,steel)
   // On two sides a round sign: a banana, and stars for how fragile it is.
   for(const q of [-1,1]){
      const n=new V(0,0,q),m=new V(0,h*.54,q*(w-.02)),p=(x:number,y:number,z:number)=>m.clone().add(new V(x*q,y,0)).addScaledVector(n,z)
      s.drum(m.clone().addScaledVector(n,-.03),m.clone().addScaledVector(n,.035),.60,cream,{sides:26});s.drum(m.clone().addScaledVector(n,-.03),m.clone().addScaledVector(n,.045),.49,ink(c).clone().multiplyScalar(.62),{sides:26})
      for(let i=0;i<9;i++){const a=-2.75+i*.235,b=a+.25,r=.30,t=.035+.075*Math.sin((i+.5)/9*Math.PI);s.beam(p(Math.cos(a)*r+.04,Math.sin(a)*r+.13,.055),p(Math.cos(b)*r+.04,Math.sin(b)*r+.13,.055),.03,t*2,0xf0c33c)}
   }
   for(let i=0;i<9;i++)s.solid(new V(-w+.3+(2*w-.6)*i/8,h-.035,0),X,Y,Z,.09,.02,w-.2,shade)
   return s
}
// A barrel on its side. Its axis is z, its radius one.
function barrel(){
   const staves=new Smith(500),hoops=new Smith(501),r=rng(77),n=15,prof=[[-1,.80],[-.62,.915],[0,1],[.62,.915],[1,.80]] as const,p=new V()
   for(let i=0;i<n;i++){
      const a=i/n*TAU,b=(i+1)/n*TAU,c=ink(wood).clone().multiplyScalar(r(.80,1.16)),k=staves.count
      for(const [z,w] of prof)for(const [f,ao] of [[0,.42],[.09,1],[.91,1],[1,.42]] as const){const g=mix(a,b,f),q=w-(f===0||f===1?.022:0);staves.point(p.set(Math.cos(g)*q,Math.sin(g)*q,z),c,(f-.5)*.4,z,ao,0,0)}
      for(let j=0;j<4;j++)for(let i=0;i<3;i++){const o=k+j*4+i;staves.quad(o,o+1,o+5,o+4)}
   }
   for(const z of [-1,1]){staves.drum(new V(0,0,z*.90),new V(0,0,z*.93),.80,ink(wood).clone().multiplyScalar(.78),{sides:20,caps:z<0?'a':'z'});staves.solid(new V(0,0,z*.94),X,Y,Z,.70,.045,.03,0x9a6a38)}
   const hoop=(z:number,w:number,h:number)=>{const k=hoops.count,c=ink(0x574b44);for(let i=0;i<=20;i++){const g=i/20*TAU;for(const [e,o] of [[-h,.0],[-h,.03],[h,.03],[h,.0]] as const){const q=w+o;hoops.point(p.set(Math.cos(g)*q,Math.sin(g)*q,z+e),c,e,g,1,0,0)}}for(let i=0;i<20;i++)for(let j=0;j<3;j++){const o=k+4*i+j;hoops.quad(o,o+4,o+5,o+1)}}
   for(const z of [-.93,-.55,.55,.93])hoop(z,Math.abs(z)>.9?.815:.925,.055)
   return {staves:staves.geometry(),hoops:hoops.geometry()}
}
export class Machines{
   readonly outdoor=new T.Group();readonly both=new T.Group()
   private bridge=new T.Group();private cart=new T.Group();private swing=new T.Group();private magnet=new T.Group();private cable:T.Mesh;private boxes:T.Mesh[]
   private mark=new T.Group();private aim={value:0}
   private slats=new T.Group();private signals=[{value:0},{value:0}]
   private parcels:T.InstancedMesh
   private kegs:{staves:T.InstancedMesh;hoops:T.InstancedMesh};private shards:T.InstancedMesh
   private basket=new T.Group();private ties:T.Mesh[]=[];private wheel=new T.Group()
   private trolleys=new Map<Place,T.Group>()
   private pose=new T.Object3D();private q0=new T.Quaternion();private e=new T.Euler();private at=new V();private dir=new V()
   private was=0
   // The leather before the two mouths of the great belt.
   private readonly eats:Flaps;private readonly feeds:Flaps
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      this.eats=new Flaps(realm.stuffs,atEater,.16);this.feeds=new Flaps(realm.stuffs,atHopper,-.05);realm.inner.add(this.eats.root);realm.outer.add(this.feeds.root)
      const {u,shades}=g,{iron:metal,board,crate,post}=realm.paint,still=new Smith(600),boards=new Smith(601)
      this.outdoor.name='Moving things of the docks';this.both.name='Shutter'
      // ------------------------------------------------------- the yard crane
      const span=new Smith(610),x0=runway.x[0],x1=runway.x[1],yellow=0xc8892b
      for(const n of [-.95,.95]){span.girder(at(x0,n,top+.32),at(x1,n,top+.32),.34,.62,yellow);span.beam(at(x0+.4,n,top+.68),at(x1-.4,n,top+.68),.12,.08,steel)}
      for(const x of [x0,x1]){span.box(x-.32,x+.32,-1.5,1.5,top-.10,top+.36,iron);for(const n of [-1.1,1.1])span.drum(at(x-.2,n,top-.06),at(x+.2,n,top-.06),.26,dark,{sides:14})}
      for(let i=0;i<6;i++)span.beam(at(x0+3+i*3,-.95,top+.05),at(x0+3+i*3,.95,top+.05),.12,.14,iron)
      this.bridge.add(span.mesh(metal,'Crane bridge'))
      const cart=new Smith(611)
      cart.box(-.85,.85,-1.2,1.2,top+.72,top+.94,iron);cart.drum(at(-.62,0,top+1.34),at(.62,0,top+1.34),.40,bronze,{sides:18});for(const x of [-.72,.72])cart.box(x-.07,x+.07,-.5,.5,top+.94,top+1.5,steel);cart.box(-.5,.5,-1.15,-.62,top+.94,top+1.55,0x4f6f68)
      for(let i=0;i<7;i++)cart.drum(at(-.54+i*.18,0,top+1.34),at(-.45+i*.18,0,top+1.34),.43,dark,{sides:14})
      this.cart.add(cart.mesh(metal,'Crane cart'))
      const magnet=new Smith(612)
      magnet.lathe(0,0,[[0,-.12],[1.02,-.12],[1.10,-.06],[1.10,.20],[.98,.30],[.42,.44],[.34,.62],[.0,.62]],0xb23a26,26);magnet.lathe(0,0,[[1.105,-.02],[1.14,0],[1.14,.12],[1.105,.14]],steel,26);magnet.lathe(0,0,[[.74,-.135],[.90,-.135]],copper,24)
      for(let i=0;i<3;i++){const a=i/3*TAU;magnet.beam(new V(Math.cos(a)*.66,.36,Math.sin(a)*.66),new V(0,1.28,0),.07,.05,dark)}magnet.drum(new V(-.12,1.28,0),new V(.12,1.28,0),.17,brassy,{sides:14})
      this.magnet.add(magnet.mesh(metal,'Magnet'))
      this.cable=new T.Mesh(unit(.05,dark),metal);this.cable.name='Crane cable'
      this.swing.add(this.cable,this.magnet)
      this.cart.add(this.swing);this.swing.position.y=top+1.0
      this.bridge.add(this.cart);this.outdoor.add(this.bridge)
      this.boxes=run.trail.docks.crane.boxes.map(b=>{const m=container(b.tint).mesh(metal,'Container');this.outdoor.add(m);return m})
      // Where the magnet would come down.
      const frame=new Smith(613),w=1.44
      for(const a of [-1,1])for(const b of [-1,1]){frame.solid(new V(a*(w-.34),.02,b*w),X,Y,Z,.40,.02,.06,0xffd98a);frame.solid(new V(a*w,.02,b*(w-.34)),X,Y,Z,.06,.02,.40,0xffd98a)}
      for(let i=0;i<4;i++){const a=i*TAU/4;frame.solid(new V(Math.cos(a)*.36,.02,Math.sin(a)*.36),new V(Math.cos(a),0,Math.sin(a)),Y,new V(-Math.sin(a),0,Math.cos(a)),.18,.02,.045,0xffd98a)}
      const spot=frame.mesh(lit(u,this.aim),'Under the magnet');spot.userData.noShade=true
      this.mark.add(spot);this.outdoor.add(this.mark)
      // ----------------------------------------------------- the great shutter
      const slat=new Smith(620),wide=mouth.x1-mouth.x0,tall=mouth.y1-mouth.y0,rows=13
      for(let i=0;i<rows;i++){const y=mouth.y0+tall*(i+.5)/rows,k=i%2?.0:.05;for(const z of [-1,1])slat.box(mouth.x0+.1,mouth.x1-.1,hall.n+.55+z*.10-.05,hall.n+.55+z*.10+.05+k,y-tall/rows/2+.012,y+tall/rows/2-.012,i===0?iron:i%4===2?0xc8892b:steel)}
      slat.box(mouth.x0+wide*.5-.30,mouth.x0+wide*.5+.30,hall.n+.72,hall.n+.80,mouth.y0+.35,mouth.y0+.46,dark)
      this.slats.add(slat.mesh(metal,'Great shutter'))
      const lights=signal(u,realm.paint,this.signals);lights.position.copy(at(35,hall.n+hall.wall+.12,28.42))
      this.both.add(this.slats);this.outdoor.add(lights)
      // ------------------------------------------------------------ the parcels
      this.parcels=new T.InstancedMesh(realm.fittings.crateShape,crate,run.trail.docks.belts.crates.length)
      this.parcels.setColorAt(0,new T.Color(1,1,1));for(let i=0;i<this.parcels.count;i++)this.parcels.setColorAt(i,new T.Color().setScalar(.86+.24*((i*.618)%1)))
      this.parcels.name='Parcels';this.both.add(this.parcels)
      // ------------------------------------------------------------ the barrels
      const shape=barrel(),many=run.trail.docks.barrels.list.length*2
      const keg=(geo:T.BufferGeometry,m:T.Material,name:string)=>{const i=new T.InstancedMesh(geo,m,many);i.name=name;this.outdoor.add(i);return i}
      this.kegs={staves:keg(shape.staves,board,'Barrels'),hoops:keg(shape.hoops,metal,'Hoops')}
      const stave=new Smith(630);stave.solid(new V(),X,Y,Z,.42,.07,.022,wood)
      this.shards=new T.InstancedMesh(stave.geometry(),board,run.trail.docks.barrels.list.length*9);this.shards.name='Staves';this.outdoor.add(this.shards)
      for(const m of [this.kegs.staves,this.shards]){for(let i=0;i<m.count;i++)m.setColorAt(i,new T.Color().setScalar(.84+.3*((i*.618)%1)))}
      for(const m of [this.parcels,this.kegs.staves,this.kegs.hoops,this.shards]){m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
      // ------------------------------------------------- the basket in the hatch
      const {hoist}=run.trail.docks,cx=(hoist.x0+hoist.x1)/2,cn=(hoist.n0+hoist.n1)/2,hx=(hoist.x1-hoist.x0)/2,hn=(hoist.n1-hoist.n0)/2,tub=new Smith(640),rim=new Smith(641)
      for(let i=0;i<7;i++)tub.solid(new V(0,-.05,-hn+(i+.5)*2*hn/7),X,Y,Z,hx,.05,hn/7-.012,ink(0x9a7444).clone().multiplyScalar(.86+.2*((i*.618)%1)))
      for(const z of [-hn,hn])tub.solid(new V(0,.20,z),X,Y,Z,hx,.18,.035,0x7a5636);tub.solid(new V(hx,.20,0),Z,Y,X,hn,.18,.035,0x7a5636)
      for(const x of [-hx,hx])for(const z of [-hn,hn]){rim.solid(new V(x,.3,z),X,Y,Z,.06,.48,.06,iron);rim.beam(new V(x,.74,z),new V(0,2.05,0),.035,.035,dark)}
      rim.drum(new V(-.1,2.1,0),new V(.1,2.1,0),.11,steel,{sides:12});for(const x of [-hx*.6,hx*.6])rim.solid(new V(x,-.14,0),X,Y,Z,.07,.06,hn,iron)
      this.basket.add(tub.mesh(crate,'Basket'),rim.mesh(post,'Basket iron'));this.basket.position.copy(at(cx,cn,upper))
      const cord=new T.Mesh(unit(.03,dark),metal);cord.name='Basket rope';this.ties.push(cord)
      for(const n of [hatch.n0-.35,hatch.n1+.35]){still.box(cx-.13,cx+.13,n-.13,n+.13,upper,upper+4.1,iron);still.box(cx-.26,cx+.26,n-.26,n+.26,upper,upper+.14,iron)}
      still.girder(at(cx,hatch.n0-.6,upper+4.2),at(cx,hatch.n1+.6,upper+4.2),.26,.4,0x8b6a34)
      const roll=new Smith(642);roll.drum(at(-.1,0,0),at(.1,0,0),.34,bronze,{sides:18});roll.drum(at(-.13,0,0),at(.13,0,0),.10,dark,{sides:8});for(let i=0;i<5;i++){const a=i/5*TAU;roll.beam(at(.11,0,0),at(.11,Math.cos(a)*.3,Math.sin(a)*.3),.04,.03,dark)}
      this.wheel.position.copy(at(cx,cn,upper+3.7));this.wheel.add(roll.mesh(metal,'Pulley'));for(const x of [-.2,.2])still.box(cx+x-.03,cx+x+.03,cn-.1,cn+.1,upper+3.6,upper+4.05,iron)
      this.outdoor.add(this.basket,cord,this.wheel)
      // -------------------------------------------------------------- the lines
      for(const o of run.book.places){
         if(o.kind!=='line')continue
         const line=Array.from({length:25},(_,i)=>rope(o,i/24)),way=new V().subVectors(o.to!,o.at).setY(0).normalize(),side=new V(-way.z,0,way.x)
         still.tube([line[0].clone().addScaledVector(way,-.9),...line,line[24].clone().addScaledVector(way,.9)],.032,0x6b5a48,{turn:.1,sides:6,steps:1})
         // A gallows at either end, wide enough to run through.
         const gallows=(p:V,back:number,foot:number)=>{const c=p.clone().addScaledVector(way,back);for(const k of [-1,1]){const f=c.clone().addScaledVector(side,k*.98);still.beam(f.clone().setY(foot),f.clone().setY(c.y+.12),.17,.17,iron);still.beam(f.clone().setY(c.y-.62),f.clone().addScaledVector(side,-k*.5).setY(c.y),.09,.09,iron)}still.beam(c.clone().addScaledVector(side,-1.16),c.clone().addScaledVector(side,1.16),.2,.24,0x8b6a34);still.drum(c.clone().addScaledVector(side,-.1),c.clone().addScaledVector(side,.1),.16,bronze,{sides:12})}
         if(o.id!=='mastLine')gallows(line[0],-.9,o.at.y)
         gallows(line[24],.9,o.to!.y)
         const t=trolley(realm.paint);t.rotation.y=Math.atan2(way.x,way.z);this.trolleys.set(o,t);this.outdoor.add(t)
      }
      const fixed=new T.Group();fixed.add(still.mesh(post,'Gallows'));if(boards.count)fixed.add(boards.mesh(board,'Boards'))
      this.outdoor.add(fixed);shades.register(fixed,STILL);shades.register(lights,STILL)
      for(const o of [this.bridge,...this.boxes,this.slats,this.parcels,this.kegs.staves,this.shards,this.basket,this.wheel,...this.trolleys.values()])shades.register(o,LIVE)
   }
   render(t:number){
      const {run,pose,at:p,dir}=this,{docks}=run.trail,{crane,belts,barrels,hoist,lines}=docks,out=this.g.sees.outer
      this.outdoor.visible=out
      const m=this.realm.fittings
      for(const [id,b] of m.belts){b.run.value=belts.run[id];const v=belts.speed[id];if(Math.abs(v)>.4)b.way.value=Math.sign(v)}
      // The shutter runs up into the wall above it.
      this.slats.position.y=docks.gate*(mouth.y1-mouth.y0+.06);this.slats.visible=docks.gate<.995
      this.signals.forEach((s,i)=>{s.value=docks.lights[i]*(1.5+.25*Math.sin(t*3+i))+.04})
      // ---------------------------------------------------------- on the belt
      const {parcels}=this
      parcels.count=0
      let last=-9,first=-9
      belts.crates.forEach((_,i)=>{
         const {d,s}=parcelAt(belts.run.main,i,p)
         if(!belts.awake||d>mainLong+inside)return
         if(Math.abs(d-mainLong)<Math.abs(last))last=d-mainLong
         if(Math.abs(d)<Math.abs(first))first=d
         pose.position.copy(p);pose.rotation.set(0,(i*.7)%.24-.12,0);pose.quaternion.premultiply(this.q0.setFromAxisAngle(X,Math.atan(s.rise)*s.dn));pose.scale.setScalar(parcel);pose.updateMatrix()
         parcels.setMatrixAt(parcels.count++,pose.matrix)
      })
      parcels.instanceMatrix.needsUpdate=true
      const dt=clamp(t-this.was,0,.05);this.was=t
      if(this.g.sees.inner)this.eats.step(dt,last-.31)
      if(out)this.feeds.step(dt,first-.09)
      if(!out)return
      // ------------------------------------------------------------- the crane
      this.bridge.position.z=-crane.n;this.cart.position.x=crane.x
      this.swing.rotation.set(-crane.swayN,0,-crane.swayX)
      const long=top+1.0-crane.y
      this.cable.scale.set(1,long-1.28,1);this.magnet.position.y=-long
      this.boxes.forEach((o,i)=>{
         const b=crane.boxes[i]
         if(b===crane.held){
            // It hangs from the magnet, sway and all.
            dir.set(0,b.y0-(top+1.0),0).applyEuler(this.e.copy(this.swing.rotation))
            o.position.set(crane.x,top+1.0,-crane.n).add(dir);o.rotation.copy(this.swing.rotation)
         }else{o.position.set((b.x0+b.x1)/2,b.y0,-(b.n0+b.n1)/2);o.rotation.set(0,0,0)}
      })
      this.mark.visible=crane.manned
      if(crane.manned){
         const c=crane.cell,n=crane.stack(c.i,c.j).length
         this.mark.position.copy(at(c.x,c.n,upper+n*boxed.tall+.03));this.aim.value=crane.phase==='idle'?1.05+.45*Math.sin(t*4.6):.5
      }
      // ----------------------------------------------------------- the barrels
      const {staves,hoops}=this.kegs,{shards}=this
      let k=0,s=0
      barrels.list.forEach((b,i)=>{
         if(!b.on)return
         if(b.hit<0){
            // A small one is really two, side by side.
            const twin=b.r<.7
            for(const e of twin?[-1,1]:[0]){
               pose.position.set(b.x,b.y+b.r,-63+e*.68);pose.rotation.set(0,0,b.turn+e*.4);const grow=smooth(0,.12,b.age);pose.scale.set(b.r*grow,b.r*grow,twin?.60:1.24);pose.updateMatrix()
               staves.setMatrixAt(k,pose.matrix);hoops.setMatrixAt(k++,pose.matrix)
            }
         }else for(let j=0;j<9;j++){
            const f=b.hit,a=(i*3.1+j*2.4),v=1.2+(j*.618%1)*2.2,h=2.4+(j*.37%1)*2.4,y=b.y+b.r+h*f-6.5*f*f
            pose.position.set(b.x+Math.cos(a)*v*f-.6*f,Math.max(b.y+.03,y),-63+Math.sin(a)*v*f+(j%3-1)*.4);pose.rotation.set(a+f*9*(y>b.y?1:0),j,f*7);pose.scale.setScalar(smooth(1.1,.75,f)*(b.r>.7?1.5:1));pose.updateMatrix();shards.setMatrixAt(s++,pose.matrix)
         }
      })
      staves.count=hoops.count=k;shards.count=s
      staves.instanceMatrix.needsUpdate=hoops.instanceMatrix.needsUpdate=shards.instanceMatrix.needsUpdate=true
      // ------------------------------------------------- the basket, the lines
      this.basket.position.y=hoist.y1;this.wheel.rotation.x=hoist.y1/.34
      const cord=this.ties[0];cord.position.set(this.basket.position.x,this.wheel.position.y-.2,this.basket.position.z);cord.scale.set(1,Math.max(.01,cord.position.y-hoist.y1-2.1),1)
      for(const [o,g] of this.trolleys){
         const riding=lines.ride?.o===o,f=clamp(riding?lines.ride!.at/lines.ride!.long:lines.rest.get(o.id)??0)
         rope(o,f,g.position);rope(o,Math.min(1,f+.02),p).sub(rope(o,Math.max(0,f-.02),dir))
         g.rotation.set(-Math.atan2(p.y,Math.hypot(p.x,p.z)),Math.atan2(p.x,p.z),riding?.05*Math.sin(t*5):0,'YXZ')
      }
   }
}
const brassy=0xc39a3f
void barDrop;void rust;void Belts;void lit
