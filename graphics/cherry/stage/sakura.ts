import * as T from 'three'
import {V,TAU,mix,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep,type SweepOptions,type Turn} from '../../src/art/sweep'
import type {Fields} from '../../src/render/field'
import {STILL,type Shades} from '../../src/render/shadow'
import {bark} from '../render/ground'
import {Bloom,blossoms,openness,type Puff} from '../render/blossom'
import {cap,isleOf} from './isles'

// One tree of unit height: a trunk that has leaned away from the wind and
// come back, a few long arms, and tiers of blossom that are flat below.
// It will be planted ten times as big. So near, at this size, does one get to it.
const near=.33
function specimen(seed:number,lean:number,spread:number){
   const r=rng(seed),wood=new Draft(),rough=new Draft(),flowers=new Bloom(r),mass=new Draft(),tint=new T.Color(0x6b4a3d)
   const limb=(nodes:Turn[],o:SweepOptions)=>{sweep(rough,nodes,tint,{...o,from:99});sweep(wood,nodes,tint,{...o,from:near})}
   const turn=r(0,TAU),bow=new V(Math.cos(turn),0,Math.sin(turn)),q=new V(-bow.z,0,bow.x)
   const at=(f:number,h:number,s=0)=>bow.clone().multiplyScalar(lean*f).addScaledVector(q,s).setY(h)
   const thick=r(.043,.054),base=at(0,-.06),knee=at(.62,.17,r(-.02,.02)),neck=at(.5,.35,r(-.03,.03)),fork=at(.18,.46)
   limb([ring(base,thick*2.05),ring(at(.16,.045),thick*1.32),ring(knee,thick),ring(neck,thick*.86),ring(fork,thick*.8)],
      {sides:10,divisions:14,ribs:(a,v)=>1+(.2-.11*v)*Math.sin(4*a+v*4.4)+.07*Math.sin(9*a-v*7)})
   for(let i=0;i<5;i++){
      const a=(i+r(-.3,.3))*TAU/5,d=new V(Math.cos(a),0,Math.sin(a))
      limb([ring(at(.05,.07),thick*.8),ring(at(.02,.012).addScaledVector(d,.1),thick*.6),ring(at(0,-.03).addScaledVector(d,r(.16,.24)),thick*.18)],{sides:6,divisions:5})
   }
   const puffs:[V,number,number,number][]=[]
   const arms=6
   for(let i=0;i<arms;i++){
      const a=turn+i*TAU/arms+r(-.34,.34),d=new V(Math.cos(a),0,Math.sin(a)),far=spread*r(.27,.44)*(i%2?.82:1.1),h=i%2?r(.72,.84):r(.6,.7)
      const mid=fork.clone().addScaledVector(d,far*.46).setY(mix(.46,h,.45)+r(-.02,.04)),tip=fork.clone().addScaledVector(d,far).setY(h)
      limb([ring(fork.clone().setY(.43),thick*.62),ring(mid,thick*.4),ring(tip,thick*.17)],{sides:7,divisions:9,ribs:(b,v)=>1+.13*Math.sin(3*b+v*6)})
      for(const s of [-1,1]){
         const e=a+s*r(.4,.95),twig=mid.clone().lerp(tip,.55).add(new V(Math.cos(e)*far*.45,r(.05,.13),Math.sin(e)*far*.45))
         limb([ring(mid.clone().lerp(tip,.18),thick*.29),ring(mid.clone().lerp(twig,.55),thick*.2),ring(twig,thick*.08)],{sides:5,divisions:5})
         puffs.push([twig,spread*r(.105,.145),r(.072,.098),.9])
      }
      puffs.push([tip.clone().add(new V(0,.035,0)),spread*r(.15,.2),r(.1,.135),i%2?1:.92])
   }
   const crown=fork.clone().add(new V(-bow.x*.02,.4,-bow.z*.02))
   puffs.push([crown,spread*r(.2,.24),r(.125,.155),1.06],[crown.clone().add(new V(q.x*.17,-.075,q.z*.17)),spread*.2,.135,1],[crown.clone().add(new V(-q.x*.18,-.09,-q.z*.18)),spread*.19,.13,1])
   const forms:Puff[]=puffs.map(([at,r,h,light])=>({at,r,h,light,hue:0})),open=(p:V)=>.2+.86*openness(p,forms,.17)
   for(const o of forms){
      const many=Math.round(2+o.r*18)
      for(let i=0;i<many;i++){
         const y=i?1-1.4*(i+r(-.2,.2))/many:.9,a=i*2.39996+o.r*40,k=Math.sqrt(Math.max(0,1-y*y)),s=o.r*r(.5,.68)
         const child:Puff={at:o.at.clone().add(new V(Math.cos(a)*k*o.r*.58,y*o.h*.5,Math.sin(a)*k*o.r*.58)),r:s,h:s*r(.62,.8),light:o.light,hue:r(-.14,.14)}
         flowers.core(mass,child,.8,.62,open,o)
         flowers.add(child,Math.round(5+s*105),.056*spread**.5,y>.2?-.3:-.75,open,o)
      }
   }
   return {wood:wood.geometry(),far:rough.geometry(),flowers:flowers.geometry(),mass:mass.geometry(),top:crown.y+.15}
}

