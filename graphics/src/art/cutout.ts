/** Holes in flat things. A hole is a convex outline; what is left of a convex piece once it is cut out are convex pieces
 * again, so any floor can have a round hole without a single tooth. */
export type Flat=[number,number]
const area=(q:readonly Flat[])=>q.reduce((s,[x,y],i)=>{const [a,b]=q[(i+1)%q.length];return s+x*b-a*y},0)/2
// What lies on the left of the line from a to b (side 1), or on the right of it.
function half(q:readonly Flat[],a:Flat,b:Flat,side:1|-1){
   const out:Flat[]=[],far=([x,y]:Flat)=>side*((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))
   q.forEach((p,i)=>{const o=q[(i+1)%q.length],f=far(p),g=far(o);if(f>=0)out.push(p);if(f*g<0){const k=f/(f-g);out.push([p[0]+(o[0]-p[0])*k,p[1]+(o[1]-p[1])*k])}})
   return out
}
export function cutout(piece:readonly Flat[],holes:readonly (readonly Flat[])[]):Flat[][]{
   let rest:Flat[][]=[piece.slice()]
   for(const hole of holes)rest=rest.flatMap(q=>{
      const out:Flat[][]=[];let left:Flat[]=q
      for(let i=0;i<hole.length&&left.length>2;i++){
         const a=hole[i],b=hole[(i+1)%hole.length],off=half(left,a,b,-1)
         if(off.length>2&&Math.abs(area(off))>1e-6)out.push(off)
         left=half(left,a,b,1)
      }
      // Nothing of it was in the hole: then it stays in one piece.
      return left.length<3||Math.abs(area(left))<1e-6?[q]:out
   })
   return rest
}
/** The outline round a set of points, counted against the clock. */
export function hull(points:readonly Flat[]):Flat[]{
   const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),turn=(o:Flat,a:Flat,b:Flat)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
   const chain=(list:Flat[])=>{const h:Flat[]=[];for(const q of list){while(h.length>1&&turn(h[h.length-2],h[h.length-1],q)<=1e-9)h.pop();h.push(q)}h.pop();return h}
   return [...chain(p),...chain(p.reverse())]
}
