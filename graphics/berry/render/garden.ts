import * as T from 'three'
import { V,clamp,rng,TAU,smooth } from '../../src/math'
import { Draft } from '../../src/art/mesh'
import { loft } from '../../src/art/loft'
import { meadowMaterial,tuft,starflower } from '../../src/art/meadow'
import { sweep,ring,timber } from '../../src/art/sweep'
import { material } from '../../src/render/surface'
import { stone } from '../../src/art/rock'
import { STILL } from '../../src/render/shadow'
import type { Fields } from '../../src/render/field'
import type { Gallery } from '../../src/render/gallery'
import { heightAt,type Shelf,type Place } from '../game/places'
import type { Run } from '../game/run'
import { roadside } from './roadside'
import {garlands} from '../stage/garlands'
import {switchbacks} from '../stage/terraces'
import {mill} from '../stage/mill'
import {uplands} from '../stage/uplands'
import {shore} from '../stage/shore'
import {glade} from '../stage/woodland'
import {greatBoughs} from '../stage/boughs'
import { fieldBanks } from '../stage/banks'
import { strawberryRows } from '../stage/berries'
import { sentinel } from '../stage/oldTree'
import { hollowHill } from '../stage/hollow'
import { Verge } from '../../src/environment/verge'
import { southernCrags } from '../stage/crags'
import { Treasure } from './treasure'
import {Boons} from './boons'
import {dapple} from './dapple'
import { Fire } from './fire'
import { Sparks } from './sparks'
import { Pods } from '../actors/pod'
import { chest,brazier,portcullis,shield,web,pressurePlate } from './heritage'
import {echoTablet,singingVines} from './echoStone'
import {gardenDoor,musicDoor,seal} from './seals'
import {flowerWind,windSeal} from './air'
import { poppy } from './poppy'
import {nursery} from './nursery'
import {courtArt} from './court'
import {keeper} from '../actors/jan'
import {Splash} from './splash'
import {wearShield} from '../actors/arms'
import { Bites } from '../actors/fruit'
import {attend,moss,twice} from './moss'
import {Tools} from './tools'
import {Swordplay} from './swordplay'

