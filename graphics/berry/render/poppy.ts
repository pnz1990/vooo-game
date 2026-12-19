import * as T from 'three'
import {TAU,V,rng} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {loft,oval} from '../../src/art/loft'
import {blade} from '../../src/art/petals'
import {meadowMaterial} from '../../src/art/meadow'
import type {Fields} from '../../src/render/field'
import {celPaint} from '../../src/cast/paint'

// Long bladed leaves break up the outline of a wind flower. Floating
// petals trace the rotating column of warm air, even when seen from above.
export function poppy(u:Fields){
   const g=new T.Group(),fan=new Draft(),face=new Draft(),petals=new Draft(),stream=new Draft()
   const r=rng(89132)
   const c0=new T.Color(0x165050),c1=new T.Color(0x92c45b)
   for(let i=0;i<22;i++){
      const a=i*2.40001+r(-.151,.151)
      const long=new V(Math.cos(a),0,Math.sin(a))
      const across=new V(-long.z,0,long.x)
      blade(fan,new V(0,-.053,0),long.clone().multiplyScalar(r(.76,1.35)).setY(r(.029,.316)),
        new V(0,r(.014,.234),0),across.multiplyScalar(r(.124,.273)),c0,c1,
        {rows:6,cols:4,crease:.249,curl:.173,wind:.23,weight:.62})
   }
   loft(face,[[-.06,.217,.217],[.23,.213,.213],[.307,.41,.41],[.391,.42,.42],[.439,.312,.312],[.456,0,0]],0xc55929)
   for(let j=0;j<71;j++){
      const a=j*2.39993,l=Math.sqrt(j/70)*.37
      const p=new V(Math.sin(a)*l,.473-.054*(j/70)**3,Math.cos(a)*l)
      oval(face,p,.038,.046,.038,j%5?0xffc242:0xffef81,{segments:7,steps:3})
   }
   for(let j=0;j<3;j++)for(let i=0;i<14;i++){
     const a=i*TAU/14+j*.191
     const l=new V(Math.cos(a),0,Math.sin(a)),s=new V(-l.z,0,l.x)
     blade(petals,l.clone().multiplyScalar(.21).setY(.229+.031*j),
       l.clone().multiplyScalar((1.031-.15*j)*r(.94,1.12)).setY(r(.32,.53)+.086*j),
       new V(.018,r(-.041,.092),.02),s.multiplyScalar(.166-.019*j),
       new T.Color(j===0?0xc53d2b:0xff761d),new T.Color(j===2?0xffeb7c:0xffb83b),
       {rows:6,cols:4,crease:-.27,curl:.26,taper:.54,wind:.21})
   }
   for(let i=0;i<42;i++){
      const start=stream.count
      const a=r(0,TAU),h=r(),rad=r(.339,.986)
      const v=new V(Math.cos(a),0,Math.sin(a)).multiplyScalar(rad)
      const c=new T.Color(i%3?0xfffbba:0x91f5db)
      const len=r(.031,.11)
      for(const [x,y] of [[-1,0],[0,-2],[1,0],[0,2]]){
         stream.point(new V(v.x+x*len*.51,y*len,v.z+x*len*.27),c,h,rad,.989,v.x,v.z)
      }
      stream.quad(start,start+1,start+2,start+3)
   }
   const wind=celPaint(u,'add=base*.86;',{},`
     float h=fract(t*.53+uv.x);
     float a=t*2.85+h*2.31;
     mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
     vec2 delta=spin*(position.xz-A.yz)*sin(h*3.14159);
     vec2 rad=spin*A.yz*(1.-h*.44);
     P.xz+=(rad+delta)-position.xz;
     P.y+=.34+3.211*h;
   `)
   const draft=stream.mesh(wind,'Rising pollen')
   draft.geometry.boundingSphere!.radius=4.1
   draft.userData.noShade=true
   g.add(fan.mesh(meadowMaterial(u),'Sail leaves'),face.mesh(celPaint(u,'add=base*.273;'),'Flower heart'),
     petals.mesh(meadowMaterial(u,true),'Poppy petals'),draft)
   return g
}
