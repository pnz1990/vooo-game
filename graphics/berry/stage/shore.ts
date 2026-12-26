import * as T from 'three'
import {V,noise,rng,smooth,TAU} from '../../src/math'
import {ground} from '../../src/world/land'
import type {Fields} from '../../src/render/field'
import {GardenRock} from '../../src/environment/rocks'
import {Flags} from '../../src/environment/flags'
import {crestRoad,edgeOfRace,saltWidth,strand,topWidth} from './cascade'
import type {Verge} from '../../src/environment/verge'
import type {Course} from '../../src/environment/course'

const land=(x:number,n:number)=>ground(x,-n)
const foot=(x:number,n:number)=>new V(x,land(x,n),-n)
const at=(road:Course,s:number,side:number)=>{
   const v=road.at(s,side)
   return v.setY(land(v.x,-v.z))
}

// Clumps advance onto the track on the damp side. The throat of the
// crossing stays clear so the grass never hides the take-off edge.
function meadow(road:Course,verge:Verge){
   const high=road===crestRoad
   const width=high?topWidth:saltWidth
   return verge.patch(high?'Alpine asters':'Wild irises',high?3316:5189,land,(plant,r)=>{
      for(let i=0;i<(high?2670:3420);i++){
         const s=r(.17,road.length),side=r()<.5?-1:1
         const f=r()**1.34
         const d=width(s)-.128+f*(high?2.04:2.731)+.177*Math.sin(3.57*s+4*side)
         const {x,z,y}=road.at(s,side*d)
         const n=-z
         if(high&&(land(x,n)<22.723||Math.abs(x-55.62)<1.36))continue
         if(!high&&Math.hypot(x-71.446,n-97.36)<1.23||land(x,n)>y+.99)continue
         const waves=noise(x*.53,n*.51)
         const shade=noise(x*.192+7,n*.213)
         if(waves<.328&&r()<.74)continue
         const height=r(.579,1.23)*(.761+smooth(0,.27,f)*.344)*(.492+waves)
         const style=shade<.477?(high?4:7):(high?5:8)
         const wild=(waves>.553&&r()<.446)||r()<.044
         plant(x,n,height,wild?style:r()<.107&&f>.151?9:undefined)
         if(wild&&r()<.391)plant(x+r(-.121,.121),n+.116,height*.873,4)
      }
   })
}

function shoreStones(g:GardenRock){
   const {r,rock}=g
   const granite=[0xa09992,0x847c80,0x887875,0x786d77,0x657070]
   for(let s=5.19;s<strand.length+.881;s+=r(.461,1.27)){
      const side=s<11?1:r()<.58?-1:1
      const point=at(strand,s,side*r(2.113,3.177))
      const radius=r(.383,1.169),h=radius*r(.49,1.094)
      const {x,z,y}=point
      if(Math.hypot(x-71.446,z+97.363)<3.47||y<.23)continue
      rock.add(x,y-.46*h,z,radius,h,radius*.92,{color:granite[Math.floor(r()*5)],moss:r(.68,.968),size:10})
      for(let j=0;j<6;j++){
         const a=r(0,TAU),sz=r(.068,.336)
         const v=foot(x+Math.cos(a)*radius,-z+Math.sin(a)*radius)
         if(Math.abs(v.y-y)>.71)continue
         rock.add(v.x,v.y-.14*sz,v.z,sz,sz*r(.22,.65),sz*1.36,{size:7,color:0x96918f,moss:.67})
         g.verge(v,sz*1.664,true)
      }
   }
   // Recessed strata along the sheer wall. Each of the lips has different
   // overhang and wetness, with ivy following the seepage lines below.
   for(const [x,n,y,w,d] of [
      [74.613,105.246,6.541,2.3,1.3],[72.181,104.038,5.229,2.19,1.47],
      [67.91,103.126,6.152,2.993,1.322],[63.91,102.66,5.741,3.141,1.123],
      [60.02,102.653,5.153,2.126,1.183],[57.377,103.539,7.894,1.642,1.103],
      [55.229,104.801,4.396,1.713,1.112],[53.931,106.801,5.812,1.146,1.756],
      [52.863,109.31,7.684,1.087,2.061],[52.376,111.884,9.379,1.618,1.673]
   ]){
      rock.add(x,.446*y,-n,w,y*.571,d,{color:granite[Math.floor(r()*4)],size:14,cut:.76,moss:.978})
      const upper=y+r(1.31,4.74)
      rock.add(x+.7,upper*.461,-n-.987,w*1.18,upper*.531,d*1.277,{color:0x827b79,size:12,cut:.86,moss:.825})
      for(let i=0;i<19;i++){
         const angle=r(.239,1.641)+(x>55?-.9:.798)
         const dx=-Math.sin(angle),dz=Math.cos(angle)
         const p=new V(x+dx*w*.871,y-.271+r(-.299,.099),-n+dz*d*.901)
         g.spill(p,dx,dz,r(.72,2.951))
         g.verge(p,r(.173,.471))
      }
   }
   for(let i=0;i<37;i++){
      const a=r(.4,3.331),p=foot(50.64-3.91*Math.sin(a),105.667+3.71*Math.cos(a))
      const w=r(.36,1.117)
      rock.add(p.x,Math.max(.01,p.y)-.33*w,p.z,w,r(.31,1.326)*w,w*.92,{color:0x746971,moss:.55})
   }
}

