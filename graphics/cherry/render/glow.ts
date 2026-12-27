import * as T from 'three'
import {V,clamp,mix,smooth} from '../../src/math'
import {bake} from '../../src/render/bakery'
import type {Fields} from '../../src/render/field'
import {lightMap} from '../../src/render/lamps'
import {bearing,ledges,shafts,taproot,wall,within} from '../stage/hollows'
import {mouth} from '../stage/isles'

// Everything that shines in the Root Hollows, baked into two volumes of
// light: what glows in its sleep, and what the woken flower adds. The rock
// in between is asked for, so a ledge is dark on the side that is turned
// away, and the space below it too.
export interface Glow{at:V;reach:number;power:number;ink:[number,number,number];woken?:boolean}
export const glowBox={x:-25,y:23,z:-25,w:50,h:21,d:61,cell:.86}
function solid(x:number,y:number,n:number){
   const r=Math.hypot(x,n)
   if(y>31&&r<taproot(y)-.3)return true
   if(r>14.8)for(const o of ledges)if(y<o.y-.25&&within(o,x,n)>.3)return true
   if(r<12||n<=-19)return false
   const [near,far]=belt[clamp(Math.floor(y-glowBox.y),0,glowBox.h)]
   return r>near&&(r>far||r>wall(bearing(x,n),y)+1.2)
}
// Between which two circles the rock begins at every height. It is only
// measured there.
const belt=Array.from({length:glowBox.h+1},(_,i)=>{let a=Infinity,b=0;for(let d=0;d<360;d+=1.5)for(const f of [0,.25,.5,.75,1]){const q=wall(d,glowBox.y+i+f);a=Math.min(a,q);b=Math.max(b,q)}return [a+1.2-.2,b+1.2+.2]})
export function shining(list:readonly Glow[]){
   const {x,y,z,w,h,d,cell}=glowBox,nx=Math.round(w/cell),ny=Math.round(h/cell),nz=Math.round(d/cell)
   const light=new Float32Array(nx*ny*nz*3)
   for(const o of list){
      const p=o.at,r=Math.ceil(o.reach/cell),i0=(p.x-x)/w*nx-.5,j0=(p.y-y)/h*ny-.5,k0=(p.z-z)/d*nz-.5
      for(let k=Math.max(0,Math.floor(k0-r));k<=Math.min(nz-1,k0+r);k++)for(let j=Math.max(0,Math.floor(j0-r));j<=Math.min(ny-1,j0+r);j++)
         for(let i=Math.max(0,Math.floor(i0-r));i<=Math.min(nx-1,i0+r);i++){
            const dx=(i-i0)*w/nx,dy=(j-j0)*h/ny,dz=(k-k0)*d/nz,d2=dx*dx+dy*dy+dz*dz,f=1-d2/(o.reach*o.reach)
            if(f<=0)continue
            let free=1
            if(d2>4)for(let s=1;s<6;s++){const q=s/6;if(solid(p.x+dx*q,p.y+dy*q,-(p.z+dz*q)))free*=.45}
            const e=o.power*f*f/(1.5+d2)*free,at=3*(i+nx*(j+ny*k))
            for(let c=0;c<3;c++)light[at+c]+=o.ink[c]*e
         }
   }
   const bytes=new Uint8Array(nx*ny*nz*4)
   for(let i=0,j=0;i<light.length;i+=3,j+=4){for(let c=0;c<3;c++)bytes[j+c]=255*Math.sqrt(clamp(light[i+c]/6));bytes[j+3]=255}
   return bytes
}
const hall={w:Math.round(glowBox.w/glowBox.cell),h:Math.round(glowBox.h/glowBox.cell),d:Math.round(glowBox.d/glowBox.cell)}
const volume=(list:readonly Glow[])=>bake(lightMap(new Uint8Array(hall.w*hall.h*hall.d*4),hall),'cherry','shining',[list],()=>shining(list))
// What every paint of the chapter needs to know about the hall.
export function glowUniforms(list:readonly Glow[]):Fields{
   const {x,y,z,w,h,d}=glowBox
   return {glowVolume:{value:volume(list.filter(o=>!o.woken))},dawnVolume:{value:volume(list.filter(o=>o.woken))},glowMin:{value:new V(x,y,z)},glowSpan:{value:new V(w,h,d)},
      woken:{value:0},within:{value:0},bowered:{value:0},murk:{value:new T.Vector4()},
      wellFoot:{value:shafts.map(s=>new T.Vector4(s.foot.x,s.foot.y,s.foot.z,s.wide))},
      wellWay:{value:shafts.map((s,i)=>{const way=s.top.clone().sub(s.foot).normalize();return new T.Vector4(way.x,way.y,way.z,i?1.5:2)})},
      spark:{value:Array.from({length:5},()=>new T.Vector4())},sparkInk:{value:Array.from({length:5},()=>new V(1,1,1))},blot:{value:Array.from({length:6},()=>new T.Vector4())}}
}
// Is the lens under the roof? One in the hall, and the passage in between.
export function indoors(p:V){
   const n=-p.z,r=Math.hypot(p.x,p.z)
   if(p.y<22||p.y>43)return 0
   if(r<Math.min(22.9,19.3+.355*Math.max(0,p.y-26)))return 1
   return n<0&&Math.abs(p.x-4.9)<3.3&&p.y>36.3&&p.y<41.6?smooth(-34.6,-26.5,n):0
}

