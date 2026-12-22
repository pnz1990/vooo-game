import * as T from 'three'
import {V,TAU,mix,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {piping} from '../../src/cast/form'
import type {Fields} from '../../src/render/field'
import {lit} from './props'

// A flower that can be asked to open. Every petal is a strip that bends
// from the root up: shut, it leans out and closes over the heart. Open, it
// lies back and rolls its lip.
export interface Whorl{count:number;long:number;wide:number;lie:number;roll:number;turn:number;late:number;deep:number;mid:number;pale:number}
const cols=6,rows=11
interface Leaf{w:Whorl;a:number;size:number;tilt:number;from:number}
export function lotus(u:Fields,whorls:readonly Whorl[],{heart=0xffd98a,glow=0xffb7a0,seed=5,stamens=46}={}){
   const root=new T.Group(),b=new Draft(),r=rng(seed),heat={value:0},leaves:Leaf[]=[],p=new V(),c=new T.Color(),deep=new T.Color(),mid=new T.Color(),pale=new T.Color()
   for(const w of whorls){
      deep.set(w.deep);mid.set(w.mid);pale.set(w.pale)
      for(let k=0;k<w.count;k++){
         const leaf:Leaf={w,a:w.turn+k*TAU/w.count+r(-.05,.05),size:r(.93,1.07),tilt:r(-.05,.05),from:b.count}
         leaves.push(leaf)
         for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
            const v=j/rows,x=i/cols*2-1
            c.copy(deep).lerp(mid,smooth(0,.42,v)).lerp(pale,smooth(.45,1,v+.22*Math.abs(x)**2)).multiplyScalar(1-.09*Math.abs(Math.sin(x*7.5))*(1-.5*v))
            b.point(p.set(x,v,0),c,x,v,mix(.55,1,smooth(0,.5,v)),smooth(.75,.05,v)*(1-.4*Math.abs(x)),k*.17%1)
         }
         b.join(leaf.from,cols,rows)
      }
   }
   const place=(o:Leaf,x:number,v:number,open:number,out:V)=>{
      const {w}=o,f=smooth(w.late,w.late+.62,open),spring=f+.09*Math.sin(f*Math.PI)*Math.sin(f*5)
      const lean=mix(.62,w.lie*.62,spring)+o.tilt,bend=mix(-1.32,w.lie*.38+w.roll*.25,spring),lip=w.roll*smooth(.3,1,f)
      let q=0,y=0
      const n=8
      for(let i=0;i<n;i++){const s=(i+.5)/n*v,g=lean+bend*s+lip*s**4;q+=Math.sin(g)*v/n;y+=Math.cos(g)*v/n}
      const g=lean+bend*v+lip*v**4,L=w.long*o.size,half=w.wide*o.size*Math.sin(Math.PI*(v*.955+.03)**.72)**.82
      const cup=mix(.62,.24,f)*half*x*x,ruffle=.03*w.long*Math.sin(v*9+x*3+o.a)*smooth(.4,1,v)*Math.abs(x)*f
      // Across the petal, and in towards the axis at its edges.
      const rad=.05*w.long+q*L-Math.cos(g)*(cup+ruffle),up=y*L+Math.sin(g)*(cup+ruffle),side=x*half,sa=Math.sin(o.a),ca=Math.cos(o.a)
      return out.set(sa*rad+ca*side,up,ca*rad-sa*side)
   }
   const mesh=b.mesh(lit(u,heat,'float vein=.5+.5*sin(patchUV.x*26.);base*=1.-.07*vein*(1.-patchUV.y);rim=.24;wrap=.24;spice=.5;add=C*A.y*heat*1.15+base*heat*.16;'),'Petals'),g=mesh.geometry as T.BufferGeometry
   const pos=g.getAttribute('position') as T.BufferAttribute,nor=g.getAttribute('normal') as T.BufferAttribute,d1=new V(),d2=new V(),q=new V()
   pos.setUsage(T.DynamicDrawUsage);nor.setUsage(T.DynamicDrawUsage)
   let shown=-1
   const set=(open:number)=>{
      if(Math.abs(open-shown)<.0015)return
      shown=open
      for(const o of leaves)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
         const v=j/rows,x=i/cols*2-1,k=o.from+j*(cols+1)+i
         place(o,x,v,open,p);pos.setXYZ(k,p.x,p.y,p.z)
         place(o,Math.min(1,x+.05),v,open,d1).sub(place(o,Math.max(-1,x-.05),v,open,q))
         place(o,x,Math.min(1,v+.03),open,d2).sub(place(o,x,Math.max(0,v-.03),open,q))
         d2.cross(d1).normalize();nor.setXYZ(k,d2.x,d2.y,d2.z)
      }
      pos.needsUpdate=nor.needsUpdate=true
      core.scale.setScalar(mix(.45,1,smooth(.15,.8,open)));core.visible=open>.06
   }
   // The heart, with a crown of threads.
   const core=new T.Group(),gold=new Draft(),size=whorls[whorls.length-1].long
   loft(gold,[[0,.05,.05],[.05,.16,.16],[.2,.21,.21],[.29,.19,.19],[.33,.1,.1],[.34,0,0]].map(([y,a,e])=>[y*size,a*size,e*size] as [number,number,number]),heart,{segments:18,steps:2,mask:(_a,_y,t)=>[1,.35+.5*t,0]})
   for(let i=0;i<9;i++){const a=i*2.4,s=.045*size*Math.sqrt(i);oval(gold,new V(Math.cos(a)*s,.335*size,Math.sin(a)*s),.022*size,.018*size,.022*size,0x9a8a3c,{segments:7,steps:4})}
   for(let i=0;i<stamens;i++){
      const a=i*2.39996,e=r(.24,.42)*size,h=r(.3,.46)*size,s=Math.sin(a),k=Math.cos(a),tip=new V(s*e,h,k*e)
      piping(gold,[new V(s*.12*size,.04*size,k*.12*size),new V(s*e*.72,h*.55,k*e*.72),tip],.0085*size,glow,4,3)
      const n=gold.count;oval(gold,tip,.02*size,.03*size,.02*size,0xffe9b0,{segments:6,steps:4});for(let m=n;m<gold.count;m++)gold.mask[3*m+1]=1.3
   }
   core.add(gold.mesh(lit(u,heat,'add=C*(.12+A.y*heat*1.4);rim=.2;wrap=.3;'),'Heart of gold'))
   root.add(mesh,core)
   set(0)
   root.userData.set=set;root.userData.heat=heat
   return root
}
export const great:Whorl[]=[
   {count:6,long:2.1,wide:.6,lie:1.72,roll:.5,turn:.3,late:0,deep:0x4a6148,mid:0x7c9562,pale:0xb9b987},
   {count:9,long:3.25,wide:.98,lie:1.5,roll:.55,turn:0,late:.04,deep:0xa8415f,mid:0xe48a9d,pale:0xfad3cd},
   {count:9,long:3,wide:.9,lie:1.14,roll:.4,turn:.35,late:.14,deep:0xb54a66,mid:0xec9cab,pale:0xfddcd2},
   {count:7,long:2.55,wide:.8,lie:.76,roll:.28,turn:.1,late:.26,deep:0xc25c72,mid:0xf3b0b6,pale:0xffe8da}
]
export const small=(deep:number,mid:number,pale:number,s=1):Whorl[]=>[
   {count:5,long:.62*s,wide:.2*s,lie:1.7,roll:.5,turn:.3,late:0,deep:0x4a6148,mid:0x7c9562,pale:0xb9b987},
   {count:7,long:.98*s,wide:.33*s,lie:1.42,roll:.55,turn:0,late:.04,deep,mid,pale},
   {count:6,long:.84*s,wide:.3*s,lie:.92,roll:.35,turn:.4,late:.2,deep,mid,pale}
]