function shelf(u:Fields,s:Shelf,verge:Verge){
 const root=new T.Group(),turf=new Draft(),veins=new Draft(),rock=new Draft(),stems=new Draft(),flowers=new Draft()
 root.name='Hanging turf · '+s.id
 const r=rng(s.id.length*493+16)
 const {x,y,n,w,d}=s
 const elevation=(x:number,n:number)=>heightAt(s,x,n)-y
 const colour=new T.Color(0xbcc468)
 const norm=new V(0,1,0)
 const narrow=s.kind==='step',sides=narrow?36:64,layers=narrow?5:13
 for(let j=0;j<=layers;j++)for(let i=0;i<=sides;i++){
   const f=(j+.001)/(layers+.001),a=TAU*i/sides
   const mod=f*(1+f**4*(.016*Math.cos(a*9)+.007*Math.sin(13*a)))
   const point=new V(Math.cos(a)*w*mod,0,Math.sin(a)*d*mod)
   point.y=elevation(x+point.x,n-point.z)-.044*f**12
   turf.point(point,colour.clone().multiplyScalar(.759+.203*Math.sin(point.x*1.86)+.079*Math.cos(point.z*6.6)),a,f,1,0,0,norm)
 }
 turf.join(0,sides,layers)
 loft(rock,[[-1.45,0,0],[-1.33,.51*w,.39*d],[-1.07,.74*w,.79*d],[-.727,.831*w,.89*d],
   [-.373,.968*w,.966*d],[-.186,1.015*w,1.019*d],[-.074,1.002*w,1.002*d],[-.081,.927*w,.943*d]],0x797581,
   {segments:63,steps:2,deform:(p,a,h)=>{
      const ridge=(.065*Math.cos(a*9)+.091*Math.sin(a*13-.28*p.y)+.043*Math.sin(a*27))*Math.min(1,-h*3)
      p.x+=ridge*Math.sin(a);p.z+=ridge*Math.cos(a)
      p.y+=elevation(x+p.x,n-p.z)+Math.sin(a*13+1.07)*Math.min(.126,-h*.21)
   },pigment:(c,a,h)=>{if(h>-.236+.081*Math.cos(21*a))c.set(0x749443)}})
 for(let i=0;i<(narrow?6:16);i++){
   const a=TAU*(i+r())/16
   const dx=Math.sin(a),dz=Math.cos(a)
   const pt=(offset:number,h:number)=>new V(dx*(w+offset),h,(d+offset)*dz)
   const foot=pt(-.227,-r(1.33,2.25))
   sweep(veins,[ring(pt(-.5,-.1),.094),ring(pt(.11,-.29),.077),
      ring(pt(-.092,-.76),.043),ring(foot,.006)],new T.Color(0x664935),{sides:7,divisions:7})
 }
 for(let j=0;j<(narrow?24:159);j++){
   const a=r(0,TAU),f=.21+.781*Math.sqrt(r())
   const point=new V(Math.cos(a)*w*f,0,Math.sin(a)*d*f)
   point.y=elevation(x+point.x,n-point.z)-.043
   if(r()<.168)starflower(flowers,stems,point,r,r(.187,.347),r(.031,.081),false)
   tuft(stems,point,r,r(.09,.317)*f,9,r(.147,1),true)
 }
 // Work in shelf-local space. Leave the centre clear for the glyph
 // and thicken the windward edge with ribbons of wildflowers.
 const rim=verge.patch('Sky meadow',6441+s.id.length,(u,v)=>1+elevation(x+u,n+v),(plant,roll)=>{
   for(let k=0;k<(narrow?0:310);k++){
      const a=roll(0,TAU),f=.765+.211*roll()**.634
      const i=w*f*Math.sin(a),j=d*f*Math.cos(a)
      const shade=Math.cos(a*4.9-.33)+.41*Math.sin(a*3.71)
      if(shade<-.48&&roll()<.56)continue
      const scale=roll(.47,1.03)*(.86+shade*.22)
      plant(i,j,scale,roll()<.4?(shade<.21?6:4):roll()<.121?9:undefined)
   }
 })
 rim.position.y=-1.018
 root.add(rim)
 root.position.set(x,y,-n)
 root.add(turf.mesh(material(u,'vec3 g=brush(P.xz*.51); float seam=smoothstep(.34,.66,texture(randomField,P.xz*.135).r+g.x*.43);base=mix(vec3(.103,.229,.071),C,seam)*(.87+g.y*.72);'),'Meadow'),
   rock.mesh(stone(u),'Slab'),veins.mesh(material(u,timber),'Hanging roots'),
   stems.mesh(meadowMaterial(u),'Rim grasses'),flowers.mesh(meadowMaterial(u,true),'Stars'))
 return root
}

