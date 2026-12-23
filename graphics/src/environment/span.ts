import {Course,sample} from './course'

// A single spline controls the rendered deck, floor and camera route.
export function bridge(knots:[number,number,number][],half:number,trestles:boolean){
   if(knots.length<2||!(half>.22))throw new Error('A bridge needs two banks and room for planks')
   const road=new Course(knots,.39)
   if(road.length<=.4)throw new Error("A bridge needs a horizontal span")
   const x=knots.map(k=>k[0]),n=knots.map(k=>k[1])
   const pad=Math.max(3,half+.25)
   return {road,half,trestles,west:Math.min(...x)-pad,east:Math.max(...x)+pad,south:Math.min(...n)-pad,north:Math.max(...n)+pad}
}

export type Span=ReturnType<typeof bridge>
const point=sample()
export function bridgeHeight(spans:readonly Span[],x:number,n:number){
   for(const s of spans){
      if(x<s.west||x>s.east||n<s.south||n>s.north)continue
      const p=s.road.near(x,n,point)
      if(p.distance<=s.half+.16)return p.y
   }
   return -Infinity
}
