import * as T from 'three'
import {V,rng,TAU} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {ring,sweep,timber} from '../../src/art/sweep'
import {oval} from '../../src/art/loft'
import {petal} from '../../src/cast/form'
import {material} from '../../src/render/surface'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {honey,sigil} from '../../src/environment/keepsakes'
export {echoTablet} from '../../src/environment/tablet'

const turquoise=0x5edfc9,parchment=0xffdf84

export function singingVines(u:Fields){
   const assembly=new T.Group(),r=rng(9241)
   assembly.name='The sleeping brier'
   for(const side of [-1,1]){
      const bow=new T.Group(),thorn=new Draft(),leaves=new Draft(),buds=new Draft()
      bow.position.set(-side*2.895,0,0)
      for(let j=0;j<6;j++){
         const a=.733*j,weight=r(.041,.132)
         const point=(f:number)=>new V(side*f*(3.12+.227*Math.sin(j*43)),
            -.416+f*(.912+j*.494)+.371*Math.sin(a+6.79*f)*f,.143*Math.cos(j*8.191+f*7.83))
         sweep(thorn,Array.from({length:12},(_,i)=>ring(point(i/11),weight*(1.24-i/11))),
            new T.Color(j%2?0x56383b:0x514844),{sides:9,divisions:25,ribs:a=>1+.076*Math.cos(5*a)})
         for(let k=0;k<13;k++){
            const f=.136+.077*k*r(.736,1)
            const root=point(f),p=r(0,TAU)
            const tip=root.clone().add(new V(.23*side*Math.sin(p),.316*Math.cos(p),.147))
            petal(leaves,root,tip,new V(.081*Math.cos(p),-.07*side*Math.sin(p),.044),
               r()>.5?0x527572:0x9dc068,new V(.015,.027,.044))
            if(r()<.154){
               const heart=root.clone().add(new V(0,.036,.148))
               sigil(buds,heart,.13,r()<.51?turquoise:parchment,p)
               oval(buds,heart,.043,.047,.038,honey,{segments:7,steps:4})
            }
         }
      }
      bow.add(thorn.mesh(material(u,timber),'Thickets'),leaves.mesh(material(u,'thin=.55;rim=.12;'),'Curling leaves'),
         buds.mesh(celPaint(u,'add=base*(.281+.17*cos(t*2.4+P.x));'),'Flowers'))
      bow.traverse(o=>o.userData.noShade=true)
      assembly.add(bow)
   }
   return assembly
}
