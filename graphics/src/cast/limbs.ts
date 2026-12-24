import * as T from 'three'
import {V,TAU,mix,up} from '../math'
import {Draft} from '../art/mesh'

// Limbs, stems and hoses bend all the time, so they are drawn anew for every
// picture. That also gives them a real shadow. Each of them follows a curve
// with four handles, and may be thicker at one end than at the other.
export class Tubes{
   readonly mesh:T.Mesh
   private pos:T.BufferAttribute
   private nor:T.BufferAttribute
   private a0=new V();private a1=new V();private a2=new V();private t0=new V();private n0=new V();private b0=new V()
   private along:number;private round:number
   constructor(paint:T.Material,tints:readonly (readonly [number,number])[],{along=9,round=7,name='Limbs and stems'}:{along?:number;round?:number;name?:string}={}){
      const b=new Draft(),c=new T.Color()
      this.along=along;this.round=round
      for(const [i,[x,y]] of tints.entries()){
         const k=b.count
         for(let j=0;j<=along;j++)for(let q=0;q<=round;q++)b.point(new V(),c.setHex(x).lerp(new T.Color(y),j/along),q/round,j/along,1,i,0,up)
         b.join(k,round,along,true)
      }
      this.mesh=b.mesh(paint,name);this.mesh.frustumCulled=false
      this.pos=this.mesh.geometry.getAttribute('position') as T.BufferAttribute;this.nor=this.mesh.geometry.getAttribute('normal') as T.BufferAttribute
      this.pos.setUsage(T.DynamicDrawUsage);this.nor.setUsage(T.DynamicDrawUsage)
   }
   set(i:number,p0:V,p1:V,p2:V,p3:V,r0:number,r1:number){
      const {along,round,a0,a1,a2,t0,n0,b0}=this
      let k=i*(along+1)*(round+1)
      n0.set(.31,.2,.93)
      for(let j=0;j<=along;j++){
         const f=j/along,g=1-f
         a0.set(0,0,0).addScaledVector(p0,g*g*g).addScaledVector(p1,3*g*g*f).addScaledVector(p2,3*g*f*f).addScaledVector(p3,f*f*f)
         t0.set(0,0,0).addScaledVector(a1.subVectors(p1,p0),g*g).addScaledVector(a1.subVectors(p2,p1),2*g*f).addScaledVector(a1.subVectors(p3,p2),f*f)
         if(t0.lengthSq()<1e-9)t0.copy(up)
         t0.normalize()
         n0.addScaledVector(t0,-n0.dot(t0));if(n0.lengthSq()<1e-6)n0.crossVectors(t0,up);n0.normalize()
         b0.crossVectors(t0,n0)
         const r=mix(r0,r1,f)
         for(let q=0;q<=round;q++){
            const a=q/round*TAU
            a2.copy(n0).multiplyScalar(Math.cos(a)).addScaledVector(b0,Math.sin(a))
            this.nor.setXYZ(k,a2.x,a2.y,a2.z);this.pos.setXYZ(k++,a0.x+a2.x*r,a0.y+a2.y*r,a0.z+a2.z*r)
         }
      }
   }
   done(){this.pos.needsUpdate=this.nor.needsUpdate=true}
}
