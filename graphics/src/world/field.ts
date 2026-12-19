import * as T from 'three'
import {Draft} from '../art/mesh'
import {meadowMaterial,plantColour,plantOrigin,starflower,tuft} from '../art/meadow'
import {V,clamp,noise,rng,smooth,TAU,up} from '../math'
import type {Fields} from '../render/field'
import {home,pipPerch,stage} from './layout'
import {ground,pathAt,landform} from './land'
import type {Solids} from './solids'

export function pasture(u:Fields,solids:Solids){
 const group=new T.Group()
 group.name='Sunlit meadow'
 const m=meadowMaterial(u),petals=meadowMaterial(u,true)
 const r=rng(581315),n=new V()
 const mass=new Draft(),stems=new Draft(),heads=new Draft()
 for(let j=0;j<1937;j++){
    const x=r(-3.17,2.71),z=r(-5.34,-2.181)
    const y=ground(x,z)
    const at=solids.top(x,z,14,n)
    if(at>y+.054||at<9.49||n.y<.56)continue
    const clearing=smooth(.182,.58,Math.hypot(x-home.x,(z-home.z)*1.2))
    const zone=smooth(.23,.536,Math.hypot(x-pipPerch.x,z-pipPerch.z))
    const path=pathAt(-z)
    const road=smooth(-.06,.31,Math.abs(x-path.x)-path.half)
    const shade=noise(x*2.83,z*2.67)
    const bank=smooth(4.16,4.811,-z)
    const base=plantOrigin(x,z,y,.032)
    const growth=(.089+.164*shade+.105*bank)*r(.39,1.28)
    const h=growth*(.43+.57*clearing)*road*zone
    if(h<.047)continue
    const yellow=clamp(.039+.876*plantColour(x,z)+.38*bank+r(-.12,.16))
    tuft(mass,base,r,h,Math.ceil(r(7.,13.6)),yellow,true)
 }
 // The large clumps sit behind the toes and leave an opening for the companion.
 for(const [px,py,d,h] of [[166,568,4.91,.29],[330,634,4.67,.351],[833,713,4.59,.399],
   [389,814,3.65,.263],[513,853,3.25,.247],[611,855,3.16,.213],[812,843,3.45,.204],
   [1105,821,3.49,.218],[986,913,3.28,.268]]){
    const p=stage(px,py,d)
    p.y=solids.top(p.x,p.z)-.051
    tuft(mass,p,r,h,14,r(.37,.96),true)
 }
 // Flower heads, measured from the designated view. Each clump has its
 // own neighbour density and size falloff, with open spaces between groups.
 const markers=[[81,568,5.2,5,.037],[119,676,4.24,7,.037],
   [238,804,3.3,5,.051],[304,830,3.16,6,.048],[358,855,3.29,6,.054],
   [397,711,4.26,5,.033],[603,858,3.259,4,.043],[717,886,3.067,6,.056],
   [768,856,3.24,5,.049],[842,848,3.39,3,.04],[892,826,3.62,6,.043],
   [1109,892,3.06,4,.041],[1174,883,3.19,5,.055],[1229,835,3.44,5,.039],
   [1114,839,3.72,4,.036],[971,755,3.97,3,.036],[1176,912,3.19,6,.032]]
 for(const [px,py,d,num,size] of markers){
    const p=stage(px,py,d),pink=px>=228&&px<344
    for(let j=0;j<num;j++){
       const angle=r(0,TAU),radius=j===0?0:r(.05,.166)
       const x=p.x+radius*Math.cos(angle),z=p.z+radius*Math.sin(angle)
       const y=solids.top(x,z)
       if(y>ground(x,z)+.044)continue
       const h=clamp(p.y-y+r(-.043,.08),.114,.31)
       const root=plantOrigin(x,z,y,.028)
       starflower(heads,stems,root,r,h+.044,r(.652,1.11)*size,pink)
    }
 }
 // Fresh blades from last season's flattened spot around the boots.
 const seed=rng(46993)
 for(let i=0;i<67;i++){
    const x=home.x+seed(-.42,.268),z=home.z+seed(.072,.526)
    const y=ground(x,z)
    const base=plantOrigin(x,z,y,.035)
    const colour=seed(.18,.692)
    const height=seed(.095,.207)+.065*smooth(.186,.415,Math.abs(x-home.x))
    tuft(mass,base,seed,height,Math.ceil(seed(6,11)),colour,true)
 }
 const grass=mass.mesh(m,'Bent fescue')
 const stalks=stems.mesh(m,'Daisy stems')
 const stars=heads.mesh(petals,'Field stars')
 // Individual blades are thinner than a shadow texel. Their occlusion
 // comes from the height field in the material at the root.
 for(const o of [grass,stalks,stars])o.userData.noShade=true
 group.add(grass,stalks,stars)
 roadMargin(group,u,solids)
 return group
}

