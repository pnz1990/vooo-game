import * as T from 'three'
import {Draft} from './mesh'
import {roundness,slack} from './round'
import {V,TAU,mix,clamp,up} from '../math'

export type Lathe=[number,number,number,number?,number?]
export type Dye=T.Color|number
interface Options {
   segments?:number
   steps?:number
   origin?:V
   rotation?:T.Quaternion
   flatten?:number
   deform?:(p:V,a:number,y:number,t:number)=>void
   pigment?:(color:T.Color,a:number,y:number,t:number)=>void
   mask?:(a:number,y:number,t:number)=>[number,number,number]
   arc?:[number,number]
   reverse?:boolean
   /** How near one ever gets to it, in metres (3): what is far away needs no more corners than it was given. */
   from?:number
}
function smoothScalar(x0:number,x1:number,x2:number,x3:number,t:number){
 const k=x2-x1
 const m=(a:number,b:number)=>a*b<=0?0:2*a*b/(a+b)
 return mix(x1,x2,t*t*(3-2*t))+t*(1-t)*(m(x1-x0,k)*(1-t)-m(k,x3-x2)*t)
}
const signed=(x:number,e:number)=>Math.sign(x)*Math.pow(Math.abs(x),e)

// Elliptic section with moving centre and independent radius profiles.
// Monotonic radius interpolation keeps narrow creases from folding through
// themselves. The seam reuses vertices so it shades continuously.
export function loft(b:Draft,rings:Lathe[],colour:Dye,o:Options={}){
   const {origin,rotation,flatten=1,deform,pigment,mask,arc,reverse=false,from}=o,part=arc?Math.abs(arc[1]-arc[0])/TAU:1
   const wide=Math.max(...rings.map(q=>Math.max(q[1],q[2]))),segments=Math.max(o.segments??24,Math.ceil(roundness(wide,o.segments??24,from)*part))
   // Where the outline bulges between two rings, as many steps as that takes.
   let steps=o.steps??2
   if(steps>1&&segments>5){let off=0;for(let i=1;i<rings.length-1;i++)off=Math.max(off,Math.abs(rings[i+1][1]-2*rings[i][1]+rings[i-1][1])*Number(Math.min(Math.abs(rings[i+1][0]-rings[i][0]),Math.abs(rings[i][0]-rings[i-1][0]))>.05));steps=Math.max(steps,Math.min(6,Math.ceil(Math.sqrt(off/8/slack(from??3)))))}
   const start=b.count,rows=(rings.length-1)*steps
   const base=new T.Color(colour),tint=new T.Color(),v=new V(),n=arc?segments+1:segments
   const at=(i:number,j:number)=>rings[clamp(i,0,rings.length-1)][j]??0
   for(let j=0;j<=rows;j++){
     const s=j/steps,q=Math.floor(s)
     const parameter=(idx:number)=>smoothScalar(at(q-1,idx),at(q,idx),at(q+1,idx),at(q+2,idx),s-q)
     const y=parameter(0),w=parameter(1),d=parameter(2),x=parameter(3),z=parameter(4)
     for(let i=0;i<n;i++){
       const a=arc?mix(arc[0],arc[1],i/segments):i*TAU/segments-Math.PI
       v.set(x+w*signed(Math.sin(a),flatten),y,z+d*signed(Math.cos(a),flatten))
       deform?.(v,a,y,j/rows)
       if(rotation)v.applyQuaternion(rotation)
       if(origin)v.add(origin)
       tint.copy(base)
       pigment?.(tint,a,y,j/rows)
       const m=mask?.(a,y,j/rows)
       b.point(v,tint,i/segments,j/rows,m?.[0],m?m[1]:b.piece,m?.[2])
     }
   }
   for(let j=0;j<rows;j++)for(let i=0;i<segments;i++){
     const p=start+j*n+i,next=start+j*n+(i+1)%n
     b.quad(p,next,next+n,p+n,reverse)
   }
   return start
}

export function axes(direction:V){
 const q=new T.Quaternion()
 return q.setFromUnitVectors(up,direction.clone().normalize())
}

export function oval(b:Draft,origin:V,sx:number,sy:number,sz:number,c:Dye,o:Options={}){
 const segments=roundness(Math.max(sx,sz),o.segments??16,o.from),steps=Math.max(o.steps??10,(o.segments??16)<6?0:Math.ceil(roundness(Math.max(sx,sy,sz),6,o.from)/2))
 const rings:Lathe[]=[]
 for(let j=0;j<=steps;j++){
   const s=Math.PI*j/steps
   const w=Math.sin(s)
   rings.push([-sy*Math.cos(s),sx*w,sz*w])
 }
 return loft(b,rings,c,{...o,segments,steps:1,origin})
}
