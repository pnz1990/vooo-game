import * as T from 'three'
import {V,TAU,rng,up} from '../math'
import {Carpenter,joinery} from '../art/joinery'
import {ring,sweep} from '../art/sweep'
import {Draft} from '../art/mesh'
import {material} from '../render/surface'
import type {Fields} from '../render/field'
import type {Span} from './span'

export interface BridgeStyle{seed?:number;planks?:number;edge?:number;iron?:number;footing?:number}

// Timber trestles on the high road and a lighter suspension span across
// the western gorge. Plank corners follow the turn, so the inside boards
// never overlap and the outside ends never part company with the ropes.
export function trestles(u:Fields,spans:readonly Span[],style:BridgeStyle={}){
   const root=new T.Group(),r=rng(style.seed??7821)
   for(const {road,half,trestles} of spans){
      const b=new Carpenter(792),metal=new Draft(),seam=new Draft()
      const wood=new T.Color(style.planks??0xb57544),dark=new T.Color(style.edge??0x5c3930),iron=new T.Color(style.iron??0x433444)
      const beams=Math.ceil(road.length/2.45),boards=beams*6,L=road.length/beams,unit=L/6
      const posts:number[]=[]
      function pt(d:number,side:number,rise:number){
         const center=road.at(d),a=road.at(d-.38),b=road.at(d+.38)
         const dir=b.sub(a).setY(0).normalize()
         return center.add(new V(-dir.z*side,rise,dir.x*side))
      }
      const foot=(j:number,e:number)=>pt(j*L,e*half,-.36)
      for(let i=0;i<boards;i++){
         const y=r(-.019,.021),shift=r(-.06,.06),len=half+.23+r(-.054,.19)
         const top=wood.clone().multiplyScalar(r(.74,1.33))
         const index=b.count
         const bend=r(-.025,.025),roll=r(-.03,.03),off=r(-.01,.01)
         for(let j=0;j<=5;j++){
            const v=j/5*2-1,edge=j===0||j===5
            const tint=top.clone().multiplyScalar(edge?1.11:1)
            const high=y+bend*v*v+roll*v+off-(edge?.025:0)
            for(const [k,[d,h]] of [[.032,-.162],[.011,-.136],[.011,-.027],[.029,0],[unit-.032,0],[unit-.011,-.027],[unit-.011,-.147],[unit-.027,-.163],[.032,-.162]].entries()){
               const p=pt(i*unit+d+off*v,v*len+shift,high+h)
               b.point(p,k===3||k===4?tint:dark,k/8,j*.63,edge?.78:.995)
            }
         }
         b.join(index,8,5,true)
         for(let i=0;i<7;i++){
            b.triangle(index,index+i+1,index+i+2)
            b.triangle(index+45,index+47+i,index+46+i)
         }
         // A darker plank-peg with a warm edge on its upper face.
         for(const side of [-1,1]){
            const pos=pt((i+.5)*unit,(half-.16)*side,y+.023+roll*side+bend*.68)
            const k=metal.count
            for(let j=0;j<6;j++)metal.point(pos.clone().add(new V(.039*Math.sin(TAU*j/6),0,.039*Math.cos(TAU*j/6))),iron)
            for(let j=1;j<5;j++)metal.triangle(k,k+j,k+j+1)
         }
      }
      for(let j=0;j<=beams;j++)posts.push(j*L)
      for(const edge of [-1,1]){
         const rail=posts.map(d=>pt(d,half*edge,r(.914,1.061)))
         const stringer=[]
         for(let j=0;j<=beams;j++){
            const cap=rail[j],a=foot(j,edge)
            const wide=j&&j<beams?.082:.125
            b.beam(a,cap.clone().addScaledVector(up,.193),wide,wide*.93,0x794435,r(-.19,.19))
            b.lash(cap.clone().addScaledVector(up,-.091),wide,.02,3.17)
            b.lash(cap.clone().addScaledVector(up,-.708),wide,.017,2.3)
            if(j){
               b.cord(rail[j-1],cap,.046,0x66412d,.164)
               b.cord(rail[j-1].clone().addScaledVector(up,-.54),cap.clone().addScaledVector(up,-.54),.022,0x956039,.084)
            }
            stringer.push(ring(pt(j*L,edge*(half-.208),-.225),.148,.13))
            if(trestles&&j%3===2){
               const base=a.clone().setY(style.footing??.4)
               b.beam(base,cap.clone().setY(a.y),.228,.272,0x503440,r(-.21,.17))
               for(const s of [-1,1]){
                  const brace=pt(j*L+s*1.665,edge*(half-.191),-.286)
                  b.beam(a.clone().addScaledVector(up,-2.574),brace,.112,.107,0x754437)
               }
               for(const s of [-.21,-.76,-2.67])b.lash(a.clone().addScaledVector(up,s),.263,.033)
               if(edge>0){
                  const foot2=foot(j,-edge)
                  b.beam(a,foot2,.18,.18,0x543140)
                  b.beam(a.clone().addScaledVector(up,-3.3),foot2,.146,.14,0x784438)
                  b.beam(foot2.clone().addScaledVector(up,-3.3),a,.146,.14,0x784438)
               }
            }
         }
         sweep(seam,stringer,new T.Color(0x653d31),{sides:8,divisions:beams*4})
      }
      for(const m of [b.mesh(joinery(u),'Cedar and hemp'),metal.mesh(material(u,'rim=.21;'),'Bridge pegs'),seam.mesh(joinery(u),'Bend beams')]){
         m.userData.noClip=true
         root.add(m)
      }
   }
   return root
}
