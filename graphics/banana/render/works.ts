import * as T from 'three'
import {clamp,damp,mix,smooth,type V} from '../../src/math'
import {himself} from '../../src/cast/paint'
import {LIVE,STILL} from '../../src/render/shadow'
import {chest,shield} from '../../berry/render/heritage'
import {roadside} from '../../berry/render/roadside'
import {Treasure} from '../../berry/render/treasure'
import {Sparks} from '../../berry/render/sparks'
import {Boons} from '../../berry/render/boons'
import {attend,moss} from '../../berry/render/moss'
import {wearShield} from '../../src/motion/arms'
import {parasol,underParasol} from '../../berry/actors/parasol'
import {Flights,slingshot,takeAim} from '../../berry/actors/sling'
import {Swordplay} from '../../berry/render/swordplay'
import {deepIn,indoors} from '../stage/plan'
import {inTower} from '../stage/tower'
import {inDepot} from '../stage/depot'
import {Patrol} from '../actors/patrol'
import {Tins} from '../actors/tin'
import {Stampers} from '../actors/stamper'
import type {Place} from '../game/places'
import type {Run} from '../game/run'
import type {Foundry} from './foundry'
import {Machines} from './machines'
import {DeepArt} from './deep'
import {MillArt} from './mill'
import {TowerArt} from './tower'
import {RoofArt} from './roofs'
import {DepotArt} from './depot'
import {Snores} from '../actors/snores'
import {helm,timeClock,whistle} from './aloft'
import {echoTablet} from '../../berry/render/echoStone'
import {airValve,desk,knifeSwitch,paddle,standing,target,valve,winch} from './props'
import type {Realm} from './realm'

