import { Color, Vector3 as V } from 'three'

export { V }
// Island plans use east, north and height. Three uses x, y and south.
export const at=(x:number,n:number,y:number)=>new V(x,y,-n)
export const PI=Math.PI, TAU=PI*2
export function clamp(x:number, lo=0, hi=1){return x<lo?lo:x>hi?hi:x}
export function smooth(lo:number,hi:number,x:number){const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t)}
export function mix(a:number,b:number,t:number){return a+(b-a)*t}
export function damp(a:number,b:number,k:number,dt:number){return mix(b,a, Math.exp(-k*dt))}
export function wrap(a:number){return Math.atan2(Math.sin(a),Math.cos(a))}
export function rng(seed:number){
  let s=seed>>>0
  return (lo=0,hi=1)=>{
    s=(Math.imul(s,1664525)+1013904223)>>>0
    return lo+(hi-lo)*(s/4294967296)
  }
}

export function hash(x:number,y:number){
 let n=Math.imul(x,0x1e35a7bd)^Math.imul(y,0x47d1ff3d)
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
export function noise(x:number,y:number,m=0x7fffffff){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
  const a=i&m,b=(i+1)&m,c=j&m,d=(j+1)&m
  const tx=u*u*(3-2*u),ty=v*v*(3-2*v)
  return mix(mix(hash(a,c),hash(b,c),tx),mix(hash(a,d),hash(b,d),tx),ty)
}
export function fbm(x:number,y:number,n=4){
  let s=0,a=.55
  for(let i=0;i<n;i++){
    s+=a*(noise(x,y)*2-1)
    const u=x*1.738-y*1.108
    y=x*1.108+y*1.738+13;x=u+6.3;a*=.5
  }
  return s
}

export function profile(knots:number[][],x:number,c=1,curvature=.2){
 let i=1
 while(i<knots.length-1&&knots[i][0]<x)i++
 const a=knots[i-1],b=knots[i],pre=knots[Math.max(0,i-2)],next=knots[Math.min(knots.length-1,i+1)]
 const width=b[0]-a[0],t=clamp((x-a[0])/width)
 const ta=curvature*(b[c]-pre[c])*width/(b[0]-pre[0])
 const tb=curvature*(next[c]-a[c])*width/(next[0]-a[0])
 return mix(a[c],b[c],t*t*(3-2*t))+t*(1-t)*(ta*(1-t)-tb*t)
}
export function pigment(base:number,lightness=1){return new Color(base).multiplyScalar(lightness)}
export function rgb(a:number,b:number,f:number){return new Color(a).lerp(new Color(b),f)}
export const up=new V(0,1,0)
export const xAxis=new V(1,0,0)
export const zAxis=new V(0,0,1)

