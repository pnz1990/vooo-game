import type {Frustum} from 'three'

// Is it in the picture? Asked some ten thousand times for every pass, so the
// six planes and everything they are held against are plain numbers in a row.
// Whatever was out of sight last time is held against the same plane first.
// Most of it still is, and one plane is enough to say so.
export class Sight{
   private p=new Float64Array(24)
   look(frustum:Frustum,slack=0){
      const {p}=this
      frustum.planes.forEach(({normal:n,constant},i)=>{p[4*i]=n.x;p[4*i+1]=n.y;p[4*i+2]=n.z;p[4*i+3]=constant+slack})
      return this
   }
   // `boxes` holds the lowest corner and then the highest, six numbers each.
   box(boxes:Float64Array,i:number,hint:Uint8Array){
      const {p}=this,a=6*i,first=hint[i]
      for(let k=0,at=first;k<6;k++){
         const q=4*at,x=p[q],y=p[q+1],z=p[q+2]
         if(x*boxes[x>0?a+3:a]+y*boxes[y>0?a+4:a+1]+z*boxes[z>0?a+5:a+2]+p[q+3]<0){hint[i]=at;return false}
         at=k<first?k:k+1
      }
      return true
   }
   // `balls` holds the middle and the radius, four numbers each.
   ball(balls:Float64Array,i:number,hint:Uint8Array){
      const {p}=this,a=4*i,first=hint[i],x=balls[a],y=balls[a+1],z=balls[a+2],r=-balls[a+3]
      for(let k=0,at=first;k<6;k++){
         const q=4*at
         if(p[q]*x+p[q+1]*y+p[q+2]*z+p[q+3]<r){hint[i]=at;return false}
         at=k<first?k:k+1
      }
      return true
   }
}
