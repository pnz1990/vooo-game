import * as T from 'three'
import {V,smooth,clamp} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import {STILL} from '../../src/render/shadow'
import type {Fields} from '../../src/render/field'
import {chest,shield} from '../../berry/render/heritage'
import {roadside} from '../../berry/render/roadside'
import {echoTablet} from '../../berry/render/echoStone'
import {Treasure} from '../../berry/render/treasure'
import {attend,moss,twice} from '../../berry/render/moss'
import {Tools} from '../../berry/render/tools'
import {Swordplay} from '../../berry/render/swordplay'
import {Boons} from '../../berry/render/boons'
import {Sparks} from '../../berry/render/sparks'
import {wearShield} from '../../src/motion/arms'
import {Blazes,Triplets} from '../actors/flame'
import {colonnades,soffit,teeth} from '../stage/basalt'
import {skyGardens,bluffs} from '../stage/aerie'
import {trestles} from '../../src/environment/trestles'
import {spans} from '../stage/gardens'
import {orchard} from '../stage/orchard'
import {flora} from '../stage/flora'
import {indoors} from '../stage/mountain'
import {crags} from '../stage/scrub'
import {vaults} from '../stage/vaults'
import {vista} from '../stage/vista'
import {workings} from '../stage/workings'
import {flight} from '../game/flight'
import {available} from '../game/journal'
import {ropes,type Run} from '../game/run'
import type {Place} from '../game/places'
import {crust} from './ash'
import {Ferry,belfry,pier} from './ferry'
import {Foundry} from './foundry'
import {fence} from './fence'
import type {Forge} from './forge'
import {Molten,molten} from './molten'
import {afloat,boulder,columns,drum,emberGate,groove,plate,smelterGate,steam,type Afloat} from './props'

function rope(u:Fields,wide:number){
   const b=new Draft(),root=new T.Group()
   for(const s of [-1,1])piping(b,[new V(s*wide,-.3,0),new V(s*wide,.62,0),new V(s*wide*.985,1.16,0)],.075,0x4c332c,8,4)
   const line=Array.from({length:13},(_,i)=>{const f=i/6-1;return new V(f*wide,1.06-.3*(1-f*f),.02)})
   piping(b,line,.03,0xd9a55c,6,2)
   for(let i=1;i<12;i++){
      const p=line[i],c=new T.Color([0xffb03c,0x2c7f80,0xd84a35][i%3]),k=b.count
      b.point(p.clone().add(new V(-.13,0,.02)),c);b.point(p.clone().add(new V(.13,0,.02)),c);b.point(p.clone().add(new V(0,-.36,.03)),c)
      b.triangle(k,k+2,k+1)
   }
   root.add(b.mesh(celPaint(u),'Roped off'))
   return root
}