// Use clumps as the unit of variation, visibility and wind, with a separate
// field for islands of wildflowers. Avoid uniform dotted lawns.
function roadMargin(group:T.Group,u:Fields,terrain:Solids){
 const r=rng(43488),axis=new V(),Z=new V(0,0,1)
 const mat=meadowMaterial(u),bloom=meadowMaterial(u,true)
 const flowers=new Draft(),white=new T.Color(0xfff5d1),green=new T.Color(0x728228),orange=new T.Color(0xffb725)
 for(let j=0;j<8;j++){
    const x=r(-.231,.231),z=r(-.283,.283),h=r(.152,.271)
    const n=new V(r(-.49,.37),1,r(-.43,.43)).normalize()
    const o=new V(x+h*r(-.252,.31),h,z),root=new V(x,-.04,z)
    const side=new V().crossVectors(n,Z).normalize()
    const along=new V().crossVectors(side,n)
    const span=r(.026,.062)
    const start=flowers.count
    for(const dir of [-1,1]){
       flowers.point(root.clone().addScaledVector(side,.006*dir),green,.5,0,.56,0)
       flowers.point(o.clone().addScaledVector(side,.004*dir),green,.5,1,.85,h)
    }
    flowers.quad(start,start+1,start+3,start+2)
    const c=flowers.point(o,orange,.5,.9,1,h)
    for(let i=0;i<12;i++){
       const a=i*TAU/12,radius=i%2?.69:1
       const tip=o.clone().addScaledVector(side,span*radius*Math.cos(a)).addScaledVector(along,span*radius*Math.sin(a))
       tip.y+=span*.237
       flowers.point(tip,white,.5,.76,1,h)
       flowers.triangle(c,c+1+i,c+1+(i+1)%12)
    }
 }
 const fan=Array.from({length:4},(_,i)=>{
    const b=new Draft(),plant=new V()
    for(let k=0;k<3;k++){
       plant.set(r(-.17,.182),-.05,r(-.161,.208))
       tuft(b,plant,r,r(.119,.301),Math.floor(r(5,9)),r(i*.16,.576+i*.113),false)
    }
    return b
 })
 const batches=[...fan,flowers].map(()=>[] as T.Matrix4[])
 const transform=new T.Object3D()
 const canPlant=(x:number,d:number,size:number,flower=false)=>{
    if(d>41&&landform?.open(x,d))return
    const y=terrain.top(x,-d,52,axis)
    if(axis.y<.43||y<.4||y-ground(x,-d)>.24||Math.hypot(x-44.4,d-75.74)<5.1)return
    transform.position.set(x,y-.027*size,-d)
    transform.quaternion.setFromUnitVectors(up,axis)
    transform.rotateY(r(0,TAU))
    transform.scale.set(size,size*r(.76,1.314),size)
    transform.updateMatrix()
    const choice=Math.floor(clamp(plantColour(x,-d)*.91+r(-.16,.174),0,.999)*fan.length)
    batches[flower?fan.length:choice].push(transform.matrix.clone())
 }
 for(let j=0;j<3042;j++){
   const d=3.68+(r()**1.65)*75,side=r()>.51?1:-1
   const a=pathAt(d)
   const distance=r()**2*4.7
   const off=a.half+distance+.04
   const x=a.x+off*side
   if(x<a.lip-.08||side<0&&d<5.24&&x<1.57)continue
   const area=noise(x*.77+41,d*.79)
   if(distance>1.41&&area<.36)continue
   const size=(.75+.5*smooth(6,32,d))*r(.51,1.41)*(.39+.83*area)
   canPlant(x,d,size)
 }
 for(let i=0;i<207;i++){
    const d=6.11+r()**1.18*49,side=r()>.5?1:-1
    const a=pathAt(d)
    const x=a.x+(a.half+r(.198,1.33))*side
    if(x<a.lip||noise(x*1.72,d*.63)<.4)continue
    const size=r(.63,1.23)
    canPlant(x,d,size,true)
    if(r()>.56)canPlant(x,d+.36,size*.95,true)
 }
 for(let j=0;j<178;j++){
    const d=r(13.,24.3),a=pathAt(d),x=r(a.lip,a.x-a.half-.3)
    canPlant(x,d,r(1.14,1.96))
 }
 for(let j=0;j<fan.length+1;j++){
   const tx=batches[j],isFlowers=j===fan.length
   const m=new T.InstancedMesh((isFlowers?flowers:fan[j]).geometry(),isFlowers?bloom:mat,tx.length)
   m.name=isFlowers?'Roadside buttercups':'Roadside grass '+j
   m.userData.noShade=true
   for(let i=0;i<tx.length;i++)m.setMatrixAt(i,tx[i])
   group.add(m)
 }
}
