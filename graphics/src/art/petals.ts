import * as T from 'three'
import {Draft} from './mesh'
import {V,TAU,mix,clamp,smooth} from '../math'

// A tapered blade with arched spine, lateral curl and optional midrib.
export function blade(b:Draft,root:V,tip:V,bulge:V,width:V,base:T.Color,end:T.Color,
 options:{rows?:number;cols?:number;taper?:number;crease?:number;curl?:number;wind?:number;weight?:number
  /** For something one looks at from close by: its rows stand closer where the outline bends most, at both ends. */
  fine?:boolean
  /** So much of its length is a stalk, before it opens. Without one a big leaf ends in a blunt edge where it has grown. */
  stalk?:number}={}){
 const {rows=5,cols=2,taper=.72,crease=.23,curl=.04,wind=0,weight=0,fine=false,stalk=0}=options
 const k=b.count
 const p=new V(),n=new V(),color=new T.Color(),spine=new V()
 const tangent=new V().subVectors(tip,root)
 for(let j=0;j<=rows;j++){
    const v=fine?.5-.5*Math.cos(Math.PI*j/rows):j/rows
    spine.copy(root).lerp(tip,v).addScaledVector(bulge,4*v*(1-v))
    const g=stalk?clamp((v-stalk*.6)/(1-stalk*.6)):v,o=.018+.982*Math.pow(Math.max(0,Math.sin(Math.PI*(taper>0?g:.5+.5*g))),Math.abs(taper))
    // Grass is widest a little above the ground, and comes out of it narrow: a broad root shows where it was cut.
    const w=stalk?.085*(1-v)+o*smooth(stalk*.6,stalk*2.4,v):taper<0?o*(.42+.58*smooth(0,.34,v)):o
    n.copy(tangent).addScaledVector(bulge,4-8*v).cross(width).normalize()
    const h=width.length()*w
    for(let i=0;i<=cols;i++){
      const x=i/cols*2-1
      p.copy(spine).addScaledVector(width,x*w).addScaledVector(n,h*(x*x*curl+(1-Math.abs(x))*crease))
      color.copy(base).lerp(end,Math.sqrt(v)).multiplyScalar(1+.137*(1-Math.abs(x)))
      b.point(p,color,x,v,.51+.49*Math.sqrt(v),wind*v*v,weight)
    }
 }
 b.join(k,cols,rows)
}
/** Half the outline of a leaf, from the stalk round to the tip: how far along, and how far out. The other half is the same. */
export type Outline=readonly (readonly [along:number,out:number])[]
export const outlines={
   /** Five lobes, like the leaf of a vine. */
   vine:[[.10,0],[-.07,.32],[.10,.66],[.31,1],[.47,.58],[.67,.70],[.82,.30],[1,0]],
   /** Three of them, like ivy: a broad shoulder left and right, and one long tongue. */
   ivy:[[.07,0],[-.06,.52],[.17,1],[.40,.64],[.74,.40],[1,0]],
   heart:[[.05,0],[-.07,.44],[.11,.91],[.37,.93],[.68,.50],[1,0]],
   oval:[[0,0],[.15,.62],[.39,1],[.64,.80],[.85,.36],[1,0]]
} satisfies Record<string,Outline>
/** A leaf with an outline of its own. It costs no more than a plain blade of three rows, which up close is a hexagon. */
export function leaf(b:Draft,root:V,tip:V,bulge:V,width:V,base:T.Color,end:T.Color,outline:Outline,
 {crease=.23,curl=.04,wind=0,weight=0,sway=0}:{crease?:number;curl?:number;wind?:number;weight?:number
  /** How far what it grows on moves in the wind; the whole leaf goes along. */
  sway?:number}={}){
 const along=new V().subVectors(tip,root),n=new V().copy(along).cross(width).normalize(),h=width.length(),p=new V(),c=new T.Color(),k=b.count,last=outline.length-1
 const put=(v:number,x:number,u:number)=>{
    p.copy(root).addScaledVector(along,v).addScaledVector(bulge,4*v*(1-v)).addScaledVector(width,x).addScaledVector(n,h*(x*x*curl+(1-Math.abs(x))*crease*(v<=0||v>=1?0:1)))
    c.copy(base).lerp(end,Math.sqrt(clamp(v))).multiplyScalar(1+.137*(1-Math.abs(u)));b.point(p,c,u,clamp(v),.51+.49*Math.sqrt(clamp(v)),sway+wind*v*v,weight)
 }
 put(.36,0,0)
 for(let i=0;i<=last;i++)put(outline[i][0],outline[i][1],i&&i<last?1:0)
 for(let i=last-1;i>0;i--)put(outline[i][0],-outline[i][1],-1)
 const many=2*last
 for(let i=0;i<many;i++)b.triangle(k,k+1+i,k+1+(i+1)%many)
}
/** A single petal that has come off: narrow where it grew, round and notched at the other end, its rim curled up. `put` lays each
 *  of its points, from -1 to 1 along it and as much less across, `rise` above whatever it lies on. `fine` is for one as long as
 *  an arm, with an outline that is round from near. */