// isle, how far along each axis from its middle, height, sort, turn, light
type Seat=[isle:string,x:number,n:number,tall:number,sort:number,turn:number,far?:number]
const seats:Seat[]=[
   ['lamp',-7.6,2.2,11.4,0,.4],['lamp',-3.2,8.1,6.8,2,2.1],['lamp',-10.8,-3.6,7.2,3,4],
   ['root',-5.6,5.2,8.2,1,1.2],['meadow',10.2,6.4,5.6,3,2.4],
   ['mill',9.4,4.4,11.8,4,3.6],['mill',10.6,-5.2,7,2,.6],['mill',3.4,9,6.2,1,5.1],
   ['pond',8.4,-4.8,8.4,0,1.8],['pond',-7.4,5.8,6.4,3,.2],
   ['west1',-3,2.4,9.8,1,2.8],['west2',-1.6,2.2,11.6,4,.9],['west2',5,4.2,6,3,3],
   ['east1',4.4,3.6,5.6,2,4.4],['east2',2.2,1.4,12.6,0,5.3],['east2',-6,5.6,6.4,3,1],
   ['heart',-26.5,8,9.6,1,.5],['heart',-24.4,-13.2,7.2,2,3.3],['heart',26.8,6.6,9.8,4,1.7],['heart',27.4,-11.8,6.8,3,5],
   ['heart',-13,26,9,0,2.6],['heart',14.8,25.6,8.6,1,4.1],
   ['roost',-15.4,5,10.4,4,1.1],['roost',14.2,8.6,9.8,0,3.9],['roost',1,15.2,9,1,.2],
   ['faraway1',-5,1,13.6,0,1,1],['faraway1',4.4,4.4,9.4,2,3,1],['faraway1',9.6,-2,7.2,3,5,1],
   ['faraway2',-6,2,14,4,2,1],['faraway2',7.4,3,11,1,4,1],['faraway2',1,-5,8.6,2,.3,1],
   ['faraway3',-4,2,15,1,.8,1],['faraway3',8,1,11,0,2.2,1],['faraway4',-7,3,14,0,.8,1],['faraway4',5,2,17,4,3.2,1],['faraway4',13,-3,9,2,1.2,1],
   ['faraway5',-5,2,14,1,.4,1],['faraway5',6,4,11,3,2,1],['faraway6',-6,2,15,4,3,1],['faraway6',8,3,12,0,.6,1],['faraway7',0,1,14,2,1.5,1],['faraway7',9,-2,9,1,.1,1]
]
// On the terraces above the crown. From the ground nobody can see them, so
// they are drawn on their own, and only from nearby.
const heights:Seat[]=[
   ['steps',5.9,-2.7,6.6,1,.7],['steps',-6.3,3.5,5.4,3,3.4],
   ['belfry',-2.3,7.5,4.7,2,1.9],['forecourt',4.1,2.7,5.7,3,4.6],
   ['court',-8,5.1,8.6,4,.3],['court',6.7,7.5,7.8,0,2.7],['court',-6.4,-7.6,6.6,2,5.2],['cradle',1.6,-1.3,3,1,1.1]
]
const plant=(high:boolean)=>([id,dx,dn,tall,sort,turn,far]:Seat)=>{
   const s=isleOf.get(id)!,x=s.x+dx,n=s.n+dn
   return {x,n,y:cap(s,x,n),tall,sort,turn,far:!!far,high,court:id==='court',girth:tall*.058}
}
export const trees=[...seats.map(plant(false)),...heights.map(plant(true))].filter(o=>Number.isFinite(o.y))

