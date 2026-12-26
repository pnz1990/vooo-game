import * as T from 'three'
import {oval} from '../art/loft'
import {Draft} from '../art/mesh'
import {ring,sweep} from '../art/sweep'
import {celPaint} from '../cast/paint'
import {V,mix} from '../math'
import type {Fields} from '../render/field'

/** Little lamps on a line that sags between two points. They come on at dusk. */
export function lightStrings(u:Fields,lines:readonly (readonly [from:V,to:V,sag?:number])[],inks:readonly number[]=[0xffc56a,0xff9f7a,0xc79bff,0x9fe6c0]){
   const root=new T.Group(),line=new Draft(),bulb=new Draft();root.name='Strings of lamps'
   lines.forEach(([from,to,sag=1],j)=>{
      const p=(f:number)=>from.clone().lerp(to,f).setY(mix(from.y,to.y,f)-sag*4*f*(1-f)),n=Math.max(3,Math.round(from.distanceTo(to)/.95))
      sweep(line,Array.from({length:13},(_,i)=>ring(p(i/12),.012)),new T.Color(0x4a3a30),{sides:5,divisions:26})
      for(let i=1;i<n;i++){
         const q=p(i/n),c=inks[(i+j)%inks.length]
         oval(line,q.clone().add(new V(0,-.035,0)),.028,.035,.028,0x6a4a34,{segments:8,steps:4})
         oval(bulb,q.clone().add(new V(0,-.125,0)),.062,.085,.062,c,{segments:12,steps:8,mask:()=>[1,(i*.37+j*.21)%1,0]})
      }
   })
   const glow=celPaint(u,'float f_=.9+.1*sin(t*2.1+A.y*40.);base*=mix(.62,1.,day);add=C*mix(1.7,.16+.35*gold,day)*f_;rim=.1;wrap=.24;broad=.40;')
   const m=bulb.mesh(glow,'Little lamps');m.userData.noShade=true
   root.add(line.mesh(celPaint(u),'Lamp line'),m)
   return root
}
