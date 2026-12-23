import * as T from 'three'
import {TAU,V,clamp,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'

// The Dew Flask. It comes out of a chest in the Cherry Sky, and a bigger one
// stands on Moss's counter wherever Moss is.
const red=0xb8433f,wood=0x7a4a2c,fine={segments:14,steps:6}
export function dewFlask(u:Fields){
   const root=new T.Group(),glass=new Draft(),b=new Draft()
   loft(glass,[[-.142,0,0],[-.14,.052,.052],[-.112,.094,.094],[-.064,.108,.108],[-.016,.088,.088],[.022,.046,.046],[.046,.044,.044],[.076,.062,.062],[.104,.057,.057],[.126,.030,.030],[.146,.022,.022]],0x86d8d2,{segments:30,steps:3,
      pigment:(c,a,y)=>{c.lerp(new T.Color(0xe9fff4),clamp(.24*smooth(.5,.95,Math.cos(a-.6))+.5*smooth(-.02,.08,y)));if(y<.03)c.lerp(new T.Color(0x3fb7c4),.42*smooth(.03,-.12,y))}})
   loft(b,[[.14,.026,.026],[.146,.029,.029],[.172,.027,.027],[.178,.019,.019],[.18,0,0]],wood,{segments:14,steps:2})
   for(const y of [.030,.041])piping(b,Array.from({length:19},(_,i)=>{const a=i*TAU/18;return new V(Math.sin(a)*.050,y,Math.cos(a)*.050)}),.0068,red,6,1)
   for(const s of [-1,1])piping(b,[new V(s*.01,.036,.052),new V(s*.03,-.004,.082),new V(s*.026,-.058,.118),new V(s*.034,-.096,.112)],.0052,red,5,3)
   oval(b,new V(0,.036,.056),.014,.012,.01,0xd4625a,fine)
   root.add(glass.mesh(celPaint(u,'rim=.5;wrap=.3;add=base*(.16+.07*sin(t*2.1+P.y*21.));'),'Dew'),b.mesh(celPaint(u,'rim=.3;wrap=.2;add=base*.26;'),'Cord and cork'))
   return root
}