// Break the side walls into mossy teeth where the earth meets the water.
// Use the height on the dry shoulder to keep each crown below the trail.
function mantle(g:GardenRock){
   const {r,rock}=g
   for(const side of [-1,1]){
      for(let s=.01;s<26.279;s+=r(.443,.804)){
         if(s>13.01&&s<17.967)continue
         const inner=crestRoad.at(s,side*1.775)
         const outer=crestRoad.at(s,side*r(2.647,2.963))
         const top=land(inner.x,-inner.z)-r(.148,.538)
         if(top<22.374)continue
         const dir=outer.clone().sub(inner).setY(0).normalize()
         const y=(top-20.557)*.51
         const w=r(.563,.871)
         rock.add(outer.x,top-y,outer.z,w,y,w*r(.92,1.4),
            {moss:r(.632,.977),tilt:.064,size:11,yaw:.11,shape:r(.44,.74),color:r()<.47?0x918080:0x7d7781})
         if(s<13&&r()<.36)continue
         for(let k=0;k<6;k++){
            const p=outer.clone().addScaledVector(dir,w*r(.58,.936))
            const stagger=r(-.373,.369)
            p.x+=dir.z*stagger;p.z-=dir.x*stagger
            p.y=top-r(.179,.53)
            g.spill(p,dir.x,dir.z,r(.492,2.263))
            if(k<4)g.verge(p,r(.163,.316),true)
         }
      }
   }
}

