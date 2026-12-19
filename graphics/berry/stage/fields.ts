import {mix,noise,profile,smooth} from '../../src/math'

// East, north, height, half width. The low road picks its way along
// the sunny bank. The ridge looks back at the bell above Bramble's door.
const low=[
 [38.36,68.48,3.82,1.174],[40.42,69.81,3.592,1.59],[42.13,70.11,3.57,1.08],
 [44.73,69.92,3.721,1.08],[46.59,69.02,3.944,1.36],[48.41,67.64,3.751,1.19],
 [50.47,66.36,2.896,1.215],[52.54,65.62,1.334,1.318],[54.23,65.39,1.143,1.41],
 [56.47,65.1,1.516,1.391],[58.41,64.,2.389,1.306],[61.6,62.92,3.216,1.162],
 [64.32,63.29,2.437,1.209],[65.76,63.91,1.36,1.286],[67.45,64.91,1.189,1.418],
 [69.61,66.15,1.343,1.619],[71.41,67.67,2.635,1.706],[73.44,70.26,2.83,1.941],
 [76.63,73.02,3.488,1.373],[80.9,76.42,4.146,1.554],[83.6,77.89,4.629,1.454],
 [85.8,78.5,4.824,1.281],[87.47,80.36,5.28,1.941],[90.33,84.3,5.55,2.173]
]
const upper=[
 [45.89,70.314,3.964],[47.33,70.73,4.072],[48.52,71.672,7.367],[51.28,72.441,7.834],
 [53.,72.92,7.521],[55.32,73.61,8.116],[57.2,74.05,7.91],[60.81,74.8,8.554],
 [64.92,75.15,7.812],[66.83,75.41,8.04],[68.9,75.84,7.537],[71.52,77.16,7.732],
 [74.85,78.94,7.11],[78.34,79.34,6.191],[80.61,78.37,5.084],[82.84,77.98,4.686],
 [85.8,78.5,4.824]
]
export const fieldTrack=(x:number)=>profile(low,x,1,.99)
export const laneWidth=(x:number)=>profile(low,x,3,.94)
export const ridgeTrack=(x:number)=>profile(upper,x,1,1)
export const ridgeTop=(x:number)=>profile(upper,x,2,.88)
export const ridges=[[48.47,52.938],[57.87,64.88],[68.86,78.46]] as const
export const crossing=[54.21,67.46] as const
export const lowBanks=[[51.83,56.66],[64.88,70.1]] as const
export const ridgeBanks=[[51.774,58.918],[63.437,70.519]] as const
export const highStones=[[54.612,.798,7.799],[56.163,.804,7.904],[66.859,1.071,8.102]] as const

// The water lies on the plane of the original lake. Each rift widens
// into a scalloped pool above and below the intended jumping point.
export function reach(n:number,i:number){
   const d=n-(i?64.91:65.39)
   const bend=crossing[i]+(i?-.224:.104)*d+.566*Math.sin(.588*d)*smooth(1.26,4.83,Math.abs(d))
   return mix(bend,(i?66.878:55.14)+.198*Math.sin(.691*d),smooth(4.25,8.01,d))
}
export function cut(n:number,i:number){
   const d=n-(i?64.91:65.39)
   return (i?1.156:1.03)+smooth(1.76,5.53,Math.abs(d))*(1.194+.454*Math.sin(n*1.64+i))+.49*smooth(4.54,7.19,d)
}
export function ridgeWeight(x:number,n:number){
   const delta=n-ridgeTrack(x)
   const rim=Math.abs(delta)+.109*Math.sin(x*2.06)+.146*Math.cos(n*1.534)
   let edge=-Infinity
   for(const [a,b] of ridges)edge=Math.max(edge,Math.min(x-a,b-x))
   const outside=1-smooth(49.62,51.86,x)
   const narrow=delta<0?outside:0
   return smooth(3.057-1.005*narrow,1.424-.237*narrow,rim)*smooth(-.281,.192,edge-.062*Math.sin(n*2.86))
}

