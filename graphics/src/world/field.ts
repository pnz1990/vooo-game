import * as T from 'three'
import {Draft} from '../art/mesh'
import {meadowMaterial,plantColour,plantOrigin,starflower,tuft} from '../art/meadow'
import {V,clamp,noise,rng,smooth,TAU} from '../math'
import type {Fields} from '../render/field'
import {home,pipPerch,stage} from './layout'
import {ground,pathAt} from './land'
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
   [1474,887,3.23,6,.035],[971,755,3.97,3,.036],[1176,912,3.19,6,.032]]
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
 const grass=mass.mesh(m,'Bent fescue')
 const stalks=stems.mesh(m,'Daisy stems')
 const stars=heads.mesh(petals,'Field stars')
 // Individual blades are thinner than a shadow texel. Their occlusion
 // comes from the height field in the material at the root.
 for(const o of [grass,stalks,stars])o.userData.noShade=true
 group.add(grass,stalks,stars)
 return group
}
