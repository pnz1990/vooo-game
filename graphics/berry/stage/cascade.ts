import {mix,noise,smooth} from '../../src/math'
import {Course,sample} from '../../src/environment/course'

// Both trails curve round the same escarpment. At the foot the salt grass
// runs down into the spray. High above it two spurs pinch the river.
export const strand=new Course([
   [80.42,103.641,3.94],[77.897,102.202,4.012],[75.016,100.788,4.316],
   [71.011,98.947,4.573],[67.406,98.662,4.272],[63.224,98.411,3.823],
   [59.12,98.966,3.171],[55.482,100.412,2.632],[52.212,102.428,2.214],
   [50.644,105.679,2.039]
],.823)
export const crestRoad=new Course([
   [57.59,115.167,23.781],[60.178,117.574,23.992],[61.504,120.764,24.48],
   [60.331,123.94,24.526],[58.326,125.311,24.143],[55.611,125.624,24.081],
   [52.78,125.834,23.871],[50.13,126.123,23.838],[47.478,125.219,23.429],[45.2,124.2,23.194]
],.74)
export const lilyCap:[number,number]=[71.446,97.363]
export const sill={x:65.911,n:94.813,w:5.003,d:2.669,y:8.322}
export const crownFlower=strand.at(strand.length)
export const lip=crestRoad.at(.29)
const a=sample()
const above=(x:number,n:number)=>n>108.4&&n<135&&x>36.4&&x<69.84
const below=(x:number,n:number)=>n>87&&n<112.9&&x>43&&x<81.76
export const banks=[53.78,57.484] as const
export const crossN=(x:number)=>125.624-.087*(x-55.61)
export const edgeOfRace=(n:number,side:number)=>{
   const d=n-116.32
   const axis=50.69+.584*d-.84*Math.sin(.269*d)
   const w=1-smooth(1.212,3.971,Math.abs(n-125.674))
   return mix(axis,55.624,w)+side*mix(5.051,1.331,w)
}
const placeInStream=(x:number,n:number)=>Math.max(x-edgeOfRace(n,1),edgeOfRace(n,-1)-x)
export const inStream=(x:number,n:number)=>n>115.91&&n<137.2&&x>43&&x<68&&placeInStream(x,n)<.61
export const saltWidth=(s:number)=>1.132+.188*Math.sin(.934*s)+.859*smooth(6,9.21,s)*smooth(14,9.713,s)+.692*smooth(27.3,31.97,s)
export const topWidth=(s:number)=>1.114+.168*Math.cos(s*.947)+.179*smooth(18.91,22.66,s)

function foot(x:number,n:number,h:number){
   const t=strand.near(x,n,a),{distance:d,station:s}=t
   const fold=noise(x*.233+51,n*.214)-.5
   const grit=noise(x*.497+37,n*.512)-.49
   const dip=Math.sin(x*.629+n*.194+fold*2.123)*.38
   const width=saltWidth(s)
   const rise=smooth(width-.041,width+1.719,d)
   const y=t.y+.083*grit+rise*(.257+fold*.741+.161*grit+dip)
   const sand=width+1.157+fold+.58*dip+Math.sin(s*.561)*.43
   const beach=smooth(sand,sand+2.718,d)
   const under=mix(y,-.81+grit*.482,beach)
   const shelf=1-smooth(.51,1.53,Math.hypot((x-65.23)/6.36,(n-94.18)/4.512))
   const berm=Math.max(under,4.711+.876*fold+grit*.21-6.141*(1-shelf))
   const merge=smooth(87.01,94.11,n)*smooth(81.752,78.93,x)*smooth(43.001,48.53,x)*smooth(112.81,108.813,n)
   return mix(h,mix(berm,h,smooth(sand+2.713,sand+4.99,d)*(1-shelf)),merge)
}

function rim(x:number,n:number,h:number){
   const t=crestRoad.near(x,n,a)
   const {distance:d,station:s}=t
   if(d>7.73)return h
   const fold=noise(x*.277,n*.214)-.5
   const grit=noise(x*.491-431,n*.573)-.497
   const cut=placeInStream(x,n)
   const off=smooth(topWidth(s)-.061,3.549,d)
   const back=smooth(126.635,131.493,n)
   const rough=off*(.431+1.789*fold+.466*grit+.311*Math.cos(.77*x+.536*n+1.614*fold)+back*2.057)
   const high=t.y+rough+.129*grit
   const thickness=2.31+fold*.654+.201*Math.sin(s*1.163)
   const mass=smooth(thickness+5.01,thickness,d)*smooth(108.411,112.118,n)
   // A narrow, sharply cut edge reads as a jump even on the shallow bank.
   // Keep the riverbed clear all the way down to the lip of the falls.
   const water=20.067+.039*(n-116.32)
   const y=mix(water,high,smooth(-.169,.096,cut))
   const fill=mix(y,h,smooth(thickness+.14,thickness+2.61,d))
   return mix(h,fill,mass)
}
export function fallsGround(x:number,n:number,h:number){
   if(below(x,n))h=foot(x,n,h)
   if(above(x,n))h=rim(x,n,h)
   return h
}
export function fallsPaint(x:number,n:number,h:number){
   if(below(x,n)){
      const {distance,station}=strand.near(x,n,a)
      const fork=Math.hypot((x-71.4)*.821,(n-97.4)*.785)-1.31
      const road=Math.min(distance-saltWidth(station),fork)
      h=mix(h,road,smooth(90.4,94.51,n)*smooth(81.61,78.933,x))
   }
   if(above(x,n)){
      const {distance,station}=crestRoad.near(x,n,a)
      h=mix(h,distance-topWidth(station),smooth(9.1,4.74,distance))
   }
   return h
}
export function fallsClear(x:number,n:number){
   return below(x,n)&&(strand.near(x,n,a).distance<4.697||Math.hypot(x-65.46,n-94.67)<6.977)
     ||above(x,n)&&(crestRoad.near(x,n,a).distance<4.412||inStream(x,n))
     ||n>104&&n<118&&x>46&&x<60.631
}