// A crown that can be brushed away: where it is, how wide and how high.
export interface Ghost{ghost:{value:number};at:V;wide:number;high:number}
export function sakuras(u:Fields,shades?:Shades){
   const root=new T.Group(),timber=bark(u),paint=blossoms(u)
   root.name='Sakuras'
   const kinds=[specimen(501,.19,1.24),specimen(77,.13,1.08),specimen(913,-.16,1.16),specimen(38,.22,1.32),specimen(620,-.12,1.36)]
   const place=new T.Object3D(),ghosts:Ghost[]=[]
   root.userData.ghosts=ghosts
   for(const [high,r] of [[false,rng(31)],[true,rng(3131)]] as const)kinds.forEach((kind,k)=>{
      const all=trees.filter(o=>o.sort===k&&o.high===high),own=all.filter(o=>o.court),mine=all.filter(o=>!o.court)
      const three=(paint:{spray:T.Material;mass:T.Material},timber:T.Material,n:number)=>[new T.InstancedMesh(kind.wood,timber,n),new T.InstancedMesh(kind.flowers,paint.spray,n),new T.InstancedMesh(kind.mass,paint.mass,n)] as const
      const crowd=three(paint,timber,mine.length)
      // Those round the king's floor step aside for the lens, each by itself.
      const single=own.map(o=>{
         const ghost={value:0},m=bark(u,T.DoubleSide,'if(ghost>.004&&texture(randomField,P.xz*.21+P.y*vec2(.19,.27)).g<mix(.22,1.02,ghost))discard;')
         m.uniforms.ghost=ghost;m.fragmentShader='uniform float ghost;\n'+m.fragmentShader
         ghosts.push({ghost,at:new V(o.x,o.y+o.tall*.74,-o.n),wide:o.tall*.47,high:o.tall*.25})
         return three(blossoms(u,1,{ghost}),m,1)
      })
      all.forEach(o=>{
         const set=o.court?single[own.indexOf(o)]:crowd,[wood,flowers,mass]=set,i=o.court?0:mine.indexOf(o)
         place.position.set(o.x,o.y-.05,-o.n);place.rotation.set(0,o.turn,0);place.scale.set(o.tall*r(.94,1.06),o.tall,o.tall*r(.94,1.06));place.updateMatrix()
         const c=new T.Color(r(.35,1),r(0,1),r()<.3?r(.2,.8):0)
         for(const m of [wood,flowers,mass])m.setMatrixAt(i,place.matrix)
         flowers.setColorAt(i,c);mass.setColorAt(i,c)
      })
      for(const [wood,flowers,mass] of mine.length?[crowd,...single]:single){
         wood.name='Cherry limbs '+k;flowers.name='Cherry flowers '+k;flowers.renderOrder=1;mass.name='Cherry mass '+k
         flowers.userData.noShade=true
         wood.userData.distant=kind.far;wood.userData.relativeRadius=.24;wood.userData.plainShade=true
         if(high)for(const m of [wood,flowers,mass])m.userData.viewDistance=170
         root.add(wood,mass,flowers)
         shades?.register(wood,STILL);shades?.register(mass,STILL)
      }
   })
   return root
}
