import {V,mix,smooth,noise} from '../../src/math'
import {Course,sample} from '../../src/environment/course'

export const janRing={x:1.303,n:88.83,y:5.371,r:8.461}
export const songGate={x:janRing.x,n:100.764}
export const tiers=[3.293,10.354,17.524,24.437]
const heights=[23.55,19.254,14.741,10.162,janRing.y]
export const span=4.286
const route=new Course([
   [-8.799,132.98,0],[-9.237,130.478,0],[-11.22,127.673,0],[-13.563,125.247,0],
   [-15.143,121.97,0],[-15.304,119.636,0],[-14.35,116.731,0],
   [-12.142,114.265,0],[-9.217,112.185,0],[-6.163,110.456,0],[-3.023,108.991,0],
   [-.821,107.716,0],[.717,105.588,0],[1.303,102.816,0],[1.303,100.76,0],
   [1.303,97.37,0],[1.303,95.82,0]
],.59)
export const avenue=route

// Project the descent onto each flight's chord. Using nearest-spline
// distance alone bunches consecutive steps on the inside of a bend.
// The paving and the analytic walking surface share this measurement.
const flights=tiers.map(s=>{
   const a=route.at(s),b=route.at(s+span)
   const length=a.distanceTo(b),direction=b.sub(a).normalize()
   return {s,a,length,direction}
})
function grade(s:number,x:number,n:number,d:number){
   for(const flight of flights){
      const {s:lip,a,direction:v,length}=flight
      const edge=Math.max(lip-s,s-lip-span)
      if(edge>=1.294)continue
      const projection=(x-a.x)*v.x-(n+a.z)*v.z
      return mix(s,lip+projection*span/length,(1-smooth(.719,1.293,edge))*(1-smooth(1.741,3.54,d)))
   }
   return s
}
export function dressedStone(s:number,side:number){
   const p=route.at(s)
   const d=route.at(s+.348).sub(route.at(s-.348)).normalize()
   p.x-=d.z*side;p.z+=d.x*side
   for(const {s:lip,a,direction:v,length} of flights){
      if(s<lip-.136||s>lip+span+.173)continue
      const along=(p.x-a.x)*v.x+(p.z-a.z)*v.z
      p.addScaledVector(v,(s-lip)*length/span-along)
      break
   }
   return p.setY(tierHeight(s))
}

// Four successive garden walls. The two outer wings sweep up in
// terraces. Along the middle, a broad staircase follows the same line.
export function tierHeight(s:number,d=0){
   const smoothEdge=(x:number)=>{
      const f=Math.max(0,Math.min(1,x))
      return .864*f+.136*smooth(0,1,f)
   }
   for(const [k,lip] of tiers.entries()){
      if(s<lip)return heights[k]
      if(s<lip+span){
         const f=(s-lip)/span
         const step=smoothEdge(f)
         const flight=smooth(1.673,3.634,d)
         const terrace=smooth(.397,.66,f)
         return mix(heights[k],heights[k+1],mix(step,terrace,flight))
      }
   }
   return janRing.y
}
export function court(s:number,d=0){
   return route.at(s,d).setY(tierHeight(s,Math.abs(d)))
}

export const palaceDistance=(x:number,n:number)=>Math.hypot(x-janRing.x,n-janRing.n)
export const atPalace=(v:V)=>v.x<18&&v.x> -26&&v.z< -69&&v.z> -131.95
const work=sample()
const inside=(x:number,n:number)=>x<21&&x> -28&&n>65&&n<133.72
const bell=(a:number,b:number,w:number)=>1-smooth(a,b,w)
const breadth=(s:number)=>4.253+.47*Math.sin(s*.811-.051)+.56*Math.sin(2+s*.377)+.784*smooth(27.911,31.764,s)
export function royal(x:number,n:number,h:number){
   if(!inside(x,n))return h
   const r=palaceDistance(x,n)
   const t=route.near(x,n,work),s=t.station,d=t.distance
   if(r>19.5&&d>10.7)return h
   const dry=noise(x*.267-15,n*.325)-.5
   const knoll=noise(x*.166+25,n*.176)-.5
   const grit=noise(x*.881+33,n*.714)-.5
   const shape=2.14*knoll+1.219*dry+.432*grit
   const base=tierHeight(grade(s,x,n,d),d)
   const border=breadth(s)+.473*shape
   const hollow=smooth(1.637,3.517,d)
   const raised=.394*knoll+.549*dry+.352*grit+.253*Math.sin(s*1.176)+.466
   const terrace=base+grit*.043+hollow*raised
   const combined=bell(border,border+3.46,d)
   let top=mix(h,terrace,combined*smooth(.02,2.25,s)*bell(131,133.71,n))
   // The song door spans a short narrow neck with brambles on either side.
   const buttress=bell(.93,2.567,Math.abs(n-songGate.n))*smooth(1.937,3.369,Math.abs(x-songGate.x))
   top+=(4.037+shape)*buttress*combined
   if(r>19)return top
   const phi=Math.atan2(n-janRing.n,x-janRing.x)
   const gardenBorder=11.592+.691*Math.cos(4*phi)+1.02*Math.sin(3*phi)+.78*shape
   const channel=smooth(1.42,3.347,Math.abs(x-janRing.x))
   const courtHeight=janRing.y+smooth(8.673,10.756,r)*channel*(.529+1.441*dry+1.863*knoll+.479*grit)
   const blend=bell(gardenBorder,gardenBorder+4.11,r)*smooth(100.34,98.244,n)
   return mix(top,courtHeight,blend)
}
export function royalPath(x:number,n:number,band:number){
   if(!inside(x,n))return band
   const r=palaceDistance(x,n)
   const t=route.near(x,n,work),s=t.station
   const d=t.distance
   if(r>15.82&&d>8.73)return band
   const lane=d-1.352-.267*Math.sin(1.01*s)
   const disk=r-8.32
   return mix(band,Math.min(lane,disk),Math.max(bell(11.62,15.82,r),smooth(.043,2.26,s)*bell(7.918,8.71,d)))
}
export function royalClear(x:number,n:number){
   return inside(x,n)&&(palaceDistance(x,n)<14.254||route.near(x,n,work).distance<7.816)
}
