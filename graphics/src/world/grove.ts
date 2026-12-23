import * as T from 'three'
import {underbrush} from './scrub'
import {V,rng,TAU} from '../math'
import {Grove} from '../environment/trees'
import type {Fields} from '../render/field'
import {plateau,obstructions} from './basin'
import type {Solids} from './solids'
import {landform,pathAt} from './land'

export function grove(u:Fields,terrain:Solids){
 const r=rng(9736),trees=new Grove(u)
 const group=new T.Group()
 group.name='Berry grove'
 const note=(x:number,z:number,tall:number,flower=0,minimum=.35,placed=false,northLean=0)=>{
    if(!placed&&landform?.open(x,-z))return
    const n=new V()
    const base=terrain.top(x,z,56,n)
    if(base<minimum||n.y<.55)return
    const trunk=trees.plant(r,x,base,z,tall,flower,northLean)
    if(z>(landform?-143:-86))obstructions.push(trunk)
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
 trees.draw(group)
 group.add(underbrush(u,terrain,trees.leaves))
 return group
}