// Everything that answers to Vooo, and how it looks while it does.
export class Works{
   readonly root=new T.Group()
   readonly treasure:Treasure
   readonly sparks:Sparks
   readonly patrol:Patrol
   readonly tins:Tins
   readonly flights:Flights
   readonly machines:Machines
   readonly mill:MillArt
   readonly deep:DeepArt
   readonly tower:TowerArt
   readonly roofs:RoofArt
   readonly depot:DepotArt
   private snores:Snores
   readonly stampers:Stampers
   readonly boons:Boons
   readonly props=new Map<Place,T.Group>()
   private homes=new Map<Place,'inner'|'outer'|'deep'|'tower'|'depot'>()
   private buckler:T.Mesh
   private fork:T.Group
   private shade:T.Group
   private sword:Swordplay
   private still=new T.Group()
   private was=0
   constructor(readonly g:Foundry,readonly run:Run,readonly realm:Realm){
      const {u,shades,scene}=g,{book}=run
      this.root.name='Works'
      for(const o of book.places){
         this.homes.set(o,this.side(o.at))
         const prop=this.make(o)
         if(!prop)continue
         if(o.angle!==undefined)prop.rotation.y=o.angle
         prop.position.copy(o.at)
         this.still.add(prop)
         this.props.set(o,prop)
      }
      this.treasure=new Treasure(u,book.items)
      const cream=0xfff1cf,amber=0xffc95e,rust=0xc9702f
      this.sparks=new Sparks(u,{doubleJump:[21,.49,1.41,.044,cream,amber],boing:[20,.6,1.7,.052,cream,amber],crumble:[16,.5,2.4,.06,0xd6a05a,cream],stomp:[17,.48,1.83,.059,amber,cream],
         pebbleTink:[7,.3,1.1,.035,cream,amber],pebbleHit:[14,.42,1.9,.05,cream,rust],ignite:[26,.62,2.2,.05,0xbff0b0,cream],thud:[18,.5,2.5,.06,0xd9c9a4,cream],respawn:[26,.8,1.5,.06,cream,amber],sling:[4,.2,.8,.024,cream,cream],splash:[46,.95,2.6,.085,0xeaf6f4,0x9fd6d2]})
      this.patrol=new Patrol(u,run.patrol,run.peels)
      this.tins=new Tins(u,run.tins);this.snores=new Snores(u,[...run.patrol,...run.tins].filter(o=>o.def.shift));this.root.add(this.snores.mesh)
      this.flights=new Flights(u)
      this.machines=new Machines(g,run,realm);this.mill=new MillArt(g,run,realm);this.deep=new DeepArt(g,run,realm);this.tower=new TowerArt(g,run,realm);this.roofs=new RoofArt(g,run,realm);this.depot=new DepotArt(g,run,realm);this.stampers=new Stampers(u,run.stampers)
      // On his back, a little below the case, where whoever follows him sees it.
      this.tower.tag.position.set(.10,-.13,-.215);g.room.hero.rig.chest.add(this.tower.tag)
      this.buckler=shield(u);this.fork=slingshot(u);this.shade=parasol(u)
      g.room.hero.node.add(this.buckler,himself(this.fork),himself(this.shade))
      shades.register(this.buckler,LIVE);shades.register(this.shade,LIVE)
      this.boons=new Boons(u,run,g.room.hero,this.buckler)
      this.sword=new Swordplay(u,run,g.room.hero,shades,{here:true})
      this.root.add(this.roofs.root,this.depot.root,this.sword.root,this.still,this.treasure.root,this.sparks.mesh,this.patrol.root,this.tins.root,this.flights.root,this.boons.root,this.machines.outdoor,this.machines.both,this.mill.root,this.deep.root,this.tower.root,this.stampers.root)
      scene.add(this.root)
      shades.register(this.still,STILL)
      shades.register(this.patrol.root,LIVE);shades.register(this.tins.root,LIVE);shades.register(this.stampers.root,LIVE)
   }
   private make(o:Place):T.Group|undefined{
      // The lens looks through all of them, and so they make way for it.
      const {u}=this.g,paint=this.realm.paint,p={...paint,iron:paint.post,board:paint.crate}
      switch(o.kind){
         case 'chest':return chest(u)
         case 'sign':return roadside.woodSign(u,o.mark??0)
         case 'lantern':return roadside.lantern(u)
         case 'stall':return moss(u,this.run.journal.reach)
         case 'switch':return knifeSwitch(u,p)
         case 'console':return desk(u,p)
         case 'valve':return valve(u,p)
         case 'winch':return winch(u,p)
         case 'air':return airValve(u,p)
         // The fourth one hangs in the roots, and they are drawn elsewhere.
         case 'wheel':return o.id==='wheelF'?undefined:standing(u,p,o.id==='wheelM'?'M':'S')
         case 'target':return target(p,u)
         case 'punch':return timeClock(u,this.realm.stuffs)
         case 'flap':return helm(u,this.realm.stuffs)
         case 'songGate':return whistle(u,this.realm.stuffs)
         case 'tablet':return echoTablet(u,4)
         // On the outer wall, and it looks north.
         case 'paddle':{const g=paddle(p,u);g.rotation.y=Math.PI;return g}
      }
   }
   // Is this on the side of the wall the eye can see?
   private side=(at:V)=>inTower(at.x,-at.z,at.y+.5)?'tower':inDepot(at.x,-at.z,at.y+.5)?'depot':deepIn(at.x,-at.z,at.y+.5)?'deep':indoors(at.x,-at.z,at.y+.5)?'inner':'outer'
   shows=(at:V)=>this.g.sees[this.side(at)]
   render(t:number){
      const {run,g}=this,eye=g.camera.position,h=run.hero,j=run.journal,{trail}=run,{docks}=trail
      const dt=clamp(t-this.was,0,.1);this.was=t
      this.machines.render(t);this.mill.render(t);this.deep.render(t);this.tower.render(t);this.roofs.render(t);this.depot.render(t)
      if(g.sees.inner)this.realm.bunches.render(t)
      this.sparks.draw(t,g.camera)
      this.treasure.update(run,eye,t,this.shows)
      this.patrol.update(t,eye,this.shows);this.tins.update(t,eye,this.shows);this.snores.update(t,g.camera,this.shows);this.stampers.update(t,eye,this.shows)
      this.flights.render(run,g.camera,dt)
      this.boons.render(t,dt,g.camera)
      this.buckler.visible=!trail.prize
      if(this.buckler.visible)wearShield(this.buckler,g.room.hero.rig,h)
      takeAim(this.fork,g.room.hero,run)
      this.sword.render(t)
      underParasol(this.shade,g.room.hero,run,t)
      for(const [o,prop] of this.props){
         const far=o.kind==='paddle'||o.kind==='switch'||o.kind==='target'?120:80
         prop.visible=o.at.distanceToSquared(eye)<far*far&&g.sees[this.homes.get(o)!]&&!(o.kind==='chest'&&docks.buried(o))
         if(!prop.visible)continue
         const open=trail.unlocked(o),age=run.t-(trail.opened.get(o.id)??-8)
         if(o.kind==='chest'){
            const lid=trail.prize===o?trail.revealAge:age,gleam=prop.userData.gleam
            prop.userData.lid.rotation.x=open?-1.819*smooth(0,.486,lid):0
            gleam.visible=!open
            gleam.position.y=.076*Math.sin(t*3.88)
            gleam.scale.setScalar(.96+.18*Math.cos(t*3.7))
         }
         if(o.kind==='switch'){
            const s=docks.since(o),down=s<0||s===Infinity?0:smooth(.05,.42,s)+.05*Math.sin(clamp((s-.42)*9,0,6.28))*Math.exp(-(s-.42)*5)*Number(s>.42)
            prop.userData.throw(down)
            prop.userData.heat.value=open?1.5+1.5*Math.exp(-Math.max(0,s-.3)*2):.12+.10*Math.sin(t*2.2)
         }
         if(o.kind==='paddle'){
            const {belts}=docks,way=belts.turned?1:-1,f=smooth(0,.42,belts.swung)
            // The arrow swings over, and trembles a little when it gets there.
            const lay=(1+way*(2*f-1))/2*Math.PI
            prop.userData.turn.rotation.z=lay+.14*Math.sin(belts.swung*17)*Math.exp(-belts.swung*3.4)*Number(belts.swung>.3)
            prop.userData.heat.value=trail.aim?.bell===o?1.5+.6*Math.sin(t*9):.55+.25*Math.sin(t*2.4)+1.4*Math.exp(-belts.swung*2)
         }
         if(o.kind==='target'){
            const k=trail.mill.scales.hit[Number(o.id==='floorsB')],still=trail.mill.scales.still
            prop.rotation.x=.5*Math.sin(k*9)*Math.exp(-k*2.4)
            prop.userData.heat.value=trail.aim?.bell===o?1.6+.6*Math.sin(t*9):still&&trail.mill.awake?.7+.3*Math.sin(t*2.4):.12
         }
         if(o.kind==='valve'){
            const i=Number(o.id==='valveB'),k=trail.mill.steam.turned[i],on=trail.mill.steam.open[i]
            prop.userData.turn.rotation.y=(on?1:-1)*2.6*(1-smooth(0,.7,k))
            prop.userData.flag.rotation.z=damp(prop.userData.flag.rotation.z,on?0:-Math.PI/2,7,dt)
            prop.userData.heat.value=trail.aim?.bell===o?1.6+.6*Math.sin(t*9):trail.mill.steam.on?.6+.25*Math.sin(t*2.4):.05
         }
         if(o.kind==='air'){
            const k=trail.tower.age(o.id),on=k>=0
            // Three turns of the wheel, and the needle climbs into the green.
            prop.userData.turn.rotation.z=on?-11*smooth(0,1.5,k):.05*Math.sin(t*1.7)
            prop.userData.needle.rotation.z=on?mix(2.1,-1.5,smooth(.3,1.7,k))+.10*Math.sin(t*11)*Math.exp(-k*.8)+.03*Math.sin(t*5):2.1
            prop.userData.heat.value=on?1.3:.8+.5*Math.sin(t*3)
         }
         if(o.kind==='punch'){
            // The face swings round with the sun, and the bell shakes.
            const {shift}=trail.roofs,k=run.t-(shift.struck.get(o.id)??-9),f=shift.racing?smooth(.1,.9,shift.since):1,goal=shift.night?Math.PI:0
            prop.userData.turn.rotation.z=goal-Math.PI*(1-f)+.10*Math.sin(k*19)*Math.exp(-k*3)
            prop.userData.bell.rotation.set(.34*Math.sin(k*23)*Math.exp(-k*2.6),0,.2*Math.sin(k*17)*Math.exp(-k*2.6))
            prop.userData.heat.value=!shift.on?.05:trail.aim?.bell===o?1.6+.6*Math.sin(t*9):shift.racing?2.2:.7+.35*Math.sin(t*2.4)
         }
         // What is close to the lens fades, and its lights go with it.
         if(prop.userData.small)prop.userData.small.visible=o.at.distanceToSquared(eye)>7
         if(o.kind==='flap'){const k=trail.roofs.age('draft'),on=k>=0;prop.userData.turn.rotation.z=on?-7.6*smooth(0,1.9,k):.04*Math.sin(t*1.4);prop.userData.heat.value=on?.3:.9+.5*Math.sin(t*3)}
         if(o.kind==='songGate'){const k=trail.roofs.age('whistle');prop.userData.heat.value=k>=0?1.2+2*Math.exp(-k*.5):trail.roofs.has('tablet')?.9+.5*Math.sin(t*3):.12;prop.rotation.z=k>=0&&k<3.2?.012*Math.sin(t*61):0}
         if(o.kind==='tablet')prop.userData.awake.value=mix(prop.userData.awake.value,Number(trail.roofs.has('tablet')),.05)
         if(o.kind==='winch'){
            const {tide}=trail.deep
            prop.userData.turn.rotation.x=tide.up?5.2*smooth(0,1.7,tide.wound):5.2*Math.max(0,1-tide.cut*2.4)
            prop.userData.heat.value=tide.up?.10:tide.gate?.3:.7+.4*Math.sin(t*2.4)
         }
         if(o.kind==='wheel'){prop.userData.cog.visible=!open;prop.userData.cog.rotation.z=t*.35;prop.userData.heat.value=open?0:1.1+.4*Math.sin(t*2.6)}
         if(o.kind==='console'){
            const {crane}=docks,[a,b]=prop.userData.levers as T.Group[]
            a.rotation.set(-crane.vn*.09,0,0);b.rotation.set(0,0,-crane.vx*.09)
            prop.userData.heat.value=crane.manned?1.3+.3*Math.sin(t*4):.42+.32*Math.sin(t*2.4)
         }
         if(o.kind==='stall')attend(prop,o,h.p,t,true)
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
}
