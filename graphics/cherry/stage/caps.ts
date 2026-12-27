import * as T from 'three'
import {V,TAU,mix,noise,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import type {Fields} from '../../src/render/field'
import {turf} from '../../src/render/soils'
import {cap,carpet,drowned,flagged,heart,inset,isles,onCap,trodden,type Isle} from './isles'

// The living tops. Rows crowd together at the rim, where the turf rolls over.
function top(s:Isle,b:Draft){
   const girth=TAU*Math.sqrt((s.w*s.w+s.d*s.d)/2),grain=s.far?1.5:s===heart?.72:.5
   const seg=Math.round(girth/grain),rows=Math.round(Math.min(s.w,s.d)/(grain*1.05)),q:[number,number]=[0,0],p=new V(),c=new T.Color(1,1,1)
   for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){
      const f=j/rows,share=1-(1-f)**1.18,a=(i%seg)*TAU/seg
      onCap(s,a,share,q)
      const [x,n]=q,edge=j===rows?0:Math.max(0,inset(s,x,n)),y=cap(s,x,n,edge),road=trodden(s,x,n)
      p.set(x,y,-n)
      const shade=s===heart?mix(.7,1,smooth(11,19,Math.hypot(x,n))):1
      b.point(p,c,road,edge,shade,s.far?.3*smooth(.4,.7,noise(x*.2,n*.2)):carpet(s,x,n,road),s.far?0:flagged(s,x,n)||-smooth(.42,-.5,drowned(s,x,n)))
   }
   b.join(0,seg,rows,true)
}
// The turf rolls over the brink and ends in its own shade. What hangs from
// it is planted there. Far isles are cut into blades instead.
function fringe(s:Isle,b:Draft){
   const r=rng(Math.round(s.seed*177)+3),girth=TAU*Math.sqrt((s.w*s.w+s.d*s.d)/2),grain=s.far?.62:.3
   const seg=Math.round(girth/grain/2)*2,size=Math.sqrt(s.w*s.d),q:[number,number]=[0,0],p=new V(),c=new T.Color(1,1,1)
   const long=Array.from({length:seg},(_,i)=>{
      const a=i*TAU/seg,x=Math.cos(a)*size*.5,y=Math.sin(a)*size*.5
      const l=.24+.62*noise(x*.8+s.seed,y*.8)**1.5+.75*smooth(.62,.9,noise(x*.33-s.seed,y*.33))
      return s.far?l*1.7*(i%2?r(.28,.62):r(.78,1.25)):(.3+.62*l)*r(.86,1.14)
   })
   const first=b.count
   for(let j=0;j<6;j++)for(let i=0;i<=seg;i++){
      const k=i%seg,a=k*TAU/seg
      onCap(s,a,1,q)
      // Towards a fall the turf slips back under its own edge. Rolled, it
      // would stick out into the water like a sawn off pipe.
      const dry=s.far?1:smooth(.1,2.1,drowned(s,q[0],q[1])),l=long[k]*mix(.22,1,dry)
      const out=[-.55,-.16,.13,.2,.15,.05][j]*(s.far?1.8:mix(.4,1,dry))-.75*(1-dry)
      onCap(s,a,1+out/size,q)
      const edge=Math.max(0,-out),lip=cap(s,...onCap(s,a,.999),0)
      const y=j===0?cap(s,q[0],q[1],Math.max(.02,inset(s,q[0],q[1])))-.05:j===1?lip+.2:j===2?lip+.1:lip+.02-l*[0,0,0,.34,.72,1][j]
      // The bed runs over it there.
      p.set(q[0],y-.4*(1-dry),-q[1])
      b.point(p,c,9,j<2?edge:-l*[0,0,.12,.4,.8,1.2][j]-.02,j<2?1:mix(.98,.62,(j-2)/3),j<2?carpet(s,q[0],q[1],9)*.6:0,0)
   }
   b.join(first,seg,5,true)
}
export function caps(u:Fields){
   const root=new T.Group(),mat=turf(u)
   root.name='Caps'
   for(const s of isles){
      const b=new Draft(),f=new Draft()
      top(s,b);fringe(s,f)
      const m=b.mesh(mat,'Cap '+s.id),e=f.mesh(mat,'Fringe '+s.id)
      e.userData.noClip=true
      if(s.far)m.userData.noShade=e.userData.noShade=m.userData.noClip=true
      root.add(m,e)
   }
   return root
}
