import * as T from 'three'
import {V,TAU,mix,rng} from '../math'
import {Draft} from '../art/mesh'
import {ring,sweep,type SweepOptions,type Turn} from '../art/sweep'
import {Bloom,openness,type Puff} from '../render/blossom'

// One tree of unit height: a trunk that has leaned away from the wind and
// come back, a few long arms, and tiers of blossom that are flat below.
// It will be planted ten times as big. So near, at this size, does one get to it.
const near=.33
/** Wood, the same wood for afar, cards of flowers and the soft mass behind them. Paint the last two with `blossoms(u,…)`, whose
 * `inks` make it a cherry, a laurel or whatever one likes. */
export function blossomTree(seed:number,lean=.16,spread=1.2){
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
