import * as T from 'three'
import type {Draft} from '../art/mesh'
import {clamp,V} from '../math'

// Three point arches and stepped voussoirs use a continuous section. Each
// reveal can have its own depth so the light really enters the recess.
export function archRing(b:Draft,center:V,width:number,leg:number,height:number,thickness:number,depth:number,colour:number,segments=34,interior=false){
 const c=new T.Color(colour),start=b.count
 const offset=(i:number,r:number,z:number)=>{
   const a=clamp((i-1)/(segments-2))*Math.PI
   return new V(-(width+r)*Math.cos(a),i===0||i===segments?0:leg+Math.sin(a)*(height+r),z).add(center)
 }
 for(let i=0;i<=segments;i++){
   for(const [k,d,l] of [[0,-depth,.62],[0,-.041,.84],[.024,.013,.981],[thickness-.019,.016,1.21],[thickness,-.022,.97],[thickness,-depth,.74],[0,-depth,.57]]){
     const p=offset(i,k,d)
     b.point(p,c.clone().multiplyScalar(l),k,i/segments,interior?.8:.958)
   }
 }
 b.join(start,6,segments)
}
export function archFill(b:Draft,center:V,w:number,h:number,leg:number,colour:number,segments=28){
 const c=new T.Color(colour),start=b.count
 for(let j=0;j<=segments;j++){
   const a=Math.PI*j/segments,x=-w*Math.cos(a)
   b.point(new V(x,0,0).add(center),c,j/segments,0,.791)
   b.point(new V(x,leg+h*Math.sin(a),0).add(center),c,j/segments,1,.817)
 }
 b.join(start,1,segments,true)
}
