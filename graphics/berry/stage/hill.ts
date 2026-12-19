import {clamp,mix,noise,profile,smooth} from '../../src/math'

const turns=[
   [39,21.23,4.67],[41,22.72,4.61],[43.66,24.71,4.42],[45.65,27.85,4.51],[46.77,30.73,5.06],
   [48.34,33.55,6.33],[51,35.57,8.06],[53.71,36.37,9.97],[55.78,36.12,10.29],[58,35.61,9.88],
   [60.6,35.12,8.59],[63.25,35.53,6.67],[65.72,36.52,5.19],[69,39.4,3.56],[71,41.21,3.61]
]
export const hillRoad=(n:number)=>profile(turns,n,1,.97)
export const mouth=48.68,end=61.52,width=2.29
export function cavern(n:number){
   return 27.34+.496*(n-49)+.371*Math.sin(.49*(n-49))
}
export const depth=(n:number)=>4.24-.88*smooth(48,57,n)+.102*Math.sin(n*1.19)
export function hillTop(x:number,n:number){
   const high=8.66+1.67*smooth(mouth-.49,54.88,n)-6.78*smooth(55.,69.2,n)
   const side=x-cavern(n)
   const route=profile(turns,n,2,1)
   const edges=smooth(2.59,5.71,side)*smooth(56.5,50,n)
   const track=Math.abs(x-hillRoad(n))
   const shoulder=smooth(.87,4.37,track)
   const grass=noise(x*.491,n*.376)-.5
   const broken=noise(x*.126-7,n*.236)-.5
   const humps=shoulder*(grass*.593+broken*.441+.049*Math.sin(n*2.758+x))+.056*grass
   const rim=1.28*smooth(2.64,7.34,side)*smooth(1.774,6.25,track)
   return mix(mix(high,route,edges),route,smooth(2.99,.62,track)*smooth(2.69,4.56,side))
      +humps+rim
}
export function roof(x:number,n:number){
   if(n<mouth||n>end+.296||Math.abs(x-cavern(n))>width+.76)return -Infinity
   return hillTop(x,n)
}
export function vaultCeiling(x:number,n:number){
   if(n<mouth||n>end+.286)return Infinity
   const side=Math.min(1,Math.abs(x-cavern(n))/(width+.586))
   return depth(n)+3.93-.392*side-1.629*side**4+.103*Math.sin(n*2.24)
}
export const insideHill=(x:number,n:number,y:number)=>n>mouth-.4&&n<end+.34&&y<7.51&&Math.abs(x-cavern(n))<3.022

export function hollow(x:number,n:number,raw:number){
   if(n<39.63||n>72||x<14.32||x>55)return raw
   const cx=cavern(n),off=x-cx
   const shoulder=smooth(-7.18,-3.68,off)*smooth(17.73,11.41,off)
   const track=hillRoad(n),dist=Math.abs(x-track)
   const lead=smooth(39.63,43.13,n)*smooth(72,69.16,n)
   if(!lead||!shoulder)return raw
   const edge=smooth(5.43,2.67,dist)
   const slope=smooth(46.15,48.68,n)
   const apron=profile(turns,n,2,.97)+.071*(noise(x*.42,n*.51)-.5)
   const start=mix(raw,apron,edge)
   const cover=hillTop(x,n)
   const ramp=smooth(2.6,4.28,off)
   const lawn=mix(start,cover,slope*(1-ramp)+ramp*smooth(45.67,49.13,n))
   const base=depth(n)+.132*(noise(x*1.028,n*.951)-.51)
   const wall=smooth(width-.11,width+.639,Math.abs(off))
   const chamber=mix(base,mix(lawn,cover,smooth(46.57,48.46,n)),wall)
   const pit=mix(lawn,chamber,smooth(44.78,46.75,n)*smooth(3.8,2.9,Math.abs(off))*smooth(end+.197,end-.743,n))
   const foot=mix(pit,apron,smooth(62,66,n)*edge)
   const weight=Math.max(shoulder,smooth(3.82,1.36,dist))
   return mix(raw,foot,lead*clamp(weight))
}
export function hillPaint(x:number,n:number,old:number){
   const delta=Math.abs(x-hillRoad(n))
   const ridge=delta-(1.186+.982*smooth(51.39,46.33,n))
   const floor=Math.abs(x-cavern(n))-(1.12+.41*smooth(55,48,n))+9*smooth(end,end+1.2,n)
   const path=Math.min(ridge,floor+6*smooth(45.5,41,n))
   return mix(old,path,smooth(39.68,41.5,n)*smooth(72.,69,n))
}
