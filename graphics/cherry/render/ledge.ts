import type {Box3} from 'three'
import {V,TAU} from '../../src/math'
import {cap,onCap,type Isle} from '../stage/isles'

// The ground of an isle is a lid on the world below. This is the largest
// ellipse of its own shape that lies wholly inside the turf, half a metre in
// from the brink and no higher than its lowest dent: whatever line of sight
// goes through that has gone through the ground.
export class Ledge{
   readonly y:number
   private readonly share:number
   private readonly c:number
   private readonly q:number
   constructor(readonly s:Isle){
      const at:[number,number]=[0,0]
      this.c=Math.cos(s.turn);this.q=Math.sin(s.turn)
      let k=Infinity,y=Infinity
      for(let i=0;i<240;i++){onCap(s,i*TAU/240,1,at);k=Math.min(k,Math.sqrt(this.out(at[0]-s.x,at[1]-s.n)))}
      this.share=(k-.5/Math.min(s.w,s.d))**2
      for(let i=0;i<48;i++)for(let j=0;j<=12;j++){onCap(s,i*TAU/48,j/12,at);y=Math.min(y,cap(s,at[0],at[1],.001+(1-j/12)*4))}
      this.y=Math.min(y,s.y)-.05
   }
   private out(x:number,n:number){const {s,c,q}=this;return((x*c+n*q)/s.w)**2+((n*c-x*q)/s.d)**2}
   // Close enough, and high enough above it, to be worth asking.
   under(eye:V){return eye.y>this.y+.6&&Math.hypot(eye.x-this.s.x,eye.z+this.s.n)<this.s.w+this.s.d+8}
   // Nobody sees the rock below their own feet, unless they stand far enough
   // out to look across a bay of the brink. This far in nobody can.
   beneath(eye:V){return eye.y>this.y+.6&&this.out(eye.x-this.s.x,-eye.z-this.s.n)<this.share*.7}
   // Both are convex, so all of the box is behind the lid once its corners are.
   hides(eye:V,b:Box3){
      const {s,y}=this
      if(b.max.y>y-.2)return false
      for(let i=0;i<8;i++){
         const f=(eye.y-y)/(eye.y-(i&4?b.min.y:b.max.y)),x=eye.x+((i&1?b.max.x:b.min.x)-eye.x)*f,z=eye.z+((i&2?b.max.z:b.min.z)-eye.z)*f
         if(this.out(x-s.x,-z-s.n)>this.share)return false
      }
      return true
   }
}
