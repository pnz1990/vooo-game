import * as T from 'three'
import {V,up} from '../../src/math'
import {Carpenter,joinery} from '../../src/art/joinery'
import {Draft} from '../../src/art/mesh'
import {crest,pennant} from '../../src/world/trail'
import type {Hung} from '../../src/gameplay/boughs'
import type {Fields} from '../../src/render/field'

// The copper bindings, swallowtail and leaf motif match Bramble's bluff.
// Blue marks a crossing, saffron points towards a change in height.
export class Flags{
   timber:Carpenter
   private cloth=new Draft()
   // For the lens alone: it goes round the cloth. He walks through under it.
   private hung:Hung[]=[]
   constructor(seed:number){this.timber=new Carpenter(seed)}
   put(at:V,bearing:number,height=2.486,colour=0x27709a){
      const beam=new V(Math.cos(bearing),0,Math.sin(bearing))
      const along=new V(beam.z,0,-beam.x)
      const scale=height/2.486
      const top=at.clone().addScaledVector(up,height).addScaledVector(beam,.043)
      const yard=top.clone().addScaledVector(up,-.091)
      const post=this.timber,b=this.cloth
      post.beam(at.clone().addScaledVector(up,-.267),top,.066*scale,.062*scale,0x78422d,.012,.692)
      post.beam(yard.clone().addScaledVector(beam,-.133*scale),yard.clone().addScaledVector(beam,.774*scale),.042,.036,0x76432c)
      post.lash(yard,.066*scale,.013,4)
      post.lash(at.clone().addScaledVector(up,.763*scale),.068*scale,.012,3)
      // It hangs down slantwise: first away from the pole, and back under it.
      for(const [f,from,to] of [[.2,-.8,.3],[.5,-.8,.3],[-.12,-1.62,-.7],[.18,-1.62,-.7]])this.hung.push({x:yard.x+beam.x*f*scale,z:yard.z+beam.z*f*scale,radius:.19*scale,bottom:yard.y+from*scale,top:yard.y+to*scale,air:true})
      const begin=b.count
      pennant(b,yard,1,1.665*scale,colour)
      for(let i=begin;i<b.count;i++){
         const j=i*3,dx=b.p[j]-yard.x,dz=b.p[j+2]-yard.z-.271*dx
         b.p[j]=yard.x+beam.x*dx+along.x*dz
         b.p[j+2]=yard.z+beam.z*dx+along.z*dz
      }
   }
   group(u:Fields){
      const group=new T.Group(),cloth=this.cloth.mesh(crest(u),'Swallowtails')
      cloth.userData.noClip=true;group.userData.hung=this.hung
      group.add(this.timber.mesh(joinery(u),'Cedar spars'),cloth)
      return group
   }
}
