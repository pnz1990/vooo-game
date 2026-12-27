import {describe,expect,it} from 'vitest'
import * as T from 'three'
import {V,TAU,mix,rng,smooth} from '../src/math'
import {lights} from '../src/render/field'
import {great,lotus,small,type Whorl} from '../src/environment/lotus'

// The petals as they were first written down, one point at a time.
function petal(w:Whorl,a:number,size:number,tilt:number,x:number,v:number,open:number){
   const f=smooth(w.late,w.late+.62,open),spring=f+.09*Math.sin(f*Math.PI)*Math.sin(f*5)
   const lean=mix(.62,w.lie*.62,spring)+tilt,bend=mix(-1.32,w.lie*.38+w.roll*.25,spring),lip=w.roll*smooth(.3,1,f)
   let q=0,y=0
   for(let i=0;i<8;i++){const s=(i+.5)/8*v,g=lean+bend*s+lip*s**4;q+=Math.sin(g)*v/8;y+=Math.cos(g)*v/8}
   const g=lean+bend*v+lip*v**4,L=w.long*size,half=w.wide*size*Math.sin(Math.PI*(v*.955+.03)**.72)**.82
   const cup=mix(.62,.24,f)*half*x*x,ruffle=.03*w.long*Math.sin(v*9+x*3+a)*smooth(.4,1,v)*Math.abs(x)*f
   const rad=.05*w.long+q*L-Math.cos(g)*(cup+ruffle),up=y*L+Math.sin(g)*(cup+ruffle),side=x*half
   return new V(Math.sin(a)*rad+Math.cos(a)*side,up,Math.cos(a)*rad-Math.sin(a)*side)
}
describe('A flower that opens',()=>{
   it.each([['great',great,5],['small',small(0xb0486a,0xec94a8,0xffdcd6,1.18),30]] as const)('keeps every point of its petals (%s)',(_,whorls,seed)=>{
      const flower=lotus(lights(),whorls,{seed}),mesh=flower.getObjectByName('Petals') as T.Mesh,{position,normal}=mesh.geometry.attributes
      let off=0,turned=0
      for(const open of [0,.08,.1025,.12,.37,.71,1]){
         flower.userData.set(open)
         const r=rng(seed)
         let at=0
         for(const w of whorls)for(let k=0;k<w.count;k++){
            const a=w.turn+k*TAU/w.count+r(-.05,.05),size=r(.93,1.07),tilt=r(-.05,.05),to=(x:number,v:number)=>petal(w,a,size,tilt,x,v,open)
            for(let j=0;j<12;j++)for(let i=0;i<7;i++,at++){
               const v=j/11,x=i/6*2-1,p=to(x,v)
               off=Math.max(off,Math.abs(position.getX(at)-Math.fround(p.x)),Math.abs(position.getY(at)-Math.fround(p.y)),Math.abs(position.getZ(at)-Math.fround(p.z)))
               const n=to(x,Math.min(1,v+.03)).sub(to(x,Math.max(0,v-.03))).cross(to(Math.min(1,x+.05),v).sub(to(Math.max(-1,x-.05),v))).normalize()
               turned=Math.max(turned,n.distanceTo(new V().fromBufferAttribute(normal as T.BufferAttribute,at)))
            }
         }
         expect(at).toBe(position.count)
      }
      expect(off).toBe(0)
      expect(turned).toBeLessThan(1e-6)
   })
})
