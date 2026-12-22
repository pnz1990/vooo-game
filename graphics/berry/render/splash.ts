import * as T from 'three'
import {V,TAU,clamp,rng,smooth} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {oval} from '../../src/art/loft'
import {celPaint} from '../../src/cast/paint'
import type {Fields} from '../../src/render/field'
import type {Spill} from '../game/run'

// A thin rising skirt, broken crests and ballistic spray. Geometry goes
// through the same depth and refraction passes as Vooo, so rocks and
// the waterline can cut through the crown.
export class Splash {
   readonly root=new T.Group()
   private crown:T.Mesh
   private rings:T.Mesh[]=[]
   private drops:T.InstancedMesh
   private pose=new T.Object3D()
   private grains:{delay:number;radius:number;x:number;z:number;speed:number;height:number}[]=[]
   constructor(u:Fields,[white,pale,deep,dew]=[0xf8fef9,0x9fe7ed,0x399eb0,0xdcffff]){
      const random=rng(21533),shell=new Draft(),foam=new T.Color(white)
      const edge=new T.Color(pale),lagoon=new T.Color(deep)
      const mat=celPaint(u,'rim=.053;wrap=.14;add=base*(.29+.32*day);diffuseOnly=.38;')
      this.root.visible=false
      this.root.name='Spray and breaking rings'
      const count=108
      for(let i=0;i<=count;i++){
         const a=TAU*i/count,s=Math.sin(a),c=Math.cos(a)
         const height=.147+.771*(.5+.5*Math.sin(11*a+1.632*Math.sin(4*a)))**4+.206*Math.cos(3*a+.61)**2
         const radius=.824+.139*Math.sin(a*7+.122)+height*.057
         for(const [x,y,col] of [[.269,-.062,lagoon],[.428,.069,edge],[.61,.32*height,lagoon],
             [.74,.83*height,edge],[radius,height,foam]] as const){
            shell.point(new V(s*x,y,c*x),col)
         }
         if(i)for(let k=0;k<4;k++){
            const j=(i-1)*5+k
            shell.quad(j,j+5,j+6,j+1)
         }
      }
      this.crown=shell.mesh(mat,'Curl of white water')
      this.root.add(this.crown)
      for(let j=0;j<3;j++){
         const ring=new Draft()
         for(let k=0;k<9;k++){
            const start=TAU*(k+random(.018,.136))/9,span=TAU*random(.424,.981)/9
            const colour=k%2?edge:foam
            for(let i=0;i<=12;i++){
               const f=i/12,a=start+span*f
               const wobble=.986+.074*Math.sin(8*a+j)+.032*Math.sin(17*a)
               for(const sign of [-1,1]){
                  const radius=wobble+sign*.036*Math.sin(f*Math.PI)
                  ring.point(new V(Math.sin(a)*radius,.041+.016*Math.sin(7*a),Math.cos(a)*radius),colour)
               }
               const n=ring.count
               if(i)ring.quad(n-4,n-3,n-1,n-2)
            }
         }
         const wake=ring.mesh(mat,'Broken capillary wave')
         this.root.add(wake)
         this.rings.push(wake)
      }
      const drop=new Draft()
      oval(drop,new V(),1,1,1,dew,{steps:3,segments:6})
      this.drops=new T.InstancedMesh(drop.geometry(),mat,108)
      this.drops.frustumCulled=false
      this.drops.name='Dew and spindrift'
      for(let i=0;i<this.drops.count;i++){
         const a=random(0,TAU)
         this.grains.push({delay:random(0,.132),radius:random(.011,.047),x:Math.cos(a),z:Math.sin(a),
            speed:random(.736,3.287),height:random(1.76,6.703)})
      }
      this.root.add(this.drops)
   }
   draw(spill?:Spill){
      this.root.visible=!!spill?.water
      if(!spill?.water)return
      const {age,speed,at}=spill
      this.root.position.copy(at)
      const lift=smooth(0,.139,age)*smooth(.492,.151,age)*(.653+.483*speed)
      this.crown.visible=lift>.014
      const w=.33+.893*smooth(0,.421,age)
      this.crown.scale.set(w,lift,w)
      for(let i=0;i<this.rings.length;i++){
         const ring=this.rings[i],f=(age-.112*i)/(.719-.069*i)
         ring.visible=f>=0&&f<1
         if(!ring.visible)continue
         const r=.23+(1.41+.194*speed)*f**.839
         ring.scale.set(r,1,r)
         ring.rotation.y=i*2.353
         ring.position.y=-.104*smooth(.655,1,f)
      }
      let n=0
      const b=this.pose
      for(const bead of this.grains){
         const t=age-bead.delay
         if(t<0)continue
         const vy=bead.height*(.773+.217*speed)
         const h=t*(vy-8.173*t)
         if(h<0)continue
         const d=.186+t*bead.speed
         b.position.set(d*bead.x,h+.028,d*bead.z)
         const stretch=clamp((vy-16.346*t)*.266,-1.52,1.52)
         b.rotation.set(stretch*bead.z,0,-stretch*bead.x)
         const r=bead.radius*smooth(.756,.563,age)
         b.scale.set(r,r*(1+.667*Math.abs(stretch)),r)
         b.updateMatrix()
         this.drops.setMatrixAt(n++,b.matrix)
      }
      this.drops.count=n
      this.drops.instanceMatrix.needsUpdate=true
   }
}
