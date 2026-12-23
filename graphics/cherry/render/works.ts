import {GoldLeaf} from './encore'
import * as T from 'three'
import {clamp,mix,smooth,type V} from '../../src/math'
import {himself} from '../../src/cast/paint'
import {STILL} from '../../src/render/shadow'
import {chest,shield} from '../../berry/render/heritage'
import {roadside} from '../../berry/render/roadside'
import {Treasure} from '../../berry/render/treasure'
import {Sparks} from '../../berry/render/sparks'
import {Boons} from '../../berry/render/boons'
import {Swordplay} from '../../berry/render/swordplay'
import {attend,moss} from '../../berry/render/moss'
import {Bombs} from '../actors/bombs'
import {carryShield} from '../actors/poses'
import {air} from '../actors/balance'
import {parasol,underParasol} from '../../berry/actors/parasol'
import {Flights,slingshot,takeAim} from '../../berry/actors/sling'
import {lineOf} from '../game/winds'
import {buds} from '../stage/arbour'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import {Clouds} from './clouds'
import {Gales} from './gales'
import type {Heaven} from './heaven'
import {Marvels} from './marvels'
import {echoTablet} from '../../berry/render/echoStone'
import {Revels} from './revels'
import {Waltz} from './waltz'
import {songGate} from './welcome'
import {Wonders} from './wonders'
import {curtain,leafRaft,orchardGate,silverBell,windwell} from './props'
import type {Realm} from './realm'

