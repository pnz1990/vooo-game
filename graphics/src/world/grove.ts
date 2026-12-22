import * as T from 'three'
import {underbrush} from './scrub'
import {V,rng,clamp,TAU} from '../math'
import {Draft} from '../art/mesh'
import {ring,sweep,timber} from '../art/sweep'
import {Crown,leaves} from '../art/foliage'
import {material} from '../render/surface'
import type {Fields} from '../render/field'
import {plateau,obstructions} from './basin'
import type {Solids} from './solids'
import {landform,pathAt} from './land'

export function specimen(seed:number,spreading:number){
 const r=rng(seed),wood=new Draft(),tips=new Crown()
 const bark=new T.Color(0x634139)
 const white=new T.Color(1,1,1)
 const p0=new V(0,-.092,0)
 const p1=new V(r(-.043,.043),.163,r(-.056,.056))
 const p2=new V(p1.x+r(-.062,.062),.36,p1.z+r(-.067,.067))
 const p3=new V(p2.x+r(-.085,.085),.528,p2.z+r(-.084,.084))
 const top=new V(p3.x+r(-.057,.057),.809,p3.z+r(-.076,.076))
 const reach=.336*spreading
 const diameter=r(.026,.041)
 sweep(wood,[ring(p0,diameter*2.06),ring(p1,diameter),ring(p2,diameter*.784),ring(p3,diameter*.54),ring(top,.007)],
  bark,{sides:7,divisions:7,ribs:(a,v)=>1+.119*Math.cos(5*a+v),length:4})
 const forks=5
 for(let i=0;i<forks;i++){
   const angle=TAU*(i*.3819+r(-.05,.049))
   const shoot=new V(Math.cos(angle),0,Math.sin(angle))
   const fork=p2.clone().lerp(p3,i/forks)
   const span=reach*r(.83,1.19)
   const split=fork.clone().addScaledVector(shoot,span*.571)
   split.y+=r(.126,.22)
   const elbow=fork.clone().lerp(split,.48)
   elbow.y+=r(.016,.045)
   sweep(wood,[ring(fork,diameter*.619),ring(elbow,diameter*.381),ring(split,.01)],bark,{sides:5,divisions:3})
   for(const sign of [-1,1]){
     const a=angle+r(.33,1.26)*sign
     const twig=split.clone().add(new V(Math.cos(a)*span*.52,r(.069,.211),Math.sin(a)*span*.52))
     const crook=split.clone().lerp(twig,.57)
     crook.y-=.017
     const extremity=twig.clone()
     extremity.y+=.058
     sweep(wood,[ring(split,.011),ring(crook,.0076),ring(twig,.0042),ring(extremity,.0016)],bark,{sides:4})
     tips.add(extremity,r(.153,.249)*Math.sqrt(spreading),white,r,17,r(.11,.483),clamp(.41+twig.y*.65,.62,1))
   }
 }
 tips.add(top,.205,white,r,27,.383,1)
 for(let i=0;i<3;i++)tips.add(top.clone().add(new V(r(-.176,.17),r(-.15,.054),r(-.14,.16))),r(.124,.224),white,r,21,.12,1)
 return {wood:wood.geometry(),canopy:tips.geometry()}
}