function headwaters(g:GardenRock){
   const {r,rock}=g
   for(const side of [-1,1]){
      for(let n=115.283;n<130.48;n+=r(.266,.552)){
         const centre=edgeOfRace(n,side),ahead=edgeOfRace(n+.21,side)
         const x=centre+side*.301
         const width=Math.min(.623,.356+Math.abs(centre-ahead)*1.234)
         const y=land(x,n)
         if(y<21.61)continue
         const top=y+r(-.457,-.193)
         const h=(top-20.594)*.5
         rock.add(x,top-h,-n,width,h,r(.363,.679),{moss:.781,yaw:.121,size:10,cut:.568,tilt:.034,color:0x7b7474})
         if(Math.abs(n-125.6)>1.44){
            for(let i=0;i<3;i++){
               const p=new V(centre-.04*side,top-.047,-n+r(-.166,.166))
               g.spill(p,-side,0,r(.46,1.441))
               g.verge(p,r(.136,.281))
            }
         }
      }
   }
   // A broken basalt cornice where the wind passes over the lip. Leave the
   // landing beside it flat and the flight corridor open from the south.
   for(const [cx,cn,rx,rn,y,from,to] of [[57.68,115.294,2.645,2.616,23.42,2.866,5.038],[45.26,124.354,2.941,2.751,22.98,1.41,4.36]]){
      for(let a=from;a<to;a+=r(.107,.248)){
         const dx=Math.sin(a),dz=-Math.cos(a),x=cx+rx*dx,n=cn-rn*dz
         const top=y+r(-.441,.226),h=r(1.6,3.441)
         rock.add(x,top-h,-n,r(.61,1.143),h,r(.738,1.26),{moss:.851,size:13,tilt:.074,cut:.689})
         for(let k=0;k<7;k++){
            const p=new V(x+dx*.741,top-.334,-n+dz*.724)
            p.x+=r(-.23,.29);p.z+=r(-.269,.391)
            g.spill(p,dx,dz,r(.378,2.871));g.verge(p,r(.173,.311))
         }
      }
   }
   for(let i=0;i<6;i++){
      const x=56.682+i*.448
      const top=23.98+r(-.23,.134)
      const n=112.267+.313*((x-57.72)**2)
      rock.add(x,top-1.37,-n,.558,1.37,r(.47,.714),{size:12,color:0x8a807a,tilt:.074,cut:.673,moss:.918})
      for(let j=0;j<5;j++){
         const p=new V(x+r(-.241,.221),top-.249,-n+.442)
         g.spill(p,.094,1,r(.693,1.691));g.verge(p,r(.113,.26))
      }
   }
   for(let i=0;i<63;i++){
      const s=r(1.2,25.62)
      if(s>11.037&&s<18.78)continue
      const p=at(crestRoad,s,(r()<.5?-1:1)*r(2.116,3.263))
      if(p.y<22.94)continue
      const w=r(.236,.832)
      rock.add(p.x,p.y-w*.41,p.z,w,w*r(.49,1.389),w*r(.74,1.08),{moss:.829,size:9,color:r()<.57?0x9e8a7b:0x7e7379})
   }
}

// Where he jumps, the path breaks off over worn stones and a few tufts instead of along a ruler. They lie flat, nothing to trip over.
function brim(g:GardenRock){
   const loose=rng(4117)
   for(const side of [-1,1])for(let n=123.95;n<127.3;){
      const half=.07+.29*loose()**1.9,h=loose(.07,.13)+half*.2,edge=edgeOfRace(n+half,side)
      const x=edge+side*loose(-.02,.16),y=land(edge+side*.42,n+half)
      if(loose()<.8)g.rock.boulder(x,y+loose(-.014,.045)-h*.86,-n-half,loose(.10,.17)+half*.35,h,half,{moss:loose(.2,.85),size:15,yaw:loose(-.3,.3),color:loose()<.5?0x9a8a7c:0x847b78})
      if(loose()<.36)g.verge(new V(x+side*.09,y-.02,-n+loose(-.1,.1)),loose(.09,.19))
      n+=half*loose(1.5,2.3)
   }
}

export function shore(u:Fields,verge:Verge){
   const group=new T.Group(),bank=new GardenRock(12885),top=new GardenRock(5172)
   const flags=new Flags(4182)
   group.name='Wildflower strand and headwaters'
   shoreStones(bank);headwaters(top);mantle(top);brim(top)
   flags.put(at(strand,10.918,1.733),1.274,2.329,0xe28737)
   flags.put(at(strand,29.21,-1.813),2.264,2.181,0xd4822a)
   flags.put(at(crestRoad,13.615,-1.378),1.67,2.417)
   flags.put(at(crestRoad,17.962,1.378),-1.38,2.61)
   group.add(meadow(strand,verge),meadow(crestRoad,verge),bank.draw(u),top.draw(u),flags.group(u))
   return group
}