export class Garden {
 root=new T.Group()
 treasure:Treasure
 private boons:Boons
 private tools:Tools
 private sword:Swordplay
 private was=0
 sparks:Sparks
 splash:Splash
 fire:Fire
 windows:()=>void
 rotor:T.Group
 wind:(t:number)=>void
 pods:Pods
 buckler:T.Mesh
 creatures:Bites
 flowers:ReturnType<typeof garlands>
 court:ReturnType<typeof courtArt>
 jan:ReturnType<typeof keeper>
 props=new Map<Place,T.Group>()
 constructor(readonly g:Gallery,readonly run:Run){
   const {u}=g
   const cliffs=southernCrags(u)
   const meadows=new Verge(u)
   const crops=strawberryRows(u)
   const falls=shore(u,meadows)
   const hills=uplands(u,meadows)
   const sails=mill(u)
   const stair=switchbacks(u,meadows)
   this.flowers=garlands(u,meadows)
   cliffs.add(stair,this.flowers.group)
   cliffs.add(hills,sails.group)
   cliffs.add(hollowHill(g,meadows),sentinel(g),crops,fieldBanks(g,meadows),greatBoughs(g),glade(g,meadows),falls)
   g.scene.add(cliffs)
   g.visibility.register(cliffs)
   g.visibility.subdivide(g.terraces,g.peaks,g.rocks,g.grass,g.bough,g.pond,g.inn,g.way,cliffs)
   g.shades.register(cliffs,STILL)
   g.solids.cliffs(g.terraces,new T.Box3(new V(-29,-1,-166),new V(111,48,6)))
   g.solids.add(cliffs,m=>!m.userData.noShade&&!['Meadow above the vault','Nectar lamps','Bluff flowers'].includes(m.name))
   this.rotor=sails.rotor
   sails.group.add(this.rotor)
   g.shades.register(this.rotor,2)
   g.solids.add(g.bough,m=>m.name==='Twisted branchwood')
   g.solids.add(g.inn,m=>m.name!=='Hanging gardens')
   g.solids.add(g.way,m=>m.name==='Hewn rails and lashings')
   this.treasure=new Treasure(u,run.book.items)
   this.sparks=new Sparks(u)
   g.scene.add(this.sparks.mesh)
   this.creatures=new Bites(u,run.enemies.filter(e=>e.def.kind==='bite'))
   this.pods=new Pods(u,run.trail.peas)
   this.court=courtArt(u,run)
   g.scene.add(this.court.root)
   this.jan=keeper(u,run.jan)
   g.scene.add(this.jan.root)
   this.jan.root.visible=false
   g.shades.register(this.jan.root,2)
   this.buckler=shield(u)
   g.room.hero.node.add(this.buckler)
   g.shades.register(this.buckler,2)
   this.boons=new Boons(u,run,g.room.hero,this.buckler)
   this.tools=new Tools(u,run,g.room.hero,g.shades)
   this.sword=new Swordplay(u,run,g.room.hero,g.shades,{ground:(x,z)=>run.floor.surface(x,z)})
   this.root.add(this.sword.root)
   g.scene.add(this.pods.root);g.shades.register(this.pods.root,2)
   for(const item of run.book.shelves){
      const stone=shelf(u,item,meadows)
      this.root.add(stone)
      g.solids.add(stone,m=>m.name==='Slab')
   }
   for(const o of run.book.places){
      const prop=this.make(o)
      if(o.angle!==undefined)prop.rotation.y=o.angle
      prop.position.copy(o.at)
      this.root.add(prop)
      if(o.id==='garden'||o.id==='songGate')g.solids.add(prop,m=>m.name==='Garden masonry')
      if(o.kind==='home')g.solids.add(prop)
      this.props.set(o,prop)
   }
   this.wind=flowerWind(u,run,this.root)
   g.scene.add(this.root,this.treasure.root,this.creatures.root,this.boons.root,this.tools.root)
   g.shades.register(this.root,STILL)
   g.shades.register(this.creatures.root,2)
   this.splash=new Splash(u)
   g.scene.add(this.splash.root)
   this.fire=new Fire(g,run)
   this.windows=dapple(g)
 }
 make(o:Place){
    const u=this.g.u
    switch(o.kind){
       case 'chest':return chest(u)
       case 'brazier':return brazier(u)
       case 'web':return web(u)
       case 'gate':return o.id==='garden'?gardenDoor(u,this.run):o.id==='songGate'?musicDoor(u):portcullis(u)
       case 'switch':return o.id==='moon'||o.id==='sun'?seal(u,o.id):pressurePlate(u)
       case 'updraft':return o.returnOf?windSeal(u):poppy(u,o.id==='wind3')
       case 'brambles':return singingVines(u)
       case 'tablet':return echoTablet(u)
       case 'home':return nursery(u,this.run)
       case 'sign':return roadside.woodSign(u,Math.max(0,o.id==='brook'?2:['trailhead','bop','lip'].indexOf(o.id)))
       case 'spring':return roadside.spring(u)
       case 'lantern':return roadside.lantern(u)
       case 'stall':return moss(u,this.run.journal.reach)
    }
 }
 render(t:number){
   this.windows()
   this.wind(t)
   this.rotor.rotation.z=.81+t*.412+.052*Math.sin(t*.761)
   this.splash.draw(this.run.spill)
   this.fire.animate(t)
   this.sparks.draw(t,this.g.camera)
   const eye=this.g.camera.position
   this.treasure.update(this.run,eye,t)
   this.creatures.update(t,eye)
   this.pods.update(t,eye)
   this.flowers.open(3-this.run.jan.hp,this.run.t-this.run.jan.phraseAt)
   this.court.change(t,eye)
   this.jan.root.visible=this.run.jan.p.distanceToSquared(eye)<63*63
   if(this.jan.root.visible)this.jan.pose(t)
   const run=this.run,h=run.hero
   this.buckler.visible=run.journal.flags.has('shield')&&!run.trail.prize
   if(this.buckler.visible)wearShield(this.buckler,this.g.room.hero.rig,h)
   const dt=clamp(t-this.was,0,.1);this.was=t
   this.boons.render(t,dt,this.g.camera)
   this.tools.render(t,dt,this.g.camera);this.sword.render(t)
   for(const [o,prop] of this.props){
      prop.visible=o.at.distanceToSquared(eye)<79*79&&!(o.kind==='stall'&&twice(o,this.props.keys(),this.g.camera))
      if(!prop.visible)continue
      if(o.kind==='stall')attend(prop,o,h.p,t,!run.jan.battling)
      const open=run.trail.unlocked(o),timing=run.trail.opened.get(o.id==='vault'?'cloud':o.id)??-8
      const age=run.t-timing
      if(o.returnOf){
         const lit=run.trail.canRide(o)
         prop.userData.shine.value=lit?.71+.21*Math.cos(t*2.1):.045
      }
      if(o.id==='wind3'){
         const turned=run.trail.opened.get('valve')
         prop.userData.flower(turned===undefined?0:smooth(.87,2.01,run.t-turned))
      }
      if(o.kind==='home')prop.userData.greet(t)
      if(o.kind==='tablet')prop.userData.awake.value=Number(run.journal.flags.has('sprout'))
      if(o.kind==='brambles'){
         const rise=open?smooth(0,1.47,age):0
         prop.children.forEach((b,j)=>{
            b.rotation.z=(j===0?-1:1)*rise*1.14
            b.rotation.y=(1-rise)*Math.cos(t*2.15+j)*.019
         })
      }
      if(o.kind==='chest'){
         const lid=run.trail.prize===o?run.trail.revealAge:age
         prop.userData.lid.rotation.x=open?-1.819*smooth(0,.486,lid):0
         const gleam=prop.userData.gleam
         gleam.visible=!open
         gleam.position.y=.076*Math.sin(t*3.88)
         gleam.scale.setScalar(.96+.18*Math.cos(t*3.7))
      }
      if(o.kind==='web'&&open){
         prop.visible=age<.293
         prop.scale.setScalar(Math.max(.001,1-smooth(0,.293,age)))
      }
      if(o.kind==='switch')prop.userData.knob.position.y=open?-.133*smooth(0,.276,age):0
      if(o.kind==='switch'&&prop.userData.wake)prop.userData.wake(t,eye,open?age:0)
      if(o.id==='songGate'){
         if(run.jan.inside&&eye.z<o.at.z+.936&&h.p.z>o.at.z+2.264)prop.visible=false
         prop.userData.move(t,open?smooth(.064,1.128,age):0)
         continue
      }
      if(o.id==='garden'){
         prop.userData.move(t,open?smooth(.099,.869,run.t-run.trail.gateTime):0)
         continue
      }
      if(o.kind==='gate'&&!open)prop.position.y=o.at.y
      if(o.kind==='web'&&!open)prop.scale.setScalar(1)
      if(o.kind==='gate'&&open){
         prop.position.y=o.at.y+4.14*smooth(0,1.18,age)
         prop.visible=age<1.15
      }
      if(o.kind==='sign'||o.kind==='lantern'){
         // Small interactive posts stay solid at the feet. Tuck them
         // below the view when they sit between the lens and Vooo.
         const dx=h.p.x-eye.x,dz=h.p.z-eye.z
         const x=o.at.x-eye.x,z=o.at.z-eye.z
         const t=Math.max(0,(x*dx+z*dz)/Math.max(.01,dx*dx+dz*dz))
         const side=Math.hypot(x-t*dx,z-t*dz)
         const up=eye.y+(h.p.y+.941-eye.y)*t-o.at.y
         const clear=t>=1?1:Math.max(smooth(.357,.85,side),smooth(1.534,2.429,up))
         const proximity=smooth(.53,1.37,Math.hypot(x,z,o.at.y+1.086-eye.y))
         const show=Math.min(clear,proximity)
         prop.position.y=o.at.y-1.971*(1-show)
         prop.visible=show>.012
      }
      if(o.kind==='spring'){
         // A cap seen from below can fill the entire frame when the trail
         // curves beneath it. Pull it out of the near plane gracefully.
         const dx=o.at.x-eye.x,dz=o.at.z-eye.z
         const fade=smooth(1.26,2.42,Math.hypot(dx,dz,o.at.y+.56-eye.y))
         prop.visible=fade>.05
         prop.scale.x=prop.scale.z=fade
         const h=this.run.hero,age=h.liftAge
         prop.scale.y=fade*(h.launch==='boing'&&age<.43?1-.43*Math.sin(age*41)*Math.exp(-age*7.77):1)
      }
      if(o.kind==='lantern')prop.userData.lit.value=Number(this.run.journal.completed>o.area)
   }
 }
}