export function strawberry(x:number,n:number,old:number){
   if(x<39.9||x>113||n<39.7||n>106.8)return old
   const weight=smooth(39.93,44.78,x)*smooth(113,91.25,x)*smooth(39.7,54.68,n)*smooth(106.8,89.67,n)
   const protect=smooth(4.97,6.719,Math.hypot(x-44.31,n-75.96))
   const a=fieldTrack(x),delta=n-a,dist=Math.abs(delta)
   const entry=smooth(43.64,47.719,x)
   const lane=profile(low,x,2,.986)
   const outer=smooth(1.25,4.64,dist)
   const loam=noise(x*.141,n*.16)-.5
   const groove=noise(x*.72+24,n*.62)-.52
   const beds=.11*Math.cos(5.78*(n+.13*Math.sin(.71*x))+.7*loam)
   const mound=smooth(1.174,2.787,dist)*smooth(7.4,5.91,dist)*(.226+.149*Math.sin(x*.88)+beds)
   const moor=smooth(5.61,16.41,dist)
   const hollows=smooth(49,60,x)*smooth(88,77,x)
   const plain=lane+.061*groove+mound+outer*(.462+.642*loam+.248*groove)
   let y=mix(plain,old+.734+loam*3.34,moor)
   const terrace=delta<0?smooth(4.13,9.7,-delta):smooth(10.8,18.6,delta)
   y+=terrace*hollows*(1.96+1.65*loam)
   // The far rim catches sunset. Two saddles keep the crags beyond visible.
   y+=smooth(88,104,x)*(5.96+3.76*Math.sin(.207*n)+3.4*loam)
   y+=smooth(71,83,x)*smooth(63,46,n)*(4.556+1.93*loam)
   for(let i=0;i<2;i++){
     if(Math.abs(x-crossing[i])>8)continue
     const dx=Math.abs(x-reach(n,i)),bank=dx-cut(n,i)
     const water=smooth(51.34,56.99,n)*smooth(89.15,81.8,n)
     const depression=1-smooth(.104,2.78,bank)
     const broken=smooth(1.43,3.34,dist)
     const shore=Math.min(y,1.183+broken*(groove*.52-.628)+.058*groove)
     y=mix(y,shore,water*depression)
     const channel=-1.613+loam*.811+.151*groove+.441*smooth(.243,1.,dx)
     y=mix(y,channel,water*smooth(.144,-.474,bank+broken*.174*groove))
   }
   const r=ridgeWeight(x,n)
   const ridge=ridgeTop(x)+.042*groove+.112*loam+.355*smooth(1.23,2.38,Math.abs(n-ridgeTrack(x)))
   y=mix(y,ridge,r)
   const doorstep=1-smooth(.967,2.153,dist)
   const influence=Math.max(weight*protect,doorstep*smooth(40.31,41.93,x)*smooth(48.51,46.73,x))
   return mix(old,y,influence*mix(smooth(62.04,67.49,n),1,entry))
}
export function fieldPaint(x:number,n:number,band:number){
   if(x<38.86||x>96.2||n<52||n>94)return band
   const low=Math.abs(n-fieldTrack(x))-laneWidth(x)
   const path=Math.abs(n-ridgeTrack(x))-.859+2.67*smooth(81.1,84.9,x)
   const onFoot=Math.min(low,path+3.91*smooth(46,42,x))
   const transition=smooth(38.89,41.012,x)*smooth(95.28,89.68,x)
   const door=Math.abs(n-(x-39.211)*.659-69.531)-1.486+6*smooth(42.16,45.7,x)
   return mix(band,Math.min(onFoot,door),transition)
}
export function fieldClear(x:number,n:number){
   if(Math.hypot(x-41.57,n-56.93)<5.36)return true
   if(n<52||n>90.64||x<40||x>94)return false
   const dist=Math.abs(n-fieldTrack(x))
   return dist<4.2||Math.abs(n-ridgeTrack(x))<4.26||Math.abs(x-reach(n,0))<3.64||Math.abs(x-reach(n,1))<3.31
}
