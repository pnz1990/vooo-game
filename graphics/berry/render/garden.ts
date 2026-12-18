import * as T from 'three'
import { V,rng,TAU } from '../../src/math'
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
import { southernCrags } from '../stage/crags'
import { Treasure } from './treasure'
import { Sparks } from './sparks'
import { Bites } from '../actors/fruit'

function shelf(u:Fields,s:Shelf){
 const root=new T.Group(),turf=new Draft(),veins=new Draft(),rock=new Draft(),stems=new Draft(),flowers=new Draft()
 root.name='Hanging turf · '+s.id
 const r=rng(s.id.length*493+16)
 const {x,y,n,w,d}=s
 const elevation=(x:number,n:number)=>heightAt(s,x,n)-y
 const colour=new T.Color(0xbcc468)
 const norm=new V(0,1,0)
 const sides=64,layers=13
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
 for(let i=0;i<16;i++){
   const a=TAU*(i+r())/16
   const dx=Math.sin(a),dz=Math.cos(a)
   const pt=(offset:number,h:number)=>new V(dx*(w+offset),h,(d+offset)*dz)
   const foot=pt(-.227,-r(1.33,2.25))
   sweep(veins,[ring(pt(-.5,-.1),.094),ring(pt(.11,-.29),.077),
      ring(pt(-.092,-.76),.043),ring(foot,.006)],new T.Color(0x664935),{sides:7,divisions:7})
 }
 for(let j=0;j<159;j++){
   const a=r(0,TAU),f=.21+.781*Math.sqrt(r())
   const point=new V(Math.cos(a)*w*f,0,Math.sin(a)*d*f)
   point.y=elevation(x+point.x,n-point.z)-.043
   if(r()<.168)starflower(flowers,stems,point,r,r(.187,.347),r(.031,.081),false)
   tuft(stems,point,r,r(.09,.317)*f,9,r(.147,1),true)
 }
 root.position.set(x,y,-n)
 root.add(turf.mesh(material(u,'float h=brush(P.xz*.31).r; base=C*(1.+h*.81);'),'Meadow'),
   rock.mesh(stone(u),'Slab'),veins.mesh(material(u,timber),'Hanging roots'),
   stems.mesh(meadowMaterial(u),'Rim grasses'),flowers.mesh(meadowMaterial(u,true),'Stars'))
 return root
}

export class Garden {
 root=new T.Group()
 treasure:Treasure
 sparks:Sparks
 creatures:Bites
 props=new Map<Place,T.Group>()
 constructor(readonly g:Gallery,readonly run:Run){
   const {u}=g
   const cliffs=southernCrags(u)
   g.scene.add(cliffs)
   g.shades.register(cliffs,STILL)
   this.treasure=new Treasure(u,run.book.items)
   this.sparks=new Sparks(u)
   g.scene.add(this.sparks.mesh)
   this.creatures=new Bites(u,run.enemies)
   for(const item of run.book.shelves)this.root.add(shelf(u,item))
   for(const o of run.book.places){
      const prop=o.kind==='sign'?roadside.woodSign(u,['trailhead','bop','lip'].indexOf(o.id)):
         o.kind==='spring'?roadside.spring(u):roadside.lantern(u)
      prop.position.copy(o.at)
      this.root.add(prop)
      this.props.set(o,prop)
   }
   g.scene.add(this.root,this.treasure.root,this.creatures.root)
   g.shades.register(this.root,STILL)
   g.shades.register(this.creatures.root,2)
 }
 render(t:number){
   this.sparks.draw(t,this.g.camera)
   const eye=this.g.camera.position
   this.treasure.update(this.run,eye,t)
   this.creatures.update(t,eye)
   for(const [o,prop] of this.props){
      prop.visible=o.at.distanceToSquared(eye)<79*79
      if(o.kind==='spring'){
         const h=this.run.hero,age=h.liftAge
         prop.scale.y=h.launch==='boing'&&age<.43?1-.43*Math.sin(age*41)*Math.exp(-age*7.77):1
      }
      if(o.kind==='lantern')prop.userData.lit.value=Number(this.run.journal.completed>o.area)
   }
 }
}