// Everything that answers to Vooo, and how it looks while it does.
export class Works{
   readonly root=new T.Group()
   readonly treasure:Treasure
   readonly sparks:Sparks
   readonly gold:GoldLeaf
   readonly bombs:Bombs
   readonly clouds:Clouds
   readonly flights:Flights
   readonly marvels:Marvels
   readonly wonders:Wonders
   readonly gales:Gales
   readonly waltz:Waltz
   readonly revels:Revels
   readonly props=new Map<Place,T.Group>()
   readonly leaf:T.Group
   private buckler:T.Mesh
   readonly boons:Boons
   private sword:Swordplay
   private fork:T.Group
   private shade:T.Group
   private still=new T.Group()
   private was=0
   private gate:Place
   constructor(readonly g:Heaven,readonly run:Run,readonly realm:Realm){
      const {u,shades,scene}=g,{book}=run
      this.root.name='Works'
      this.gate=book.get('orchardGate')
      for(const o of book.places){
         const prop=this.make(o)
         if(!prop)continue
         if(o.angle!==undefined)prop.rotation.y=o.hung?0:o.angle
         prop.position.copy(o.at)
         this.still.add(prop)
         this.props.set(o,prop)
      }
      this.leaf=leafRaft(u)
      shades.register(this.leaf,2)
      this.gold=new GoldLeaf(u,run)
      this.root.add(this.gold.mesh)
      this.treasure=new Treasure(u,book.items)
      const pink=0xffb7bd,cream=0xfff1dc,red=0xc42a44
      this.sparks=new Sparks(u,{doubleJump:[21,.49,1.41,.044,cream,pink],spring:[34,.9,2.1,.07,pink,cream],boing:[24,.66,1.7,.056,cream,pink],
         stomp:[17,.48,1.83,.059,red,pink],explode:[12,.5,2.2,.06,cream,pink],pebbleTink:[7,.3,1.1,.035,cream,pink],pebbleHit:[14,.42,1.9,.05,cream,red],
         bellRing:[44,1.5,2.3,.075,0xe9f2ff,cream],splash:[46,.95,2.6,.085,cream,pink],respawn:[26,.8,1.5,.06,cream,pink],sling:[4,.2,.8,.024,cream,cream],shockwave:[38,.6,4.6,.062,0xbfe4ff,cream]})
      this.bombs=new Bombs(u,run.bombs)
      this.clouds=new Clouds(u,run)
      this.flights=new Flights(u)
      this.marvels=new Marvels(g,run,realm)
      this.wonders=new Wonders(g,run,realm)
      this.gales=new Gales(g,run,realm)
      this.waltz=new Waltz(g,run,realm)
      const court_=book.get('songGate')
      this.revels=new Revels(g,run,realm,this.bombs,()=>this.props.get(court_))
      this.buckler=shield(u)
      this.fork=slingshot(u)
      this.shade=parasol(u)
      g.room.hero.node.add(this.buckler,himself(this.fork),himself(this.shade))
      shades.register(this.buckler,2);shades.register(this.shade,2)
      this.boons=new Boons(u,run,g.room.hero,this.buckler)
      this.sword=new Swordplay(u,run,g.room.hero,shades,{ground:(x,z)=>run.floor.surface(x,z,run.trail.rose.chest.at.y+1)})
      this.root.add(this.still,this.leaf,this.treasure.root,this.sparks.mesh,this.bombs.root,this.clouds.root,this.flights.root,this.boons.root,this.sword.root)
      scene.add(this.root)
      shades.register(this.still,STILL)
      shades.register(this.bombs.root,2)
      shades.register(this.clouds.root,2)
   }
   private make(o:Place):T.Group|undefined{
      const {u}=this.g
      switch(o.kind){
         case 'chest':return chest(u)
         case 'bell':return silverBell(u,o)
         // The one on the stump blows out of a flower.
         case 'breeze':return o.needs?undefined:windwell(u,o.asks)
         case 'mushroom':{const g=new T.Group(),m=roadside.spring(u);m.scale.setScalar(1.12);g.add(m);g.userData.cap=m;return g}
         case 'gate':return orchardGate(u)
         case 'curtain':return this.run.limit!==o.area+1?undefined:o.id==='curtain3'?buds(u):curtain(u)
         case 'sign':return roadside.woodSign(u,o.mark??0)
         case 'lantern':return roadside.lantern(u)
         case 'tablet':return echoTablet(u,3)
         case 'songGate':return songGate(u)
         case 'stall':return moss(u,this.run.journal.reach)
      }
   }
   render(t:number){
      const {run,g}=this,eye=g.camera.position,h=run.hero,j=run.journal,{trail}=run
      const dt=clamp(t-this.was,0,.1);this.was=t
      this.wonders.before()
      g.sunny=this.realm.look(trail.unlocked(this.gate))
      this.realm.render(t,eye)
      this.sparks.draw(t,g.camera)
      this.gold.render(t)
      const seen=(at:V)=>this.realm.shows(at)
      this.treasure.update(run,eye,t,seen)
      this.bombs.update(t,eye,seen)
      this.clouds.render(run,t);this.clouds.root.visible=g.sunny
      this.flights.render(run,g.camera,dt)
      this.marvels.render(t,dt);this.wonders.render(t,dt);this.gales.render(t,dt);this.waltz.render(t,dt);this.revels.render(t,dt)
      this.boons.render(t,dt,g.camera)
      this.buckler.visible=!trail.prize
      if(this.buckler.visible)carryShield(this.buckler,g.room.hero,run)
      takeAim(this.fork,g.room.hero,run)
      this.sword.render(t)
      underParasol(this.shade,g.room.hero,run,t,air)
      // The leaf rides nose first and rocks a little with its passenger.
      const s=trail.leaf,yaw=trail.heading
      this.leaf.visible=g.sunny&&s.home.distanceToSquared(eye)<95*95
      this.leaf.position.set(s.x,s.y,-s.n)
      const on=h.grounded&&Math.hypot(h.p.x-s.x,h.p.z+s.n)<1.7&&Math.abs(h.p.y-s.y)<.3
      const px=on?h.p.x-s.x:0,pz=on?h.p.z+s.n:0
      this.leaf.rotation.set(.03*Math.sin(t*1.3)+.05*(Math.cos(yaw)*pz+Math.sin(yaw)*px),yaw,.035*Math.sin(t*1.7+1)-.05*(Math.cos(yaw)*px-Math.sin(yaw)*pz),'YXZ')
      for(const [o,prop] of this.props){
         const far=o.kind==='bell'?150:o.kind==='breeze'?120:80
         prop.visible=o.at.distanceToSquared(eye)<far*far&&(o.area<run.limit||run.limit>4&&(o.kind==='songGate'||o.kind==='tablet'))&&(o.area?seen(o.at):g.sunny||o===this.gate||o.id==='light1')
         if(!prop.visible)continue
         const open=trail.unlocked(o),age=run.t-(trail.opened.get(o.id)??-8)
         if(o.kind==='chest'){
            const lid=trail.prize===o?trail.revealAge:age,gleam=prop.userData.gleam
            prop.userData.lid.rotation.x=open?-1.819*smooth(0,.486,lid):0
            gleam.visible=!open
            gleam.position.y=.076*Math.sin(t*3.88)
            gleam.scale.setScalar(.96+.18*Math.cos(t*3.7))
         }
         if(o.kind==='breeze')prop.userData.heat.value=1+.8*Math.sin(t*2)*Number(!trail.ride)
         if(o.kind==='mushroom'){
            const cap=prop.userData.cap as T.Object3D,hit=trail.ride?.vent===o?trail.ride.age:9
            const q=hit<.9?Math.exp(-hit*5)*Math.cos(hit*24):.02*Math.sin(t*2.2)
            cap.scale.set(1.12*(1+.22*q),1.12*(1-.42*q),1.12*(1+.22*q))
         }
         if(o.kind==='gate'){
            prop.userData.move(open?smooth(.5,2.5,age):0)
            ;(prop.userData.lights as {value:number}[]).forEach((l,i)=>{
               const on=j.flags.has(o.needs![i]),rung=run.t-(trail.opened.get(o.needs![i])??-9)
               l.value+=((on?1.05+1.6*Math.exp(-rung*1.4):.06+.03*Math.sin(t*1.7))-l.value)*.12
            })
         }
         if(o.kind==='bell'){
            const wave=open?Math.exp(-age*1.35)*Math.sin(8.4*age):0,ready=trail.armed
            prop.userData.heat.value=open?.6+Math.abs(wave)*3.4:ready?.9+.5*Math.sin(t*3.4):.3+.12*Math.sin(t*1.6)
            // It answers to the side it was struck from.
            const dx=o.at.x-h.p.x,dz=o.at.z-h.p.z,l=Math.max(1,Math.hypot(dx,dz)),still=.035*Math.sin(t*1.25+o.at.x)
            ;(prop.userData.swing as T.Object3D).rotation.set(.62*wave*dz/l+still,0,-.62*wave*dx/l+still*.6)
         }
         if(o.kind==='stall')attend(prop,o,h.p,t,!run.jan.battling)
         if(o.kind==='tablet')prop.userData.awake.value=j.flags.has('tablet')?1.35+.25*Math.sin(t*2.6):.38+.16*Math.sin(t*1.7)
         if(o.kind==='lantern')prop.userData.lit.value=mix(prop.userData.lit.value,Number(open||j.completed>o.area),.08)
         if(o.kind==='sign'||o.kind==='lantern'){
            // Tuck small posts away when they stand between the lens and Vooo.
            const dx=h.p.x-eye.x,dz=h.p.z-eye.z,x=o.at.x-eye.x,z=o.at.z-eye.z
            const f=Math.max(0,(x*dx+z*dz)/Math.max(.01,dx*dx+dz*dz))
            const side=Math.hypot(x-f*dx,z-f*dz),up=eye.y+(h.p.y+.941-eye.y)*f-o.at.y
            const clear=f>=1?1:Math.max(smooth(.357,.85,side),smooth(1.534,2.429,up))
            const show=Math.min(clear,smooth(.53,1.37,Math.hypot(x,z,o.at.y+1.086-eye.y)))
            prop.position.y=o.at.y-1.971*(1-show)
            prop.visible=show>.012
         }
      }
   }
   // The line a petal stream follows, for tests and for the chart.
   line(o:Place){return lineOf(o)}
}

