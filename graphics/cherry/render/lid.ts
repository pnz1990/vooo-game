import * as T from 'three'
import {V,TAU,mix,smooth} from '../../src/math'
import {Carpenter,joinery} from '../../src/art/joinery'
import {Draft} from '../../src/art/mesh'
import {loft} from '../../src/art/loft'
import {petal,piping} from '../../src/cast/form'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import {crown} from '../stage/heartwood'
import {axisAt} from '../stage/bole'
import {gilt,rose,umber} from './props'
import {lit} from '../../src/render/glow'
import {sheer} from '../../src/render/shy'

// The Crown Door: a blossom of eight wooden petals that lies shut across
// the top of the shaft. Four of its petals wake with either bell.
export const leaves=8
export function crownDoor(u:Fields){
   const root=new T.Group(),heat=[{value:0},{value:0}],hinges:T.Group[]=[],r0=crown.r+.12,[ax,an]=axisAt(crown.y)
   root.name='Crown Door';root.position.set(ax,crown.y-.12,-an)
   for(let i=0;i<leaves;i++){
      const a=(i+.5)*TAU/leaves,hinge=new T.Group(),leaf=new T.Group(),wood=new Carpenter(300+i),metal=new Draft(),light=new Draft()
      hinge.rotation.y=a;leaf.position.z=r0
      // In the frame of a leaf z runs from its hinge to the middle.
      const half=(f:number)=>mix(1,.06,f**.82)*r0*Math.tan(Math.PI/leaves)*.985*(1+.12*Math.sin(f*Math.PI)),up=(f:number)=>.62*Math.sin(f*Math.PI*.5)**1.2,at=(x:number,f:number,o=0)=>new V(x*half(f),up(f)+o-.10*Math.abs(x)**2,-f*r0*.985)
      const rows=9,cols=6
      for(const face of [0,.12]){
         const k=wood.count
         for(let j=0;j<=rows;j++)for(let q=0;q<=cols;q++){
            const f=j/rows,x=q/cols*2-1,groove=1-.35*(q%2)
            wood.point(at(x,f,face),new T.Color([0x9a6b48,0x8a5d40][i%2]).multiplyScalar(groove*(.92+.2*f)),x*half(f),f*r0,mix(.7,1,f),.4,.2)
         }
         wood.join(k,cols,rows,!!face)
      }
      // A rim, a keel, and veins that hold the light.
      for(const s of [-1,1])piping(metal,Array.from({length:12},(_,j)=>at(s*.985,.02+.95*j/11,-.03)),.055,gilt,6,1)
      piping(wood,Array.from({length:9},(_,j)=>at(0,j/8*.96,-.05)),.075,umber,7,2)
      for(const s of [-1,1])for(const f of [.16,.34,.52])piping(light,[at(s*.06,f,-.07),at(s*.42,f+.09,-.06),at(s*.74,f+.12,-.045)],.026,0xffcf9a,5,3)
      petal(light,at(0,.1,-.09),at(0,.5,-.10),new V(.24,0,0),rose,new V(0,-.05,0))
      loft(metal,[[-.05,.10,.10],[0,.13,.13],[.05,.06,.06],[.07,0,0]].map(([y,w,d])=>[-y,w,d] as [number,number,number]),gilt,{segments:10,steps:2,origin:at(0,.06,-.06)})
      const own=heat[Number(i>=leaves/2)]
      leaf.add(wood.mesh(joinery(u,sheer),'Lid petal'),metal.mesh(celPaint(u,'rim=.2;'),'Lid rim'),light.mesh(lit(u,own,'base*=.40+.60*min(1.,heat);add=C*heat*vec3(1.15,.86,.70);rim=.16;'),'Lid light'))
      hinge.add(leaf);root.add(hinge);hinges.push(leaf)
   }
   return {root,heat,move(f:number){hinges.forEach((o,i)=>{o.rotation.x=1.92*smooth(.04*(i%4),.86+.04*(i%4),f)*(1+.03*Math.sin(f*9+i)*(1-f))})}}
}