// Everything that stands on the mountain, and how it answers the run.
export class Works{
   readonly root=new T.Group()
   readonly treasure:Treasure
   private boons:Boons
   private tools:Tools
   private sword:Swordplay
   private was=0
   readonly sparks:Sparks
   readonly splash:Molten
   readonly blazes:Blazes
   readonly trio:Triplets
   readonly ferry:Ferry
   readonly foundry:Foundry
   private fence:ReturnType<typeof fence>
   readonly props=new Map<Place,T.Group>()
   private drifting:Afloat[]=[]
   private stones:T.Group[]=[]
   private buckler:T.Mesh
   private still=new T.Group()
   private roofs:T.Group
   constructor(readonly g:Forge,readonly run:Run){
      const {u}=g,{book}=run
      const land=new T.Group()
      const taken=(x:number,n:number,r:number)=>
         book.slabs.some(s=>Math.hypot(x-s.x,n-s.n)<s.w+r)||book.places.some(o=>Math.hypot(x-o.at.x,n+o.at.z)<r+.6)
      // Whoever rides on steam under a roof needs a hole between its teeth.
      const rides=book.places.filter(o=>o.kind==='vent'&&!o.ferry&&o.target).flatMap(o=>Array.from({length:41},(_,k)=>flight(new V(),o.at,o,k/40).clone()))
      const flown=(x:number,n:number,r:number)=>taken(x,n,r)||rides.some(q=>Math.hypot(x-q.x,n+q.z)<1)
      const built=workings(u)
      land.add(trestles(u,spans),vaults(crust(u),soffit(u)),crags(u,taken),built.solid)
      const dress=new T.Group()
      const comb=colonnades(u,taken,g.solids.posts)
      this.roofs=comb.roofs
      dress.add(comb.root,comb.roofs,teeth(u,flown),built.root,skyGardens(u),bluffs(u,g.solids.posts))
      g.solids.cliffs(g.terraces,new T.Box3(new V(-82,-3,-160),new V(60,45,119)))
      for(const s of g.solids.posts)run.floor.add(s)
      g.solids.add(land)
      g.solids.dress(dress,/^(Stalactites|Pit props|Arch stones|Bronze and indigo|Cedar spars)$/,at=>at.y>run.floor.land(at.x,at.z,at.y)+.6)
      const grass=flora(u,taken),fruit=orchard(u,g.solids,(x,n)=>book.places.some(o=>o.kind==='vent'&&Math.hypot(x-o.at.x,n+o.at.z)<(o.ferry?1.72:1.3)))
      grass.add(fruit)
      g.shades.register(fruit,STILL)
      const ridges=vista(u)
      g.scene.add(land,dress,grass,molten(u),ridges)
      g.visibility.cut(ridges.children[0] as T.Mesh,54,.24)
      g.visibility.register(grass,dress)
      g.visibility.subdivide(g.terraces,land,dress)
      g.shades.register(land,STILL)
      g.shades.register(built.root,STILL)
      this.foundry=new Foundry(u,book.slabs)
      g.scene.add(this.foundry.root)
      g.solids.dress(this.foundry.root,/^(Furnace lantern|Pipe arch)$/)
      g.visibility.subdivide(this.foundry.root)
      for(const s of book.slabs){
         if(s.note)continue
         if(s.kind==='column'){
            const c=columns(u,s)
            this.still.add(c)
            g.solids.add(c)
         }else{
            const a=afloat(u,s)
            this.drifting.push(a)
            this.root.add(a.root)
            g.shades.register(a.root,2)
         }
      }
      for(const s of run.trail.stones){
         const m=boulder(u)
         this.stones.push(m);this.root.add(m)
         this.still.add(groove(u,s.def.from,s.def.to))
         g.shades.register(m,2)
      }
      let index=0
      for(const o of book.places){
         const prop=this.make(o,index++)
         if(o.angle!==undefined)prop.rotation.y=o.angle
         prop.position.copy(o.at)
         this.still.add(prop)
         this.props.set(o,prop)
         g.solids.dress(prop,/^(Gate posts|Capitals|Carved slate|Belfry beam|Hearth post)$/)
      }
      const barrier=ropes[run.limit-1]
      if(barrier&&run.limit<available){
         const r=rope(u,barrier.wide)
         r.position.set(barrier.x,barrier.y,-barrier.n);r.rotation.y=barrier.yaw
         this.still.add(r)
      }
      this.treasure=new Treasure(u,book.items)
      this.sparks=new Sparks(u,{ignite:[26,.9,1.5,.07,0xfff0d0,0xffb060],fizzle:[22,.9,1.2,.07,0xff8a2a,0xffe08a],
         crumble:[26,.8,1.7,.08,0xa07a62,0xff8a3a],grind:[5,.4,.9,.04,0xc49a70,0xffc070],thud:[24,.7,2.1,.07,0xc49a70,0xffd98a],
         zoomRev:[14,.4,1.5,.05,0xffc04a,0xff6a1e],zoomGo:[20,.5,1.9,.06,0xffe08a,0xff5a1e],spit:[7,.3,.9,.04,0xffe08a,0xffa040],
         shockwave:[34,.7,3.4,.08,0xffd257,0xff7a24],doubleJump:[21,.49,1.41,.044,0xffefb5,0xffb35c]})
      this.splash=new Molten(u)
      this.blazes=new Blazes(u,run.enemies)
      this.trio=new Triplets(u,run.jan)
      this.ferry=new Ferry(u)
      g.scene.add(this.ferry.node)
      g.shades.register(this.ferry.node,2)
      this.fence=fence(u)
      this.buckler=shield(u)
      g.room.hero.node.add(this.buckler)
      this.boons=new Boons(u,run,g.room.hero,this.buckler)
      this.tools=new Tools(u,run,g.room.hero,g.shades,1)
      this.sword=new Swordplay(u,run,g.room.hero,g.shades,{ground:(x,z)=>run.floor.surface(x,z,run.trail.rose.chest.at.y+1)})
      g.shades.register(this.buckler,2)
      this.root.add(this.still)
      g.scene.add(this.root,this.treasure.root,this.boons.root,this.tools.root,this.sword.root,this.sparks.mesh,this.splash.root,this.blazes.root,this.trio.root,this.fence.mesh)
      g.shades.register(this.still,STILL)
      g.shades.register(this.blazes.root,2)
      g.shades.register(this.trio.root,2)
   }
   private make(o:Place,i:number):T.Group{
      const {u}=this.g
      switch(o.kind){
         case 'chest':return chest(u)
         case 'switch':return plate(u,o)
         case 'bell':return o.id==='lowDrum'?drum(u):belfry(u,o.id==='sunBell')
         case 'vent':return o.ferry?pier(u):steam(u,o,i)
         case 'gate':return o.id==='songGate'?emberGate(u):smelterGate(u,o)
         case 'tablet':return echoTablet(u,2)
         case 'home':return drum(u)
         case 'sign':return roadside.woodSign(u,o.mark??0)
         case 'lantern':return roadside.lantern(u)
         case 'stall':return moss(u,this.run.journal.reach)
      }
   }
   render(t:number){
      const {run,g}=this,eye=g.camera.position,h=run.hero,j=run.journal
      this.ferry.draw(run)
      this.foundry.draw(run,eye,t)
      this.roofs.visible=!indoors(eye.x,-eye.z,eye.y)
      this.splash.draw(run.spill)
      this.sparks.draw(t,g.camera)
      this.treasure.update(run,eye,t)
      this.blazes.update(t,eye)
      this.trio.root.visible=run.jan.p.distanceToSquared(eye)<58*58&&run.limit===available
      if(this.trio.root.visible)this.trio.pose(t)
      // The song lets the fire down, and the way in stands open behind it.
      const fire=this.fence,heard=run.trail.opened.get('songGate')
      fire.level.value=heard===undefined?1:1-smooth(.35,2.3,run.t-heard)
      fire.mesh.visible=fire.level.value>0&&eye.distanceToSquared(this.run.jan.gift)<75*75
      // The drum gives the mountain its pulse back.
      const heat=g.ash.beat,phase=t*2%4
      heat.value=j.flags.has('home')?Math.exp(-(phase%1)*3.2)*(phase<1||phase>=1&&phase<2||phase>=3?1:.25):Math.max(0,1-(run.t-run.jan.phraseAt))
      this.buckler.visible=!run.trail.prize
      if(this.buckler.visible)wearShield(this.buckler,g.room.hero.rig,h)
      const dt=clamp(t-this.was,0,.1);this.was=t
      this.boons.render(t,dt,g.camera)
      this.tools.render(t,dt,g.camera);this.sword.render(t)
      run.trail.stones.forEach((s,i)=>{
         const m=this.stones[i]
         m.position.copy(s.p)
         m.rotation.y=.01*Math.sin(s.along*30)
      })
      for(const {slab:s,root,heat} of this.drifting){
         root.visible=s.home.distanceToSquared(eye)<70*70
         const age=s.touched<0?-1:run.t-s.touched
         root.position.set(s.x,s.y,-s.n)
         heat.value=s.kind==='raft'?.4:s.kind==='swing'?0:.12
         if(s.kind==='swing'){
            // Hang true: tilt the chains toward a pivot that never moves.
            root.position.set(s.x,s.y,-s.n)
            root.rotation.set((s.home.z+s.n)/-4.6*-1,0,(s.x-s.home.x)/4.6)
         }
         if(age>=0){
            const fall=Math.max(0,age-.62),back=smooth(2.7,3.4,age)
            heat.value=1.6*smooth(0,.6,age)*(1-back)
            root.position.x+=age<.62?.025*Math.sin(t*61):0
            root.position.y+=age<2.7?-5.5*fall*fall:-2.2*(1-back)
            if(age<2.7&&fall>.7)root.visible=false
         }
      }
      for(const [o,prop] of this.props){
         prop.visible=o.at.distanceToSquared(eye)<(o.kind==='vent'?95*95:70*70)&&!(o.kind==='stall'&&twice(o,this.props.keys(),g.camera))
         if(!prop.visible)continue
         if(o.kind==='stall')attend(prop,o,h.p,t,!run.jan.battling)
         const open=run.trail.unlocked(o),age=run.t-(run.trail.opened.get(o.id)??-8)
         if(o.kind==='chest'){
            const lid=run.trail.prize===o?run.trail.revealAge:age,gleam=prop.userData.gleam
            prop.userData.lid.rotation.x=open?-1.819*smooth(0,.486,lid):0
            gleam.visible=!open
            gleam.position.y=.076*Math.sin(t*3.88)
            gleam.scale.setScalar(.96+.18*Math.cos(t*3.7))
         }
         if(o.kind==='switch')prop.userData.knob.position.y=open?-.133*smooth(0,.276,age):0
         if(o.kind==='vent')prop.userData.on.value+=((run.trail.ready(o)?1:.0)-prop.userData.on.value)*.06
         if(o.kind==='tablet')prop.userData.awake.value=Number(j.flags.has('ember'))
         if(o.id==='songGate')prop.userData.move(open?smooth(.06,1.4,age):0)
         else if(o.kind==='gate'){
            const f=open?smooth(.2,1.7,age):0
            prop.position.y=o.at.y+4.2*f
            prop.visible=f<.99
            ;(prop.userData.lights as {value:number}[]).forEach((l,i)=>{l.value+=(Number(j.flags.has(o.needs![i]))-l.value)*.08})
         }
         if(o.kind==='bell'){
            const wave=open?Math.exp(-age*2.1)*Math.sin(11.5*age):0
            const heat=open?.49+Math.abs(wave)*3.7:run.trail.ready(o)?.86+.37*Math.cos(t*4.7):.085
            if(o.id==='lowDrum'){
               prop.userData.warm.value=heat
               prop.userData.head.position.y=-.091*wave
            }else{
               prop.userData.heat.value=heat
               prop.userData.swing.rotation.x=-.59*wave+.027*Math.sin(t*2.7)
            }
         }
         if(o.kind==='home'){
            const on=j.flags.has('home'),hit=on?Math.exp(-(phase%1)*6):0
            prop.userData.warm.value=on?.5+hit:.08
            prop.userData.head.position.y=-.03*hit
         }
         if(o.kind==='lantern')prop.userData.lit.value=Number(open||j.completed>o.area)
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