// The world outside is seen from below through all the air of the hall, and
// that is the same for every point of it: worked out here, once a frame, with
// the same sums the paints use for whatever stands in the hall.
const heart=new V(),sum=[0,0,0]
function probe(map:T.Data3DTexture,p:V,gain:number){
   const {data,width:nx,height:ny,depth:nz}=map.image as {data:Uint8Array;width:number;height:number;depth:number},{x,y,z,w,h,d}=glowBox
   const fx=clamp((p.x-x)/w*nx-.5,0,nx-1.001),fy=clamp((p.y-y)/h*ny-.5,0,ny-1.001),fz=clamp((p.z-z)/d*nz-.5,0,nz-1.001),i=Math.floor(fx),j=Math.floor(fy),k=Math.floor(fz)
   for(let c=0;c<3;c++){
      let v=0
      for(let e=0;e<8;e++){const a=e&1,b=e>>1&1,g=e>>2;v+=data[4*(i+a+nx*(j+b+ny*(k+g)))+c]/255*(a?fx-i:1-fx+i)*(b?fy-j:1-fy+j)*(g?fz-k:1-fz+k)}
      sum[c]+=gain*v*v
   }
}
export function murky(bank:Fields,eye:V,haze:number){
   const ink=bank.murk.value as T.Vector4,inside=bank.within.value as number,woken=bank.woken.value as number
   if(inside<=0){ink.w=0;return}
   const far=heart.set(mouth.x,mouth.y+1.7,34.3).distanceTo(eye)
   heart.lerpVectors(eye,heart,.62)
   const front=woken*52-4-Math.hypot(heart.x,heart.y-28.6,heart.z),on=smooth(0,9,front),high=smooth(28,40,heart.y)
   const crest=woken>0&&woken<1?Math.exp(-((front-1.6)**2)*.11)*smooth(0,.08,woken)*smooth(1,.9,woken):0
   ;[[.066,.47,.315,.5],[.049,.28,.225,.3],[.118,.25,.375,.15]].forEach(([night,low,top,blaze],c)=>{sum[c]=mix(night,mix(low,top,high),on)+blaze*crest})
   probe(bank.glowVolume.value as T.Data3DTexture,heart,1.15);if(on>0)probe(bank.dawnVolume.value as T.Data3DTexture,heart,.7*on)
   ink.set(sum[0],sum[1],sum[2],(1-Math.exp(-Math.max(0,far-3)*mix(.0235,.0112,on)))*haze*inside)
}
