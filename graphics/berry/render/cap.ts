import * as T from 'three'
import {V,TAU,mix,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'

// The Foreman's Cap: a hard yellow hat with three ridges, a peak, and a brass
// badge. Its zero is the middle of his head, and it looks along z.
const yellow=0xe8a92c,deep=0x7a4a22
export function hardHat(u:Fields){
   const b=new Draft(),ink=new T.Color(yellow),inner=new T.Color(deep),w=48,h=14,p=new V(),c=new T.Color()
   const rim=(a:number)=>1.40+.10*Math.cos(a),rx=.234,ry=.213,rz=.254
   for(const inside of [false,true]){
      const k=b.count,s=inside?.95:1
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
         const a=i/w*TAU,l=Math.max(.001,j/h)*rim(a),x=Math.sin(a)*Math.sin(l),y=Math.cos(l),z=Math.cos(a)*Math.sin(l)
         // Three ridges from front to back.
         const rib=inside?0:.013*smooth(1.3,.6,l)*(Math.exp(-((x/.10)**2))+.7*Math.exp(-(((Math.abs(x)-.42)/.09)**2)))
         p.set(x*rx,y*ry,z*rz).multiplyScalar(s+rib/.2)
         c.copy(inside?inner:ink).multiplyScalar(inside?.8:.86+.16*y)
         b.point(p,c,i/w,j/h,inside?.6:1)
      }
      b.join(k,w,h,!inside)
   }
   // The brim: a finger wide all round, and a peak in front.
   const k=b.count
   for(let j=0;j<=3;j++)for(let i=0;i<=w;i++){
      const a=i/w*TAU,l=rim(a),out=mix(.010,.085,smooth(.2,.95,Math.cos(a))),f=[0,1,1,0][j],x=Math.sin(a),z=Math.cos(a)
      p.set(x*(Math.sin(l)*rx+out*f),Math.cos(l)*ry-.012*f*smooth(.2,.9,z)-(j>1?.013:0)+.004,z*(Math.sin(l)*rz+out*f))
      c.copy(ink).multiplyScalar(j>1?.62:.96);b.point(p,c,i/w,j/3,1)
   }
   b.join(k,w,3,true)
   const band=Array.from({length:41},(_,i)=>{const a=i/40*TAU,l=rim(a)-.10;return new V(Math.sin(a)*Math.sin(l)*rx*1.012,Math.cos(l)*ry*1.012,Math.cos(a)*Math.sin(l)*rz*1.012)})
   piping(b,band,.0085,deep,40,4)
   oval(b,new V(0,.082,.240),.030,.033,.012,0xc77f33,{segments:16,steps:6});oval(b,new V(0,.082,.249),.019,.021,.009,0xffe6a0,{segments:14,steps:5})
   return b.mesh(celPaint(u,'wrap=.2;rim=.25;add=base*.10;'),'Foreman’s Cap')
}
