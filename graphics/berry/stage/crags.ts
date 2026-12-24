import {V,smooth} from '../../src/math'
import {ground,pathAt} from '../../src/world/land'
import type {Fields} from '../../src/render/field'
import {GardenRock} from '../../src/environment/rocks'

// Split caps on the edges of terraces. The very narrow band across the
// actual jump is kept flush so that the take-off remains easy to judge.
export function southernCrags(u:Fields){
 const shelf=new GardenRock(),{r,rock}=shelf
 const road=pathAt(24.79)
 for(let x=3.68;x<26;){
   const width=r(.414,1.19)
   const q=smooth(.68,2.58,Math.abs(x-road.x))
   const y=ground(x,-24.928)
   const rise=Math.max(1.14,y-ground(x,-24.51))
   const d=r(.132,.247)+q*r(.169,.341)
   const top=y-(1-q)*.071+q*r(-.08,.141)
   rock.add(x,top-.647*rise,-24.84,width,rise*.635,d,
     {yaw:r(-.093,.095),moss:r(.433,1),shape:.513,size:14,tilt:r(-.079,.092),color:0x938b83})
   if(q>.22){
      for(let i=0;i<3;i++){
         const a=x+width*r(-.44,.44)
         shelf.spill(new V(a,top-.106,-24.86+d*.811),0,1,r(.213,1.093))
      }
      const x1=x+r(-.29,.29),n=24.61-d
      rock.add(x1,ground(x1,-n),-n,width*.782,r(.174,.441),r(.227,.533),{color:0x928787,moss:.91})
   }
   x+=1.14*width
 }
 for(let i=0;i<180;i++){
   const x=r(4.68,19.51),n=r(24.92,25.52)
   if(Math.abs(x-road.x)<1.19)continue
   shelf.verge(new V(x,ground(x,-n)-.054,-n),r(.096,.332),i%3===1)
 }
 for(let i=0;i<65;i++){
   const n=r(15.4,40.6)
   const x=pathAt(n).x+r(7.28,12.8)
   if(Math.hypot(x-15.7,n-27.4)<3.6)continue
   const h=r(.782,3.31)
   rock.add(x,ground(x,-n)-h*.626,-n,r(.644,1.673),h,r(1.18,2.38),
     {moss:r(.613,1),size:11,tilt:r(-.126,.147),color:0x938c85})
 }
 for(let i=0;i<46;i++){
   const x=r(5.47,14.52),n=r(6.2,11.93)
   if(x<pathAt(n).x+2.13)continue
   const y=ground(x,-n)
   if(i%5===1)rock.add(x,y-.241,-n,r(.34,1.08),r(.32,1.42),r(.34,.847),{moss:.88})
   for(let j=0;j<5;j++){
      const a=x+r(-.611,.61),z=-n+r(-.41,.411)
      shelf.verge(new V(a,ground(a,z)-.043,z),r(.178,.391),true)
   }
 }
 return shelf.draw(u)
}
