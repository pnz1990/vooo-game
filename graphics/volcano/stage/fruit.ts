import * as T from 'three'
import {TAU,V,clamp,rng,smooth,up} from '../../src/math'
import {oval} from '../../src/art/loft'
import type {Draft} from '../../src/art/mesh'
import {blade} from '../../src/art/petals'

// The fruit on the ferry islands is seen at arm's length. Displace the
// skin into little cups, then seat the gold seeds in the same coordinates.
export function fieldBerry(b:Draft,p:V,axis:V,seed:number,far=false){
   const r=rng(172025+seed),q=new T.Quaternion().setFromUnitVectors(up,axis)
   const count=[6,9,11,13,14,12,9],first=b.count
   const rows=count.map((n,i)=>Array.from({length:n},(_,j)=>({
      a:(j+.495*(i%2)+r(-.14,.14))*TAU/n,v:.174+.105*i+r(-.016,.016),w:r(.048,.079)
   })))
   const radius=(v:number)=>.852*Math.sin(v*Math.PI)*(.576+.779*v)
   function pick(v:number,a:number,pit=0){
      const w=radius(v)*(1+.023*Math.cos(a*5+v)+.017*Math.sin(3*a-.53*v))-.037*pit
      const y=-Math.cos(v*Math.PI)*1.051+.029*Math.sin(a*3+v)*v+.024*pit*Math.cos(v*Math.PI)
      return new V(Math.sin(a)*w,y,Math.cos(a)*w).applyQuaternion(q).add(p)
   }
   const dark=new T.Color(0x912033),mid=new T.Color(0xef2b31),sun=new T.Color(0xff7545)
   const n=far?26:72,m=far?13:35
   for(let i=0;i<=m;i++){
      const v=i/m,w=radius(v)
      for(let j=0;j<=n;j++){
         const a=TAU*(j%n)/n
         let pit=0
         if(!far)for(const row of rows)for(const o of row){
            if(Math.abs(o.v-v)>.08)continue
            const x=Math.abs(a-o.a)
            const d=(Math.min(x,TAU-x)*w/o.w)**2+((o.v-v)*26)**2
            if(d<2.25)pit=Math.max(pit,Math.exp(-d*1.56))
         }
         const pink=smooth(.41,.99,v+.074*Math.cos(a*3))
         const c=dark.clone().lerp(mid,clamp(.076+v*1.44)).lerp(sun,pink*.816)
         c.multiplyScalar((.951+.069*Math.cos(6*a-12*v)+.031*Math.sin(14*v+3*a))*(1-pit*.49))
         b.point(pick(v,a,pit),c,a,v,.52+.48*v,0,1)
      }
   }
   b.join(first,n,m)
   for(const row of rows)for(const {a,v,w} of row){
      const pt=pick(v,a,far?-.09:.39),tint=r()>.37?0xffba43:0xffd665
      if(far){
         // Beyond arm's reach keep the profile, crown and every seed in
         // place. A foreshortened pair of triangles stands in for its cup.
         const side=new V(Math.cos(a),0,-Math.sin(a)).applyQuaternion(q)
         const along=pick(v+.013,a).sub(pick(v-.013,a)).normalize()
         const c=new T.Color(tint),k=b.count
         b.point(pt.clone().addScaledVector(along,-w*.956),c)
         b.point(pt.clone().addScaledVector(side,w*.69),c)
         b.point(pt.clone().addScaledVector(along,w*.997),c)
         b.point(pt.clone().addScaledVector(side,-w*.69),c)
         b.quad(k,k+1,k+2,k+3)
      }else oval(b,pt,.42*w,.753*w,.43*w,tint,{segments:6,steps:4})
   }
   const top=p.clone().addScaledVector(axis,1.049)
   for(let i=0;i<9;i++){
      const a=i*TAU/9
      const lie=new V(Math.sin(a),0,Math.cos(a)).applyQuaternion(q)
      const tip=top.clone().addScaledVector(lie,r(.57,.82)).addScaledVector(axis,r(-.23,.066))
      const span=new V(Math.cos(a),0,-Math.sin(a)).applyQuaternion(q).multiplyScalar(r(.13,.22))
      blade(b,top,tip,axis.clone().multiplyScalar(.19),span,new T.Color(0x304525),new T.Color(0x8caa32),
         {rows:far?3:7,cols:far?2:4,weight:-1,crease:-.24,curl:.2})
   }
}
