import * as T from 'three'
import {V,TAU,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Carpenter,joinery} from '../../src/art/joinery'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {archRing} from '../../src/world/lodge'
import {ground} from '../../src/world/land'
import {material,soil} from '../../src/render/surface'
import {stone} from '../../src/art/rock'
import {celPaint} from '../../src/cast/paint'
import type {Gallery} from '../../src/render/gallery'
import {closest,type Point} from '../game/route'
import {cavern,depth,end,hillTop,hillRoad,mouth,roof,vaultCeiling,width} from './hill'
import {indigo,honey,wheat,bronze,sigil} from '../render/heritage'
import {nursery} from './luminous'
import {GardenRock} from './crags'
import type {Verge} from './verge'

const points=[[49.09,-1],[51.8,1],[54.11,-1],[56.83,1],[58.86,-1]]
export const sconces=points.map(([n,s])=>new V(cavern(n)+s*1.854,depth(n)+1.797,-n))
const upper=(x:number,n:number)=>Math.max(roof(x,n),ground(x,-n))

export function hollowHill(g:Gallery,verge:Verge){
  const {u}=g
  const group=new T.Group(),top=new Draft(),vault=new Draft(),r=rng(516139)
  group.name='Hollow Hill'
  const walls=new GardenRock(74124),timber=new Carpenter(86455),posts=new Draft(),light=new Draft(),arches=new Draft()
  const road=Array.from({length:70},(_,i)=>{
     const n=41+.45*i
     return [hillRoad(n),n] as Point
  })
  const nx=37,ny=88
  for(let j=0;j<=ny;j++){
    const n=mouth+(end+.296-mouth)*j/ny
    const a=cavern(n)
    for(let i=0;i<=nx;i++){
       const dx=(i*2/nx-1)*(width+.782),x=a+dx
       const y=hillTop(x,n),w=Math.abs(dx)/(width+.78)
       const p=new V(x,y-.036*w**12,-n)
       top.point(p,new T.Color(0x879442),Math.abs(x-hillRoad(n))-1.217,n,1,noise(x*.478+10,n*.39),noise(x*.037,n*.07))
       p.y=vaultCeiling(x,Math.min(end,n))+.126*(noise(x*.914,n*1.192)-.5)
       vault.point(p,new T.Color(0x776b71),i/nx,j/ny,.67,.934,.045)
    }
  }
  top.join(0,nx,ny)
  vault.join(0,nx,ny,true)
  const h=depth(mouth),anchor=cavern(mouth)
  // Cut-stone portal, lower reveals and doubled arch rings. Leave a break
  // above the key for a trail of ivy that spills down from the crown.
  for(let i=0;i<19;i++){
     const a=(i+.5)*Math.PI/19,t=Math.sin(a),x=anchor+Math.cos(a)*2.37
     const bottom=h+1.54+2.109*t-.171,top=hillTop(x,mouth)
     const rise=Math.max(.371,(top-bottom)*.54)
     walls.rock.add(x,top-rise-.092,-mouth-.18,.534,rise,r(.391,.736),{size:13,moss:.86,shape:.48,cut:.683})
  }
  for(let i=0;i<39;i++){
     const x=anchor+r(-3.1,3.13)
     walls.spill(new V(x,hillTop(x,mouth)-.078,-mouth+.222),0,1,r(.35,1.682))
     walls.verge(new V(x,hillTop(x,mouth)-.061,-mouth-.056),r(.164,.43))
  }
  const arch=(n:number,front=false)=>{
    const x=cavern(n),p=new V(x,depth(n)-.19,-n+.11)
    const w=front?2.126:2.054,c=front?0xbca288:0x8c6c57
    archRing(arches,p,w,1.927,1.835,front?.319:.194,.322,c)
    p.z+=.018
    archRing(arches,p,w,1.927,1.835,.068,.35,0x523f3b)
    if(front){
       p.z+=.041
       archRing(arches,p,w+.186,1.927,1.835+.187,.11,.33,indigo)
       p.z+=.019
       archRing(arches,p,w+.207,1.927,1.835+.205,.031,.314,honey)
       const seal=new V(x,p.y+3.967,p.z+.173)
       oval(posts,seal,.381,.43,.163,bronze)
       seal.z+=.09
       oval(posts,seal,.337,.372,.128,indigo)
       sigil(light,seal.add(new V(0,0,.137)),.304,wheat)
    }
    for(const s of [-1,1]){
       const foot=p.clone().add(new V(s*w,0,.041))
       timber.beam(foot,foot.clone().add(new V(.014*s,2.02,.026)),.124,.158,0x63392b)
       timber.lash(foot.clone().add(new V(0,1.731,.018)),.179,.018,4)
       loft(posts,[[-.08,.283,.283],[.487,.226,.241],[.55,.258,.261],[.623,.179,.174]],
        0x796661,{origin:foot,segments:8,steps:1})
    }
  }
  for(const n of [mouth-.517,52.35,55.12,58.21])arch(n,n<mouth)
  for(let i=0;i<points.length;i++){
    const [,s]=points[i],p=sconces[i]
    const a=p.clone().add(new V(0,-.331,0)),b=a.clone().add(new V(.621*s,-.272,0))
    timber.beam(a,b,.055,.051,0x6c3b24)
    for(const side of [-1,1])loft(posts,[[-.331,.154,.154],[-.267,.19,.19],[-.23,.124,.124]],indigo,
       {origin:p,segments:8,rotation:side===1?undefined:new T.Quaternion().setFromAxisAngle(new V(0,0,1),Math.PI)})
    oval(light,p,.153,.297,.153,i===4?0xc7f6bb:0xffb336,{segments:13,steps:5})
    for(let k=0;k<6;k++){
       const q=k*TAU/6
       const offset=new V(.161*Math.cos(q),0,.161*Math.sin(q))
       piping(posts,[p.clone().add(offset).add(new V(0,-.275,0)),p.clone().add(offset).add(new V(0,.275,0))],.013,bronze)
    }
  }
  // Basalt layers inside the excavated walls. Keep a playable cross-section.
  for(const sign of [-1,1]){
    for(let n=mouth;n<end+.762;n+=r(.648,1.283)){
       const y=depth(n)+1.481,x=cavern(n)+sign*r(2.534,2.74)
       const wallHeight=Math.min(r(1.987,2.836),hillTop(x,n+.86)-y-.42)
       walls.rock.add(x,y,-n,r(.338,.635),wallHeight,r(.68,1.136),{size:11,moss:.18,color:0x6f6772,shape:.426,yaw:r(.21,.49)})
       for(let i=0;i<4;i++){
          const xn=cavern(n)+r(1.646,2.1)*sign,z=-n+r(-.438,.421)
          const w=r(.106,.461)*(sign===1&&Math.abs(z+56.13)<.85?.23:1)
          walls.rock.add(xn,Math.min(depth(n)+.076,ground(xn,z))-.012,z,w,w*r(.61,1.146),w*1.35,{size:9,moss:.411,color:0x6b7181})
       }
    }
    for(let i=0;i<26;i++){
       const n=r(46.87,49.43),dx=r(2.82,5.67),x=cavern(n)+dx*sign
       if(closest(road,x,n-.26)<2.801)continue
       const z=-n+.26
       const height=r(.867,2.24)
       walls.rock.add(x,ground(x,z)-height*.583,z,r(.55,1.165),height,r(.633,1.412),{size:13,moss:.83,color:0x838388})
    }
  }
  for(let i=0;i<7;i++){
     const n=end-.514,x=cavern(n)+.78*(i-3)
     walls.rock.add(x,4.97,-n,.719,1.954,.613,{size:11,moss:.05,color:0x546075})
  }
  // Buttress the cut on the inside bend. Each block has room above for
  // moss, below for a dark fissure, and enough clearance for the ascent.
  for(const [x,n,top,w,d] of [[29.14,47.19,5.87,.414,.512],[29.19,47.97,7.36,.43,.63],[29.69,47.96,8.45,.62,.748],
      [30.28,48.32,8.18,.628,.802],[30.96,48.59,8.57,.759,.796],
      [31.65,49.32,8.43,.661,.911],[32.16,49.86,8.46,.791,.619],[32.67,50.5,8.82,.728,.887]]){
     const h=(top-4.26)*.554
     walls.rock.add(x,top-h,-n,w,h,d,{size:13,moss:.976,cut:.376,shape:.46,color:0x989184})
     for(let i=0;i<9;i++){
        const dx=r(-w*.67,w*.67)
        const pt=new V(x+dx,top-.18,-n+d*.754)
        walls.spill(pt,.311,.921,r(.311,1.363))
        walls.verge(pt,r(.187,.314))
     }
  }
  const patch=verge.patch('Hill violets',612994,upper,(plant,r)=>{
     for(let i=0;i<1760;i++){
        const n=r(42.51,69.23),x=hillRoad(n),side=r()>.5?1:-1
        const margin=1.15+.898*smooth(51.39,46.33,n)
        const gap=r()**2*5.126
        const a=x+side*(margin+gap)
        if(n<49&&Math.abs(a-cavern(n))<2.616)continue
        if(Math.hypot(a-36.91,n-55.57)<1.246)continue
        if(Math.hypot(a-39.85,n-68.64)<1.107)continue
        const k=noise(a*.751,n*.717)
        if(gap>1.28&&k<.34)continue
        const kind=r()<.179?(r()>.388?4:k>.5?7:6):gap>.976&&r()<.174?9:undefined
        plant(a,n,r(.61,1.37)*(.44+1.14*k),kind)
     }
  })
  // The lip on the east side frames the view to the listening house.
  for(let i=0;i<47;i++){
     const n=r(47.5,67.19),x=hillRoad(n)+(i%3>0?1:-1)*r(2.777,7.159)
     if(Math.abs(x-cavern(n))<3.46||Math.hypot(x-37.41,n-55.67)<2.71||closest(road,x,n)<3.052)continue
     const w=r(.348,1.31)
     walls.rock.add(x,upper(x,n)-.166,-n,w,w*r(.473,1.476),w*.877,{size:12,moss:.978})
  }
  group.add(nursery(u),top.mesh(material(u,soil),'Meadow above the vault'),vault.mesh(stone(u),'Vaulted ceiling'),
    walls.draw(u),timber.mesh(joinery(u),'Oak braces'),arches.mesh(celPaint(u),'Seed temple archivolts'),
    posts.mesh(celPaint(u),'Cast feet and bronze'),light.mesh(celPaint(u,'add=base*2.24;'),'Nectar lamps'),patch)
  g.visibility.register(patch)
  return group
}
