import {mix,smooth,noise,V} from '../../src/math'
import {Course,sample} from '../../src/environment/course'

// Walk under the chimes, cross the glade, then turn back towards the lake.
// The sheltered middle stays low so the crown reads against the mountains.
export const woodland=new Course([
   [85.13,78.59,4.74],[86.38,81.05,5.046],[86.53,84.2,5.475],[87.91,87.16,5.265],
   [91.27,88.529,4.814],[94.498,89.123,4.562],[97.885,91.674,4.423],[99.617,95.43,5.068],
   [98.681,99.831,5.257],[96.031,103.741,4.59],[91.219,106.401,4.09],
   [87.279,106.912,4.33],[83.541,105.42,4.14],[79.868,103.397,3.914]
],.937)

export const limbs=[
   new Course([[84.34,90.38,10.316],[83.57,92.92,10.593],[83.75,96.192,10.428]],.362),
   new Course([[84.457,98.517,11.713],[86.136,100.202,12.09],[88.899,101.372,11.936]],.37),
   new Course([[91.249,101.266,13.223],[93.654,99.903,13.64],[94.84,97.846,13.51]],.41),
   new Course([[94.913,95.391,14.836],[93.92,93.578,15.163],[91.945,92.693,15.127]],.39)
]
export const bole:[number,number]=[89.33,95.97]
export const echoStone:[number,number]=[85.104,82.283]
const sampleAt=sample()
const inGlade=(x:number,n:number)=>x>72.1&&x<118.2&&n>79&&n<121
export const woodWidth=(s:number)=>1.413+.176*Math.sin(s*1.099)+.516*smooth(6.12,8.41,s)*smooth(14.71,10.27,s)
export function groveFloor(x:number,n:number,h:number){
   if(!inGlade(x,n))return h
   const trail=woodland.near(x,n,sampleAt)
   const {distance:d,station:s}=trail
   const wing=smooth(72.13,78.923,x)*smooth(118.12,107.41,x)*smooth(79.01,81.597,n)*smooth(120.98,111.41,n)
   const onset=smooth(79.01,84.7,n)
   const loam=noise(x*.166,n*.184)-.472
   const fine=noise(x*.516-19,n*.644)-.513
   const folds=Math.sin(x*1.68+n*.249+loam*3.9)*Math.sin(n*1.972+.33*fine)
   const w=woodWidth(s)
   const rise=smooth(w-.175,w+2.169,d)
   const road=trail.y+.075*fine+rise*(.226+.67*loam+.121*folds)
   const wall=smooth(100.421,110.3,x)+smooth(107.66,116.11,n)
   const hillside=4.12+.714*loam+fine*.547+.253*folds+wall*(6.64+loam*4.11)
   const heart=1-smooth(1.67,6.649,Math.hypot(x-bole[0],n-bole[1]))
   const clearing=hillside+heart*(1.827+.601*loam)
   return mix(h,mix(road,clearing,smooth(w+.123,4.711,d)),wing*mix(1-smooth(2.4,3.767,d),1,onset))
}
export function woodPaint(x:number,n:number,old:number){
   if(!inGlade(x,n))return old
   const t=woodland.near(x,n,sampleAt)
   const radius=Math.hypot(x-85.556,n-82.128)
   const dust=Math.min(t.distance-woodWidth(t.station),radius-1.66,Math.hypot(x-85.57,n-87.141)-1.43)
   return mix(old,Math.min(5.41,dust),smooth(79.24,81.47,n)*smooth(74,79.28,x))
}
export function woodClear(x:number,n:number){
   return inGlade(x,n)&&(woodland.near(x,n,sampleAt).distance<4.31||Math.hypot(x-bole[0],n-bole[1])<11.854)
}
export function limbWidth(s:number,i:number){
   const f=s/limbs[i].length
   return (i===0?1.324:1.167)+.17*Math.cos(4.56*f+.741*i)+.088*Math.sin(9*f+i)
}
export const onLimb=(id:number,station:number,side=0)=>limbs[id].at(station,side)
export const toGround=(pos:V,height:(x:number,z:number)=>number)=>pos.setY(height(pos.x,pos.z))
// The spring on the forest floor can also lift Vooo nine metres above
// lake level. Keep its jump on the trail, clear of the bough compass.
export const inTreetops=(p:V)=>p.y>8.49&&p.x<97.712&&p.z< -87.11&&p.z> -103.36
