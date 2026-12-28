import {Course} from '../../src/environment/course'
import {Lanes} from '../../src/environment/lanes'
import {V,mix,noise,fbm,smooth} from '../../src/math'
import {Relief} from '../../src/world/relief'

// The ground plan, x east, n north, the sea at nought. This is only a place to begin from: a beach, deep water in the
// south, a slope to slide down in the north, and a hollow in the west where it is dark.
export const start=new V(0,1.4,8)
export const hill={x:6,n:44,r:26,y:15}
export const hollow={x:-34,n:14,r:11,y:1.6}
const road=new Course([[0,-8,1.3],[1,4,1.5],[4,16,3],[6,28,8.4],[6,40,14.6]])
export const roads={road}
const flat=(y:number,to:number,d:number,r:number,soft:number)=>mix(to,y,smooth(r,r+soft,d))
export const lanes=new Lanes([{course:road,half:1.5,soft:2.6}])
/** The shore: above nought on land. */
export const inland=(x:number,n:number)=>n+20+6*(noise(x*.05,3)-.5)+2*(noise(x*.21,9)-.5)
const shape=(x:number,n:number)=>{
   const fine=noise(x*.9,n*.9)-.5,broad=fbm(x*.045+4,n*.045+9,3)-.5,e=inland(x,n)
   let y=1.2+broad*1.6+fine*.16
   y=Math.max(y,hill.y*smooth(hill.r+3*broad,3.4,Math.hypot((x-hill.x)*.86,Math.min(0,n-hill.n)))+fine*.2)
   if(e<9)y=mix(-7.5+3*broad,y,smooth(-22,9,e))
   y=flat(y,hollow.y,Math.hypot(x-hollow.x,n-hollow.n),hollow.r,3)
   const l=lanes.at(x,n);if(l.lane)y=flat(y,l.y,l.distance,.4,2.6)
   const rim=Math.max(Math.abs(x)-58,n-56);if(rim>-4)y+=22*smooth(-3,7,rim+4*broad)*smooth(-26,-6,e)
   return y
}
export const relief=new Relief(shape,[[-70,1.4],[-60,.7],[60,1.4],[70,1.4]],[[-62,1.4],[-40,.7],[56,1.4],[66,1.4]])
export const ground=(x:number,n:number)=>relief.at(x,n)
export const beyond=(x:number,n:number,y:number)=>y>40?1:Math.max(0,Math.abs(x)-61,n-59,-52-n)
