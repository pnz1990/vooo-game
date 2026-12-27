import {Color,Group,InstancedMesh,Matrix4,Mesh,ShaderMaterial,type BufferGeometry} from 'three'
import {V,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {celPaint} from '../../src/cast/paint'
import {fieldBerry} from '../../src/art/strawberry'
import {Snores} from '../../src/cast/snores'
import {blossomTree} from '../../src/environment/blossomtree'
import {fern,giant,grapes} from '../../src/environment/jungle'
import {great,lotus,small} from '../../src/environment/lotus'
import {basalt,shaft,soffit} from '../../src/render/basalt'
import {blossoms,laurel} from '../../src/render/blossom'
import {cranes,drift} from '../../src/render/currents'
import {drifting} from '../../src/render/embers'
import {beltPaintOf,paints} from '../../src/render/factory'
import {fumaroles} from '../../src/render/fumaroles'
import {grainwood,hearth,honey,wakeful} from '../../src/render/heartwood'
import {plume} from '../../src/render/plume'
import {bark,cliff,granite,humus,turf} from '../../src/render/soils'
import {bronzeOf,frondOf,giantBarkOf,grapeOf,ruinOf,woodOf} from '../../src/render/wildwood'
import {Journey,type StoragePort} from '../../src/level/journey'
import type {Plan} from '../../src/level/coast'
import {play} from '../../src/level/play'
import type {Decorate} from '../../src/level/stage'

// Everything in the library that began on one island, side by side on a beach that belongs to none of them. If something
// here is black, missing or complains, it still leans on the island it came from. `DRAFT=workshop/shelf npm run shots:draft`
const long=46,map:Plan={id:'shelf',title:'The Shelf',seed:77,hour:9.6,spawn:[0,0],heading:0,camera:{radius:5.4},
   path:Array.from({length:9},(_,i)=>[0,i*long/8,1.6] as [number,number,number]),pathWidth:1.3,
   banks:Array.from({length:7},(_,i)=>[0,i*long/6,15,9,1.6,.02] as [number,number,number,number,number,number]),
   bridges:[],trees:[],rocks:[],sea:{openSea:true}}
class Look extends Journey{
   constructor(store?:StoragePort){super(map,store)}
   get goal(){return 'Have a look at everything'}
   get target(){return undefined}
   protected after(){}
}
const decorate:Decorate<Look>=(g,r)=>{
   const {u}=g,root=new Group(),dice=rng(5),on=(x:number,n:number,y=0)=>new V(x,r.floor.place([x,n]).y+y,-n)
   // One block and one ball of each paint, along both sides of the way.
   const run={value:0},way={value:1},f=paints(u)
   const coats:[string,ShaderMaterial][]=[['turf',turf(u)],['humus',humus(u)],['cliff',cliff(u)],['granite',granite(u)],['bark',bark(u)],['grainwood',grainwood(u)],['honey',honey(u)],['hearth',hearth(u)],['wakeful',wakeful(u)],
      ['basalt',basalt(u)],['soffit',soffit(u)],['giant bark',giantBarkOf(u)],['ruin',ruinOf(u)],['bronze',bronzeOf(u)],['boards',woodOf(u)],['belt',beltPaintOf(u,run,way)],...Object.entries(f) as [string,ShaderMaterial][]]
   coats.forEach(([name,paint],i)=>{
      const b=new Draft(),side=i%2?1:-1,at=on(side*3.1,1.2+Math.floor(i/2)*1.75)
      loft(b,[[0,.62,.62],[.98,.62,.62],[1.06,.56,.56],[1.08,0,0]],0xb9a58e,{segments:40,origin:at});oval(b,at.clone().add(new V(0,1.52,0)),.46,.46,.46,0xb9a58e)
      const m=b.mesh(paint,'Coat '+name);root.add(m)
   })
   const put=(name:string,geo:BufferGeometry,paint:ShaderMaterial,at:V,s=1)=>{const m=new Mesh(geo,paint);m.position.copy(at);m.scale.setScalar(s);m.name=name;root.add(m)}
   const stack=new Draft();for(let i=0;i<19;i++){const a=i*2.4,d=Math.sqrt(i)*.36,p=on(-6.4+Math.sin(a)*d,31+Math.cos(a)*d);shaft(stack,p.clone().add(new V(0,2.7-d*1.1+dice(0,.5),0)),.36,p.y-.5,dice,new Color(0x6d5c62))}
   root.add(stack.mesh(basalt(u),'Columns'))
   const fruit=new Draft();fieldBerry(fruit,on(-4.4,34.4,.55),new V(.2,1,.1),3);root.add(fruit.mesh(celPaint(u),'Strawberry'))
   const wood=giant(17,{tall:9,girth:.8,reach:1.6,spread:4});put('Giant',wood.wood,giantBarkOf(u),on(8,38))
   const many=(name:string,geo:BufferGeometry,paint:ShaderMaterial,at:V,s=1)=>{const m=new InstancedMesh(geo,paint,1);m.setMatrixAt(0,new Matrix4().makeScale(s,s,s).setPosition(at));m.setColorAt(0,new Color(1,1,1));m.name=name;m.frustumCulled=false;root.add(m)}
   many('Fern',fern(4).near,frondOf(u),on(3.6,34));many('Grapes',grapes(6),grapeOf(u),on(3.4,36.6,1.9),1.4)
   root.add(fumaroles(u,()=>[[-9,40,2.2,2,2.2,8]]),plume(u,[-26,4,-86],.35),
      drift(u,[{id:'breeze',line:[on(-8,24,3),on(-3,30,4),on(4,36,3.4),on(10,44,5)],wide:1.4,petals:160,strokes:10,speed:.06}]).root,cranes(u,[{at:on(0,60,14),r:12,count:5,speed:.2}]))
   const sparks=drifting(u,160);root.add(sparks.mesh)
   const flower=lotus(u,great),bud=lotus(u,small(0xb84f86,0xe08bb0,0xffdbe6));flower.position.copy(on(-3.4,38.4));bud.position.copy(on(3.2,39.4));root.add(flower,bud)
   for(const [x,inks] of [[-9,undefined],[10,laurel]] as const){
      const tree=blossomTree(501),coat=blossoms(u,1,inks?{inks}:{})
      many('Tree wood',tree.wood,bark(u),on(x,26),7);many('Tree mass',tree.mass,coat.mass as ShaderMaterial,on(x,26),7);many('Tree flowers',tree.flowers,coat.spray as ShaderMaterial,on(x,26),7)
   }
   const sleepers=new Snores(u,[{dozed:1,p:on(-3.4,41.6),hit:-1}]);root.add(sleepers.mesh)
   g.add(root)
   return t=>{run.value=t;sleepers.update(t,g.camera,()=>true);sparks.drift(g.camera.position,t);for(const o of [flower,bud])(o.userData.set as (open:number)=>void)(.5+.5*Math.sin(t*.4))}
}
play(store=>new Look(store),decorate)
