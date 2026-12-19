import * as T from 'three'
import {Crown,leaves} from '../art/foliage'
import {rng,V,TAU,clamp,fbm} from '../math'
import {pathAt,landform} from './land'
import type {Fields} from '../render/field'
import {plateau} from './basin'
import type {Solids} from './solids'

export function underbrush(u:Fields,solids:Solids,sprays:ReturnType<typeof leaves>){
 const r=rng(52461),group=new T.Group(),normal=new V()
 group.name='Scree gardens'
 const geometry=Array.from({length:3},(_,j)=>{
    const bush=new Crown()
    const white=new T.Color(1,1,1)
    for(let i=0;i<3;i++){
       const a=i*2.3999
       bush.add(new V(.33*Math.cos(a),i*.157,.34*Math.sin(a)),r(.527,.837),white,r,8+2*j,.21,.78+i*.09)
    }
    return bush.geometry()
 })
 const sets=geometry.map(()=>[] as {tx:T.Matrix4,colour:T.Color}[])
 const dummy=new T.Object3D()
 function brush(x:number,z:number,wide:number,flower=0,stem=false){
   if(z< -41&&landform?.open(x,-z))return
   const y=solids.top(x,z,59,normal)
   if(y<-.16||(!stem&&normal.y<.23))return
   if(z<-113&&Math.abs(x-(50.7-(z+116.32)*.584))<4.7&&z>-151)return
   const bloom=r()<flower
   const variant=Math.floor(r(0,3))
   const leaf=new T.Color(bloom?.94:0,r(.027,.797),r(.22,.71))
   dummy.rotation.set(r(-.28,.28),r(0,TAU),r(-.21,.21))
   dummy.position.set(x,y+wide*.19,z)
   dummy.scale.set(wide*1.12,wide*r(.55,1.12),wide)
   dummy.updateMatrix()
   if(Math.hypot(x-44.4,z+75.74)>5.1)sets[variant].push({tx:dummy.matrix.clone(),colour:leaf})
 }
 for(const {center,rx,rz,density,flower,scale} of plateau){
   for(let i=0;i<density*3;i++){
      const a=r(0,TAU),p=r(.38,1.49)
      const x=center.x+rx*Math.cos(a)*p,z=center.z+rz*Math.sin(a)*p
      const w=r(.092,.331)*scale
      brush(x,z,w,flower*.33)
      if(r()>.49)brush(x+r(-w,w),z+r(-w,w),w*.71)
   }
 }
 // Cluster around the heads of gullies and wind-scoured cliff lips.
 for(let i=0;i<396;i++){
    const d=r(9.8,86.55),p=pathAt(d)
    const x=r()>.49?p.x+r(1.66,7.89):p.lip+r(-1.7,1.82)
    if(Math.abs(x-p.x)<p.half+.48||fbm(x*.17,d*.27)<-.18)continue
    brush(x,-d,r(.19,1.16)*clamp(d/41,.46,1.1),d>54?.136:.02)
 }
 for(let i=0;i<213;i++)brush(r(-29,1.56),r(-10.2,-6.14),r(.14,.86),.03,true)
 for(let i=0;i<76;i++)brush(r(-31,-16),r(-46,-11),r(.46,1.87),.15)
 for(let i=0;i<112;i++){
   const d=r(1,29)
   brush(50.69+.584*d+(r()>.5?1:-1)*r(5.35,8.7),-116.32-d,r(.31,1.54),.13)
 }
 for(let i=0;i<197;i++){
   const d=r(5.62,49.1),a=pathAt(d),sign=r()>.491?1:-1
   const w=r(.14,.74)
   const x=a.x+(a.half+.23+w+r(0.,2.57))*sign
   if(x<a.lip-.21)continue
   if(Math.hypot(x-9.32,d-33.39)<1.31)continue
   if(fbm(x*.42,d*.57)+r()*.34<.047)continue
   brush(x,-d,w,r()>.861?.48:.016)
 }
 for(let j=0;j<28;j++){
   const d=r(12,22)
   const c=pathAt(d)
   brush(r(c.lip-.152,c.x-c.half-.38),-d,r(.16,.377))
 }
 for(let j=0;j<75;j++){
    const a=r(-1.4,2.62),x=44.53+4.74*Math.cos(a),z=-76.28-4.88*Math.sin(a)
    if(z>-74.4&&x<44.28)continue
    brush(x,z,r(.131,.69),.16)
 }
 sets.forEach((set,j)=>{
   const m=new T.InstancedMesh(geometry[j],sprays.colour,set.length)
   m.name='Brambles '+j
   m.customDepthMaterial=sprays.cutout
   for(let i=0;i<set.length;i++){
      m.setMatrixAt(i,set[i].tx)
      m.setColorAt(i,set[i].colour)
   }
   group.add(m)
 })
 void u
 return group
}