interface Tree { matrix:T.Matrix4; shade:T.Color }
export function grove(u:Fields,terrain:Solids){
 const r=rng(9736),treeMat=material(u,timber),sprays=leaves(u)
 const group=new T.Group()
 group.name='Berry grove'
 const species=Array.from({length:5},(_,i)=>specimen(3621+i*301,.76+i*.119))
 const batches:Tree[][]=species.map(()=>[])
 const transform=new T.Object3D()
 const note=(x:number,z:number,tall:number,flower=0,minimum=.35,placed=false,northLean=0)=>{
    if(!placed&&landform?.open(x,-z))return
    const n=new V()
    const base=terrain.top(x,z,56,n)
    if(base<minimum||n.y<.55)return
    const rose=r()<(flower>.9?1:flower*.54)?1:0
    const h=tall*r(.78,1.17),spread=h*r(.79,1.23)*(rose?1.127:1)
    transform.position.set(x,base-.009,z)
    transform.scale.set(spread,h,spread)
    transform.rotation.set(r(-.078,.078),r(0,TAU),r(-.095,.095),'YXZ')
    transform.updateMatrix()
    // Bend the trunk and the crown together about the root. Preserve
    // every spray and the north silhouette when looking from the lake.
    if(northLean){
       const e=transform.matrix.elements
       for(let j=0;j<12;j+=4)e[j+2]=e[j+2]*.78-e[j+1]*northLean
    }
    batches[Math.floor(r()*batches.length)].push({
      matrix:transform.matrix.clone(),shade:new T.Color(rose,r(.052,.887),r(.2,.85))
    })
    if(z>(landform?-143:-86))obstructions.push({x,z,radius:h*.046,bottom:base,top:base+h*.469})
 }
 for(const shelf of plateau){
   const {center,rx,rz,density,scale,flower}=shelf
   const count=Math.ceil(density*.81)
   const start=r(0,TAU)
   for(let j=0;j<count;j++){
     const angle=j*2.39996323+start
     const reach=Math.sqrt((j+.46)/count)*r(.80,1.08)
     const x=center.x+Math.cos(angle)*reach*rx,z=center.z+Math.sin(angle)*reach*rz
     if(z<-114&&z>-151&&Math.abs(x-(50.7-(z+116.32)*.584))<5.1)continue
     if(z<-143&&x>-18&&x<-7&&z>-218&&center.y<9)continue
     const h=scale*r(.93,2.07)
     note(x,z,h,flower)
   }
 }
 // Hand-placed rhythms punctuate the breaks in the skyline.
 for(const [x,z,h,bloom] of [
    [65,-125,10.1,0],[63.5,-120,5.7,1],[44.8,-122,5.8,0],[57.3,-120,6.05,0],
    [35.1,-120,6.12,0],[67,-117,5.1,1],[61.1,-109,5.18,0],[28.1,-128,4.7,1],
    [20.6,-124.1,5.14,0],[22.19,-122,4.19,0],[-2.72,-88.8,4.4,0],
    [-5.47,-88.6,2.56,0],[1.5,-83.57,3.04,0],[-1.15,-85.15,2.16,0],
    [1.52,-46.8,.96,0],[.18,-46.73,1.21,0],[7.96,-82.3,1.45,0],
    [-63.05,-159,4.9,0],[10.51,-166,4.86,0],[9.6,-141.7,4.4,1],
    [-23.2,-34,4.7,0],[-27.34,-41,6.8,0],
    [6.277,-28.42,1.74,0],[6.93,-28.74,1.41,0],[11.49,-31.54,2.472,0],[12.91,-33.16,2.26,0],
    [28.12,-65.6,2.98,0],[31.32,-66.4,2.7,0],[31.35,-68.4,3.72,0]
 ])note(x,z,h,bloom)
 for(let j=0;j<126;j++){
    const d=r(11.,93.),a=pathAt(d)
    const x=a.x+(d<34?r(5.14,18.61):r(4.9,25.02))
    if(d>64&&Math.abs(x-44)<9.1)continue
    const opening=d>15&&d<66?Math.max(0,d*.759+.99*Math.sin(d*4.1)+.79-x):0
    note(x+opening,-d,r(1.67,4.96),d>49?.21:.024)
 }
 for(let j=0;j<45;j++){
    const x=r(-41.,34.),z=r(2.92,14.8)
    note(x,z,r(2.,6.31),.14)
 }
 note(8.765,-13.147,2.53)
 note(8.594,-13.6,2.11)
 note(9.076,-14.37,2.26)
 note(10.873,-30.46,2.811)
 note(48.36,-82.71,7.71)
 note(48.45,-78.33,3.51,1)
 note(49.64,-77.38,2.79,1)
 note(49.66,-78.98,3.47,1)
 note(50.06,-78.15,5.97,1)
 note(50.24,-79.16,6.57,1)
 if(landform?.woodland)for(const [x,n,h,flower,lean] of landform.woodland)note(x,-n,h,flower,.29,true,lean)
 for(let j=0;j<species.length;j++){
   const batch=batches[j]
   const branch=new T.InstancedMesh(species[j].wood,treeMat,batch.length)
   const crown=new T.InstancedMesh(species[j].canopy,sprays.colour,batch.length)
   crown.customDepthMaterial=sprays.cutout
   for(let i=0;i<batch.length;i++){
     branch.setMatrixAt(i,batch[i].matrix)
     crown.setMatrixAt(i,batch[i].matrix)
     crown.setColorAt(i,batch[i].shade)
   }
   branch.name='Tapered limbs '+j
   crown.name='Sprays '+j
   group.add(branch,crown)
 }
 group.add(underbrush(u,terrain,sprays))
 return group
}
