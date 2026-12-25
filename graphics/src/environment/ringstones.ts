import * as T from 'three'
import type {Draft} from '../art/mesh'
import {V,TAU,mix,noise,rng,smooth} from '../math'

/** A flat ring of worn wedge stones round the origin, its top at zero. Two
 * places in it carry a carved band, which one reads from above. */
export function stoneRing(b:Draft,{inner,outer,stones,deep=.5,seed=1,tones=[0x857c92,0x928799,0x776d86,0x8d8496],arc=[0,TAU],ragged=0}:{inner:number;outer:number;stones:number;deep?:number;seed?:number;tones?:readonly number[]
   /** Only a part of the ring; and how unlike in length its pieces are. */
   arc?:readonly [from:number,to:number];ragged?:number}){
   const r=rng(seed),p=new V(),c=new T.Color(),us=[-1,-1,-.93,-.6,-.2,.2,.6,.93,1,1]
   for(let k=0;k<stones;k++){
      const a0=mix(arc[0],arc[1],k/stones)+r(-.004,.016),a1=mix(arc[0],arc[1],(k+1)/stones)-.03/outer*2,far=outer-ragged*r(),first=b.count,ink=new T.Color(tones[Math.floor(r()*tones.length)]).multiplyScalar(r(.86,1.12)),dy=r(-.022,.014),shift=r(),tilt=r(-.012,.012)
      us.forEach((v,j)=>us.forEach((u,i)=>{
         const skirt=j===0||j===9||i===0||i===9,edge=Math.max(Math.abs(u),Math.abs(v)),a=mix(a0,a1,(u+1)/2),rad=mix(inner+.02,far-.02,(v+1)/2)+(noise(a*9+seed,v*2)-.5)*.05
         const chip=Math.max(0,noise(a*7+seed*3,rad*1.7)-.62)*smooth(.8,1,edge)*.35
         p.set(Math.cos(a)*rad,skirt?-deep:dy+tilt*u+(noise(a*11+seed,rad*2.3)-.5)*.03-.055*smooth(.9,1,edge)-chip,-Math.sin(a)*rad)
         c.copy(ink).multiplyScalar(.86+.26*noise(a*8,rad*1.3))
         b.point(p,c,u*.5+.5,v*.5+.5,skirt?.45:mix(1,.72,smooth(.86,1,edge)),0,shift)
      }))
      b.join(first,9,9)
   }
}
/** A channel that lies in the stone: a dark bed between two bronze rims.
 * patchUV.y runs along it in metres; A.y is 1 in the bed. */
export function channel(b:Draft,line:readonly V[],{half=.17,high=.05,tone=0x8a6a4c}:{half?:number;high?:number;tone?:number}={}){
   const curve=new T.CatmullRomCurve3(line.map(p=>p.clone()),false,'centripetal'),long=curve.getLength(),rows=Math.max(6,Math.round(long*5)),t=new V(),side=new V(),p=new V(),first=b.count,rim=new T.Color(tone),bed=new T.Color(0x2a2230)
   const cut:[number,number,number][]=[[-1.55,-.03,0],[-1.42,1,0],[-1.05,1,0],[-.92,.18,1],[0,.12,1],[.92,.18,1],[1.05,1,0],[1.42,1,0],[1.55,-.03,0]]
   for(let j=0;j<=rows;j++){
      const f=j/rows;curve.getPointAt(f,p);curve.getTangentAt(f,t);side.set(-t.z,0,t.x).normalize()
      for(const [x,y,m] of cut)b.point(new V(p.x+side.x*x*half,p.y+y*high,p.z+side.z*x*half),m?bed:rim,x,f*long,m?.75:1,m,.4)
   }
   b.join(first,cut.length-1,rows,true)
   return {curve,long}
}