export function shed(b:Draft,put:(along:number,across:number,rise:number,tone:number)=>void,fine=false){
 const k=b.count
 if(fine){
    for(let j=0;j<=14;j++)for(let i=0;i<=6;i++){
       const f=.5-.5*Math.cos(Math.PI*j/14),s=i/3-1,g=f*(1-.09*(1-Math.abs(s))*smooth(.6,1,f)),y=s*.57*Math.sin(Math.PI*(.012+.838*f**.86))**.72
       put(2*g-1,y,.34*y*y+.10*(2*g-1)**2,1+.05*Math.cos(s*9)*(1-f))
    }
    b.join(k,6,14);return
 }
 const half=[[-.60,.25],[.04,.55],[.66,.56],[1.04,.24]]
 put(.12,0,0,.97);put(-1.04,0,.16,.80)
 for(const [x,y] of half)put(x,y,.30*y*y+.10*x*x,.92+.12*x)
 put(.90,0,.07,1)
 for(const [x,y] of half.reverse())put(x,-y,.30*y*y+.10*x*x,.92+.12*x)
 for(let i=0;i<10;i++)b.triangle(k,k+1+(i+1)%10,k+1+i)
}
export function flower(b:Draft,origin:V,ray:V,length:number,count:number,base:number,end:number,rise:number,phase:number){
 const right=new V(1,0,0).addScaledVector(ray,-ray.x).normalize()
 const fwd=new V().crossVectors(right,ray)
 const width=length*Math.min(.41,Math.PI/count*(rise<.127?.629:.846))
 const c0=new T.Color(base),c1=new T.Color(end)
 for(let j=0;j<count;j++){
   const a=TAU*j/count+phase
   const v=new V().copy(right).multiplyScalar(Math.cos(a)).addScaledVector(fwd,Math.sin(a))
   const tip=origin.clone().addScaledVector(v,length*(1+.089*Math.cos(j*29+phase)))
   tip.addScaledVector(ray,length*rise*(1+.147*Math.sin(j+phase)))
   const across=new V().crossVectors(v,ray).multiplyScalar(width)
   const lift=new V().copy(ray).multiplyScalar(length*mix(.126,-.16,clamp(rise*1.3)))
   lift.addScaledVector(v,length*.091)
   blade(b,origin,tip,lift,across,c0,c1,{rows:rise>.31?5:3,cols:2,taper:.65,crease:-.12,curl:-.036})
 }
}
export function pad(b:Draft,center:V,size:number,turn:number,hue:number){
 const sectors=28,layers=4,k=b.count
 const p=new V(),base=new T.Color(0x1e4f36),tip=new T.Color(hue)
 for(let j=0;j<=layers;j++){
    const stretch=(j+.021)/(layers+.021)
    for(let i=0;i<=sectors;i++){
       const a=turn+(TAU-.429)*i/sectors
       const r=size*stretch*(.91+.073*Math.sin(5*a+turn)+.043*Math.cos(3*a))
       p.set(r*Math.cos(a),size*(stretch**2*(.098+.071*Math.sin(a*4))-.042+Math.sin(a)*.05),r*Math.sin(a)).add(center)
       b.point(p,base.clone().lerp(tip,stretch).multiplyScalar(i%2===0?.93:1.166),i/sectors,stretch,.68+.29*stretch)
    }
 }
 b.join(k,sectors,layers)
}
