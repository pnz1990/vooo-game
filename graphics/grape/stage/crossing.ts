import {Mason} from '../../src/environment/masonry'
import {V,mix,rng} from '../../src/math'
import {loft} from '../../src/art/loft'
import {bearingOf,ground,shoreAt,terraces,walled} from './land'

// What is left of the old way to the temple. From the landing slabs lie in the
// water, and between them one jumps.
export interface Slab{x:number;n:number;y:number;half:readonly [number,number];yaw:number;tip:number;roll:number}
export const slabs:Slab[]=[
   {x:0,n:-41.4,y:.98,half:[1.72,1.25],yaw:.02,tip:0,roll:.01},{x:.16,n:-38.7,y:.95,half:[1.7,1.2],yaw:-.03,tip:.02,roll:-.015},
   {x:-.5,n:-34.9,y:.82,half:[1.45,1.12],yaw:.09,tip:-.03,roll:.035},{x:1.3,n:-31.6,y:.92,half:[1.3,1.02],yaw:-.16,tip:.02,roll:-.03},
   {x:.1,n:-28,y:1,half:[1.6,1.15],yaw:.05,tip:.01,roll:.01},{x:0,n:-25.3,y:1.03,half:[1.72,1.2],yaw:0,tip:0,roll:0}
]
export function causeway(m:Mason){
   for(const o of slabs){
      m.block(new V(o.x,o.y-.24,-o.n),new V(o.half[0],.24,o.half[1]),{yaw:o.yaw,tip:o.tip,roll:o.roll,round:.09,cells:5,chip:.45,skew:.09})
      // It stands on the stumps of its piers.
      for(const e of [-1,1])m.block(new V(o.x+e*o.half[0]*.52,o.y-1.55,-o.n+.05),new V(.46,1.15,.6),{yaw:o.yaw+e*.04,round:.1,cells:2})
   }
   // Kerbs, where they have not fallen in.
   for(const [x,n,l,yaw] of [[-1.62,-41.2,1.05,.03],[1.62,-38.6,.96,-.03],[-1.6,-25.4,1.02,0],[1.6,-25.4,1.02,0]] as const)m.block(new V(x,1.16,-n),new V(.16,.21,l),{yaw,round:.06,cells:2})
   // Two posts at the shore, and one lies in the lake.
   m.column(new V(-2.5,.9,43.6),.34,2.5,{turn:1});m.column(new V(2.5,.9,43.6),.34,2.5,{broken:.55,turn:2})
   m.block(new V(4.6,.05,36.4),new V(.4,.4,1.6),{yaw:.8,roll:.4,round:.16,cells:3})
}
/** Three walls with a picture on them, in the order in which it happened. They look towards the lake. */
export const painted=[[59.2,21.8],[-24.8,59.6],[-23.6,-58.4]].map(([x,n],i)=>({id:'wall'+i,at:new V(x,ground(x*.965,n*.965)-.02,-n),yaw:Math.atan2(-x,n)}))
/** On the long way to the last of them there is a bowl to rest a flame in. */
export const relay={x:-43.4,n:-37.4}
/** Ruins here and there round the lake: whoever built this built all round it. */
export function relics(m:Mason){
   const r=rng(912)
   // The portal over the way down.
   for(const e of [-1,1]){const x=-6.2+e*2.2,n=-67.4+e*.5;m.block(new V(x,ground(x,n)+1.5,-n),new V(.52,1.9,.56),{yaw:-.22,round:.1,cells:3});m.block(new V(x,ground(x,n)+3.62,-n),new V(.70,.24,.74),{yaw:-.22,round:.08})}
   m.block(new V(-6.2,ground(-6.2,-67.4)+4.24,67.4),new V(3.15,.40,.60),{yaw:-.22,band:[.16,.84],round:.1})
   m.block(new V(-6.2,ground(-6.2,-67.4)+4.86,67.4),new V(2.2,.22,.5),{yaw:-.22,round:.09})
   // Broken columns at the shore, and pieces of a wall behind them.
   for(const [b,h,broken] of [[-2.70,3.1,.5],[-2.46,2.6,.8],[2.56,3.3,.42],[2.78,2.8,.7],[-.55,3,.6],[.62,3.2,.5],[1.2,2.9,.75]] as const){
      const d=shoreAt(b)+2.1,x=Math.sin(b)*d,n=Math.cos(b)*d
      m.column(new V(x,ground(x,n)-.1,-n),.40,h,{broken,turn:r(0,3),lean:r(-.05,.05)})
      m.rubble(x+1.1,ground(x+1.1,n),-n,1,3)
   }
   // Two that still stand, with a bowl on top, where the crossing begins.
   for(const e of [-1,1]){
      const x=e*3.35,n=-46.9,y=ground(x,n)-.12
      m.block(new V(x,y+.18,-n),new V(.52,.24,.52),{yaw:.05*e,round:.08,cells:3});m.column(new V(x,y+.38,-n),.27,1.75,{flutes:11,turn:e})
      m.block(new V(x,y+2.20,-n),new V(.40,.10,.40),{yaw:.05*e,round:.05,cells:3,band:[.1,.9]})
      loft(m,[[.0,.16,.16],[.08,.20,.20],[.22,.46,.46],[.40,.60,.60],[.46,.60,.60],[.47,.52,.52],[.34,.42,.42],[.28,.0,.0]],0x8a7f98,{origin:new V(x,y+2.28,-n),segments:26,steps:3,pigment:(c,a,v,t)=>{c.multiplyScalar(.9+.10*Math.sin(a*8)*Number(v>.1&&v<.38&&t<.7))}})
   }
   for(const [x,n,yaw,l] of [[24.6,-55.8,-.22,3.2],[-60.6,24.2,1.4,3]] as const){
      const a=new V(x-Math.cos(yaw)*l*.5,0,-(n-Math.sin(yaw)*l*.5)),b=new V(x+Math.cos(yaw)*l*.5,0,-(n+Math.sin(yaw)*l*.5)),y=Math.min(ground(a.x,-a.z),ground(b.x,-b.z))-.1
      m.wall(a.setY(y),b.setY(y),mix(1.4,2.2,r()),.62,{course:.62,band:1,ruin:.34})
   }
   void bearingOf
}
// --------------------------------------------------------------- the vineyard
const rad=Math.PI/180
/** A point on terrace k, `out` metres behind the edge of its wall. */
export function rowAt(k:number,deg:number,out=0){const d=terraces.from+terraces.deep*k+out;return {x:Math.sin(deg*rad)*d,n:Math.cos(deg*rad)*d,y:1.6+terraces.step*(k+1)}}
/** Where stairs lead up, by bearing. One has to look for each. */
export const stairs=[129,143,122,139,128.5] as const
export const reach=[terraces.mid-walled[0].near,terraces.mid+walled[0].near] as const
/** Corky's press on the top terrace: the vat, where he stands, and which way the juice runs. */
export const press=(()=>{const a=134*rad,p=rowAt(terraces.count-1,134,2.35),q=rowAt(terraces.count-1,131.75,1.75);return {x:p.x,n:p.n,bearing:a,spout:new V(Math.cos(a),0,Math.sin(a)).multiplyScalar(2.62),corky:{x:q.x,n:q.n}}})()
export interface Bay{x:number;n:number;y:number;yaw:number}
export const bays:Bay[]=[]
for(let k=0;k<terraces.count;k++){
   const d=terraces.from+terraces.deep*k+2.9,step=2.34/d/rad
   for(let a=reach[0]+3.2+(k%2)*1.1;a<reach[1]-2.6;a+=step){
      // Room for the stairs up to the next one, for a way through, and for the press.
      if(k<terraces.count-1&&Math.abs(a-stairs[k+1])*rad*d<2.3||Math.abs(a-(stairs[k]+(k%2?-9:8)))*rad*d<1.3||k===terraces.count-1&&Math.abs(a-134)<5)continue
      const p=rowAt(k,a,2.9);bays.push({...p,yaw:Math.PI-a*rad})
   }
}
export function vineyard(m:Mason){
   for(let k=0;k<terraces.count;k++){
      const d=terraces.from+terraces.deep*k,{near,far,block:step}=walled[k],y=1.6+terraces.step*(k+1)
      for(let i=0,a=terraces.mid-near;a<terraces.mid+far-.01;a+=step,i++){
         const yaw=Math.PI-(a+step/2)*rad,at=(out:number,h:number)=>{const p=rowAt(k,a+step/2,out);return new V(p.x,h,-p.n)}
         // Two courses of big blocks, and a coping one can walk on.
         m.block(at(.62,y-1.22),new V(.965,.40,.60),{yaw:yaw+m.r(-.015,.015),round:.08,cells:2,bare:'-y'})
         m.block(at(.66,y-.50),new V(.965,.33,.60),{yaw:yaw+m.r(-.015,.015),round:.08,cells:2,bare:'-y',band:i%4===1?[.14,.86]:undefined})
         m.block(at(.86,y-.055),new V(.968,.125,.94),{yaw:yaw+m.r(-.012,.012),tip:m.r(-.008,.008),round:.045,cells:3,bare:'-y'})
      }
      const s=stairs[k],foot=rowAt(k,s,-2.0),top=rowAt(k,s,.2)
      m.stair(new V(foot.x,y-terraces.step,-foot.n),new V(top.x,y,-top.n),.92,{rise:.25})
      for(const e of [-1,1]){const p=rowAt(k,s+e*1.3/d/rad,-.12);m.block(new V(p.x,y-terraces.step+.5,-p.n),new V(.26,.62,.30),{yaw:Math.PI-s*rad,round:.09,cells:2});m.block(new V(p.x,y-terraces.step+1.2,-p.n),new V(.33,.11,.37),{yaw:Math.PI-s*rad,round:.06,cells:2})}
   }
}
