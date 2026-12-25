import {mix,smooth,noise} from '../../src/math'
import {Course,sample} from '../../src/environment/course'

// The spine is visible from the waterfall. Once the wind carries Vooo
// across the saddle, the same road forks around a sunken bowl of flowers.
export const divide=new Course([
   [45.283,124.346,23.189],[42.317,125.942,23.422],[40.384,128.35,23.765],
   [38.721,131.144,23.887],[36.383,134.036,24.386],[33.133,136.335,24.916],
   [29.473,137.733,24.398],[26.923,138.611,24.037],[22.136,140.18,24.11],
   [17.874,141.613,24.496],[14.116,143.688,24.829],[10.513,145.679,24.247],
   [7.38,145.926,23.934],[4.821,145.694,23.795],[1.664,145.782,23.918],
   [-2.17,144.267,24.036],[-5.131,141.774,23.868],[-7.655,139.033,23.751],
   [-8.73,136.631,23.647],[-8.801,132.371,23.524]
],.654)
export const dell=new Course([
   [5.449,145.781,23.821],[4.136,143.219,22.685],[3.132,141.116,21.339],
   [1.037,139.183,20.593],[-1.422,138.941,20.981],[-3.742,139.494,22.126],
   [-5.176,141.701,23.865]
],.445)

export const cut1=[6.762,9.342] as const
export const cleft=[24.128,33.672] as const
export const lilyRock={at:divide.at(26.672).setY(20.81),w:1.937,d:1.739}
export const starShelf={x:-1.253,n:152.507,y:30.73,w:4.094,d:2.389}
export const gardenGate={x:-8.68,n:136.54}
export const windGap=(s:number)=>s>cut1[0]&&s<cut1[1]||s>cleft[0]&&s<cleft[1]
export const trackBreadth=(s:number)=>1.241+.173*Math.sin(s*.61)+.392*smooth(39,44,s)*smooth(58,51,s)
export const inUplands=(x:number,n:number)=>x<50&&x> -21&&n>116&&n<163
const main=sample(),lower=sample()
const bell=(a:number,b:number,d:number)=>1-smooth(a,b,d)
export function windy(x:number,n:number,h:number){
   if(!inUplands(x,n))return h
   const t=divide.near(x,n,main),s=t.station,d=t.distance
   if(d>13)return h
   const dry=noise(x*.267-14,n*.134)-.5
   const soft=noise(x*.091,n*.177)-.5
   const grit=noise(x*.674+33,n*.572)-.5
   const tufts=Math.sin(x*1.76+.61*n+dry*2.1)*Math.sin(n*1.353+soft*2.712)
   const rise=smooth(trackBreadth(s)-.14,3.46,d)
   const knoll=rise*(.354+1.032*dry+1.586*soft+.234*grit+.148*tufts)
   const mound=Math.hypot(x-31.362,(n-142.871)*1.13)
   const windmill=bell(1.724,5.312,mound)
   const fold=1.9*smooth(2.672,5.384,d)*(.391+soft)
   const coast=smooth(7.7,15,s)*smooth(23.91,17,s)+smooth(34.1,39.56,s)*smooth(47.14,43.4,s)
   const plateau=smooth(37,46.68,s)*smooth(65.572,58.231,s)
   const breadth=3.247+coast*2.147+plateau*3.441+.994*soft+.657*dry+.214*Math.sin(s*.631)
   let cap=mix(t.y+grit*.117+knoll+fold,26.42+grit*.088,windmill)
   let mass=Math.max(bell(breadth,breadth+3.57,d),bell(2.18,4.173,mound))
   if(s>36.1&&s<65.8){
      const bowl=dell.near(x,n,lower)
      const depth=bell(1.39,3.752,bowl.distance)
      const hollow=bowl.y+.093*grit+smooth(1.026,2.854,bowl.distance)*(.276+soft*.728+grit*.29)
      cap=mix(cap,hollow,depth)
      mass=Math.max(mass,bell(2.484,4.521,bowl.distance))
      const sweetSpot=bell(.913,2.232,Math.hypot(x-4.72,n-147.871))
      cap=mix(cap,23.941+.091*grit,sweetSpot)
   }
   // Large side buttresses give the gate a visible wall all the way
   // out to the exposed edges. The sill is level for running and jumping.
   if(n<140.16&&x< -3.161){
      const q=Math.abs(x-gardenGate.x)
      const wall=smooth(2.388,3.83,q)*bell(1.123,3.42,Math.abs(n-gardenGate.n))*smooth(5.42,4.413,q)*smooth(139.81,137.691,n)
      cap+=wall*smooth(139.59,137.794,n)*(5.191+2.241*dry+1.937*soft+grit*.98)
      mass=Math.max(mass,wall)
   }
   // A sharp break across the full width of each ridge. The smooth
   // shoulder keeps the last step before a leap level.
   const drop=Math.max(Math.min(s-cut1[0],cut1[1]-s),Math.min(s-cleft[0],cleft[1]-s))
   cap=mix(cap,10.96+1.626*dry,smooth(-.048,.507,drop))
   const wing=smooth(116.02,122.63,n)*smooth(161.84,155.32,n)*smooth(-20.68,-15.943,x)*smooth(47.44,42.938,x)
   return mix(h,cap,mass*wing*smooth(.247,2.321,s))
}
export function windPaint(x:number,n:number,band:number){
   if(!inUplands(x,n))return band
   const t=divide.near(x,n,main)
   if(t.station<.073||t.distance>10)return band
   const path=t.distance-trackBreadth(t.station)
   const fork=t.station>38&&t.station<66?dell.near(x,n,lower).distance-.936:10
   const flower=Math.hypot(x-4.72,(n-147.21)*.786)-1.431
   const edge=Math.min(path,fork,flower)
   return mix(band,edge,smooth(.053,1.186,t.station)*bell(8.63,9.99,t.distance))
}
export function windClear(x:number,n:number){
   if(!inUplands(x,n))return false
   return divide.near(x,n,main).distance<6.013||dell.near(x,n,lower).distance<5.11||
      Math.hypot(x-31.362,n-142.871)<4.84||Math.hypot(x-starShelf.x,n-starShelf.n)<6.9
}
