import * as T from 'three'
import {stand,type Instance} from './instances'
import {V,rng,clamp,TAU} from '../math'
import {Draft} from '../art/mesh'
import {ring,sweep,timber,type SweepOptions,type Turn} from '../art/sweep'
import {Crown,leaves,type Bloom} from '../art/foliage'
import {material} from '../render/surface'
import type {Fields} from '../render/field'

/** A tree one metre tall, to be planted about ten times as big: `wood` for close by, `far` for the same with fewer
 * corners, and the canopy. */
export function specimen(seed:number,spreading:number,barkColour=0x634139){
 const r=rng(seed),wood=new Draft(),rough=new Draft(),tips=new Crown()
 const bark=new T.Color(barkColour)
 const limb=(nodes:Turn[],sides:number,steps:number,more:SweepOptions={})=>{
   sweep(rough,nodes,bark,{sides,divisions:steps,...more})
   sweep(wood,nodes,bark,{sides:Math.max(6,sides),divisions:steps*2,from:.36,...more})
 }
 const white=new T.Color(1,1,1)
 const p0=new V(0,-.092,0)
 const p1=new V(r(-.043,.043),.163,r(-.056,.056))
 const p2=new V(p1.x+r(-.062,.062),.36,p1.z+r(-.067,.067))
 const p3=new V(p2.x+r(-.085,.085),.528,p2.z+r(-.084,.084))
 const top=new V(p3.x+r(-.057,.057),.809,p3.z+r(-.076,.076))
 const reach=.336*spreading
 const diameter=r(.026,.041)
 limb([ring(p0,diameter*2.06),ring(p1,diameter),ring(p2,diameter*.784),ring(p3,diameter*.54),ring(top,.007)],
  7,7,{ribs:(a,v)=>1+.119*Math.cos(5*a+v),length:4})
 const forks=5
 for(let i=0;i<forks;i++){
   const angle=TAU*(i*.3819+r(-.05,.049))
   const shoot=new V(Math.cos(angle),0,Math.sin(angle))
   const fork=p2.clone().lerp(p3,i/forks)
   const span=reach*r(.83,1.19)
   const split=fork.clone().addScaledVector(shoot,span*.571)
   split.y+=r(.126,.22)
   const elbow=fork.clone().lerp(split,.48)
   elbow.y+=r(.016,.045)
   limb([ring(fork,diameter*.619),ring(elbow,diameter*.381),ring(split,.01)],5,3)
   for(const sign of [-1,1]){
     const a=angle+r(.33,1.26)*sign
     const twig=split.clone().add(new V(Math.cos(a)*span*.52,r(.069,.211),Math.sin(a)*span*.52))
     const crook=split.clone().lerp(twig,.57)
     crook.y-=.017
     const extremity=twig.clone()
     extremity.y+=.058
     limb([ring(split,.011),ring(crook,.0076),ring(twig,.0042),ring(extremity,.0016)],4,3)
     tips.add(extremity,r(.153,.249)*Math.sqrt(spreading),white,r,17,r(.11,.483),clamp(.41+twig.y*.65,.62,1))
   }
 }
 tips.add(top,.205,white,r,27,.383,1)
 for(let i=0;i<3;i++)tips.add(top.clone().add(new V(r(-.176,.17),r(-.15,.054),r(-.14,.16))),r(.124,.224),white,r,21,.12,1)
 return {wood:wood.geometry(),far:rough.geometry(),canopy:tips.geometry()}
}

type Dice=ReturnType<typeof rng>
type Species=ReturnType<typeof specimen>
export interface TreeStyle{
   variants?:number
   seed?:number
   spreading?:number
   barkColour?:number
   bloom?:Bloom
}
export interface Trunk{x:number;z:number;radius:number;bottom:number;top:number}

/** The trunk and crown share a transform, even with non-uniform scale or
 * lean. Only the crown reads the per-instance blossom and pigment channels. */
export function plantStand(parent:T.Group,kind:Species,wood:T.Material,leaf:ReturnType<typeof leaves>,
   list:readonly Instance[],trunks:string,crowns:string){
   const stems=stand(parent,trunks,kind.wood,wood,list,Infinity,false)
   stems.userData.distant=kind.far;stems.userData.relativeRadius=.24;stems.userData.plainShade=true
   const sprays=stand(parent,crowns,kind.canopy,leaf.colour,list)
   sprays.customDepthMaterial=leaf.cutout
   // For whoever has to keep the lens out of the boughs.
   ;(parent.userData.stock??=[]).push({wood:kind.far,list})
   return {stems,sprays}
}

export class Grove{
   readonly bark:T.Material
   readonly leaves:ReturnType<typeof leaves>
   private readonly species:Species[]
   private readonly batches:Instance[][]
   private transform=new T.Object3D()
   constructor(u:Fields,style:TreeStyle={}){
      this.bark=material(u,timber)
      this.leaves=leaves(u,style.bloom)
      const {seed=3621,variants=5,spreading=.76,barkColour}=style
      if(!Number.isInteger(variants)||variants<1)throw new Error('A grove needs at least one tree variant')
      this.species=Array.from({length:variants},(_,i)=>specimen(seed+i*301,spreading+i*.119,barkColour))
      this.batches=this.species.map(()=>[])
   }
   /** Returns the matching obstruction in world space for the collision index. */
   plant(r:Dice,x:number,base:number,z:number,tall:number,flower=0,northLean=0):Trunk{
      const {transform,batches}=this
      const rose=r()<(flower>.9?1:flower*.54)?1:0
      const h=tall*r(.78,1.17),spread=h*r(.79,1.23)*(rose?1.127:1)
      transform.position.set(x,base-.009,z)
      transform.scale.set(spread,h,spread)
      transform.rotation.set(r(-.078,.078),r(0,TAU),r(-.095,.095),'YXZ')
      transform.updateMatrix()
      // Bend the trunk and the crown together about the root. Preserve
      // every spray and the north silhouette when looking from the lake.
      if(northLean){
         const e=transform.matrix.elements
         for(let j=0;j<12;j+=4)e[j+2]=e[j+2]*.78-e[j+1]*northLean
      }
      batches[Math.floor(r()*batches.length)].push({
        mat:transform.matrix.clone(),ink:new T.Color(rose,r(.052,.887),r(.2,.85))
      })
      return {x,z,radius:h*.046,bottom:base,top:base+h*.469}
   }
   draw(group=new T.Group()){
      for(let j=0;j<this.species.length;j++)if(this.batches[j].length){
         plantStand(group,this.species[j],this.bark,this.leaves,this.batches[j],'Tapered limbs '+j,'Sprays '+j)
      }
      return group
   }
}
