import type {V} from '../math'

// Posts, rails and lamps never stop the lens on its way to Vooo, and they do
// not dissolve before it either. It goes round them: whoever knows where they
// stand calls this for each, and it moves the lens out sideways, no more than
// it has to, and all the more gently the further off it still is.
const berth=.36
export function skirt(p:V,forward:V,x:number,z:number,radius:number){
   const dx=p.x-x,dz=p.z-z,room=radius+berth,d=Math.hypot(dx,dz)
   if(d>=room)return false
   // To the side of the view, never along it, or the picture would lurch.
   const l=Math.hypot(forward.x,forward.z)||1,sx=-forward.z/l,sz=forward.x/l,side=dx*sx+dz*sz,along=dx*dx+dz*dz-side*side
   const need=Math.sqrt(Math.max(0,room*room-along)),to=side<0?-need:need
   p.x+=sx*(to-side);p.z+=sz*(to-side)
   return true
}
