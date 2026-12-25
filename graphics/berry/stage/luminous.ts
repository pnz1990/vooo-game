import * as T from 'three'
import {V,rng,TAU,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval,axes} from '../../src/art/loft'
import {piping,petal} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {cavern,depth} from './hill'
import {indigo,bronze,honey} from '../../src/environment/keepsakes'

// A curl of luminous caps leads from the first web to the seed niche.
export function nursery(u:Fields){
  const b=new Draft(),pale=new Draft(),lit=new Draft()
  const r=rng(92)
  for(const [n,s,count] of [[48.94,1,6],[50.04,-1,12],[51.79,1,6],[52.77,-1,6],[54.56,1,11],[56.42,-1,10],[58.92,1,8],[59.68,-1,15],[60.16,1,12]]){
     const hue=r()>.33?0x52bdb7:0x4687be
     for(let i=0;i<count;i++){
        const z=-n+r(-.584,.461)
        const x=cavern(-z)+s*r(1.393,1.86)
        const scale=i===0?1.71:r(.49,1.28)
        const foot=new V(x,depth(-z)-.10,z)
        const head=foot.clone().add(new V(-s*.102*scale,.356*scale,r(-.078,.078)))
        const radius=scale*r(.056,.113)
        piping(pale,[foot,foot.clone().lerp(head,.62).add(new V(.033*s,0,0)),head],radius*.26,0x90c5b9,6,2)
        const rotation=axes(new V(-s*r(.13,.62),1,r(-.314,.23)))
        loft(lit,[[-.025,0,0],[0,radius,radius],[radius*.53,radius*.678,radius*.666],[radius*.776,0,0]],hue,
           {origin:head,rotation,segments:12,steps:2,pigment:(c,a,_h,v)=>{
              c.lerp(new T.Color(0xbbffde),.192+.632*smooth(.79,.29,v)+.095*Math.cos(a*12))
           }})
        for(let j=0;j<4;j++){
           const a=(j+.052*i)*TAU/4,w=radius*.07
           const point=new V(.617*radius*Math.sin(a),.597*radius,.616*radius*Math.cos(a)).applyQuaternion(rotation).add(head)
           oval(lit,point,w,w,w,0xd6ffe7,{segments:5,steps:3})
        }
     }
  }
  // The five petals on the cloud seal recur on the socket of the Star Seed.
  const n=59.97
  const foot=new V(cavern(n)-.36,depth(n),-n)
  loft(b,[[-.08,.511,.511],[.062,.526,.526],[.114,.48,.48],[.148,.33,.33],[.194,.263,.263],[.229,0,0]],indigo,
       {origin:foot,segments:20})
  loft(b,[[.072,.528,.528],[.106,.512,.512],[.125,.47,.47]],bronze,{origin:foot,segments:20})
  for(let j=0;j<10;j++){
     const a=j*TAU/10
     const tip=new V(.366*Math.sin(a),j%2?.411:.621,.366*Math.cos(a)).add(foot)
     const cross=new V(Math.cos(a),0,-Math.sin(a)).multiplyScalar(.089)
     petal(b,foot.clone().setY(foot.y+.182),tip,cross,j%2?0x4a8475:honey,new V(0,-.164,0))
     oval(lit,tip,.033,.045,.033,0x96f6c7,{segments:8,steps:4})
  }
  const base=foot.clone().add(new V(.186,1.484,-.59))
  for(const R of [.863,.916]){
     const circle=Array.from({length:43},(_,i)=>{
       const a=i*TAU/42
       return new V(R*Math.sin(a),R*Math.cos(a),0).add(base)
     })
     piping(b,circle,R>.9?.032:.017,R>.9?indigo:bronze,7,1)
  }
  for(let i=0;i<10;i++){
     const a=i*TAU/10
     const delta=new V(Math.sin(a),Math.cos(a),0)
     const root=base.clone().addScaledVector(delta,.777)
     const end=base.clone().addScaledVector(delta,i%2?.991:1.228)
     petal(b,root,end,new V(Math.cos(a)*.073,-Math.sin(a)*.073,0),i%2?0x5c9582:honey)
     oval(lit,end,.031,.031,.031,0xfed48a,{steps:5,segments:7})
  }
  const g=new T.Group()
  g.add(lit.mesh(celPaint(u,'add=base*(.661+.042*sin(2.*t+P.z*2.));'),'Milk caps and pearls'),
     pale.mesh(celPaint(u),'Fine stems'),b.mesh(celPaint(u),'Seed socket'))
  g.children.forEach(m=>m.userData.noClip=true)
  return g
}
