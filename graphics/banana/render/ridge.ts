import type {Box3} from 'three'
import type {V} from '../../src/math'

// The house is a hundred metres long and has a roof like a tent. Whoever stands
// on one side of it cannot see what is on the other, and nothing has to be drawn
// that nobody sees. Three walls on the plan stand for it: one under each of the
// eaves and one under the ridge.
interface Plane{z:number;high:(x:number)=>number}
const ends=[1,111] as const
// Where the glass wings are one may look out on the other side below the ridge.
const ridge=(x:number)=>x>87&&x<105?54.4:56.1
const planes:readonly Plane[]=[{z:-32,high:()=>45.6},{z:0,high:ridge},{z:32,high:()=>45.6}]
// Whether the line from the eye to that point goes into this wall.
function stopped(eye:V,p:Plane,x:number,y:number,z:number){
   const a=eye.z-p.z,b=z-p.z
   if(a*b>=0)return false
   const f=a/(a-b),cx=eye.x+(x-eye.x)*f
   return cx>ends[0]&&cx<ends[1]&&eye.y+(y-eye.y)*f<p.high(cx)
}
// A box is behind the house if all its corners are behind the same wall: the
// shadow of a wall has no dents. The two ends of the glass wings are tried as
// well, because there the ridge has a notch.
export function behindHouse(eye:V,b:Box3,pad=.6){
   const x0=b.min.x-pad,x1=b.max.x+pad,y1=b.max.y+pad,z0=b.min.z-pad,z1=b.max.z+pad
   for(const p of planes){
      if((eye.z-p.z)*(z0-p.z)>=0||(eye.z-p.z)*(z1-p.z)>=0)continue
      if(!stopped(eye,p,x0,y1,z0)||!stopped(eye,p,x1,y1,z0)||!stopped(eye,p,x0,y1,z1)||!stopped(eye,p,x1,y1,z1))continue
      if(p.z)return true
      // Under the ridge: does any part of it show through the notch?
      const low=(z:number)=>{const f=(eye.z-p.z)/(eye.z-z);return eye.y+(y1-eye.y)*f<54.4},cross=(x:number,z:number)=>eye.x+(x-eye.x)*((eye.z-p.z)/(eye.z-z)),l=[cross(x0,z0),cross(x1,z0),cross(x0,z1),cross(x1,z1)]
      if(Math.max(...l)<87||Math.min(...l)>105||low(z0)&&low(z1))return true
   }
   return false
}
