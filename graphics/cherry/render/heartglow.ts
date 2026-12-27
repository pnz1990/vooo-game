import * as T from 'three'
import {V,clamp,smooth} from '../../src/math'
import {bake} from '../../src/render/bakery'
import type {Fields} from '../../src/render/field'
import {lightMap} from '../../src/render/lamps'
import {bark,core,crown,floorY,gaps,gapSpot,hollow,inGap,reachOf,seat,shelves,sill,wayOf,within} from '../stage/heartwood'
import type {Glow} from './glow'

// The light in the Hollow Trunk. One volume holds what burns there: lanterns,
// honey, small windows. The other knows, for each of the four openings in the
// bark, how much of it can be seen from every point in the shaft. The paint
// decides what comes in: a dull gold through amber, or the whole day.
export const heartBox={x:-15,y:43.4,z:-15,w:30,h:56,d:30,cell:.8}
const nx=Math.round(heartBox.w/heartBox.cell),ny=Math.round(heartBox.h/heartBox.cell),nz=Math.round(heartBox.d/heartBox.cell)
// How near the wall comes at every height, and how far it goes. Only for what
// lies in between does anybody have to measure.
const belt=Array.from({length:64},(_,i)=>{let a=Infinity,b=0;for(let d=0;d<360;d+=3)for(const f of [0,.33,.66,1]){const q=core(d,floorY-4+i+f);a=Math.min(a,q);b=Math.max(b,q)}return [a-.15,b+.15]})
function beyond(x:number,n:number,y:number,pad:number){
   const r=reachOf(x,n,y)-pad,[near,far]=belt[clamp(Math.floor(y-floorY+4),0,63)]
   return r>near&&(r>far||r>core(wayOf(x,n,y),y))
}
const inside=(x:number,n:number,y:number,pad:number)=>y>floorY-2.2&&y<crown.y+.4&&!beyond(x,n,y,pad)
function solid(x:number,y:number,n:number){
   if(y<floorY-.4)return reachOf(x,n,floorY)>1.7
   if(y<crown.y&&beyond(x,n,y,.7))return !gaps.some(o=>{const {out,side}=gapSpot(o,x,n);return y>sill(o)&&y<o.y+o.tall&&Math.abs(side)<o.half&&out>5})
   for(const o of shelves)if(y<o.y-.15&&y>o.y-1.1&&within(o,x,n)>.25)return true
   return false
}
const free=(p:V,x:number,y:number,z:number,steps=8)=>{let f=1;for(let s=1;s<steps;s++){const q=s/steps;if(solid(p.x+(x-p.x)*q,p.y+(y-p.y)*q,-(p.z+(z-p.z)*q)))f*=.36}return f}
const each=(run:(x:number,y:number,z:number,i:number)=>void)=>{for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)run(heartBox.x+(i+.5)*heartBox.w/nx,heartBox.y+(j+.5)*heartBox.h/ny,heartBox.z+(k+.5)*heartBox.d/nz,i+nx*(j+ny*k))}
const pack=(light:Float32Array,size:number,gain:number)=>{
   const bytes=new Uint8Array(nx*ny*nz*4)
   for(let i=0;i<nx*ny*nz;i++){for(let c=0;c<size;c++)bytes[4*i+c]=255*Math.sqrt(clamp(light[size*i+c]/gain));if(size<4)bytes[4*i+3]=255}
   return bytes
}
const volume=(name:string,args:unknown[],here:()=>Uint8Array)=>bake(lightMap(new Uint8Array(nx*ny*nz*4),{w:nx,h:ny,d:nz}),'cherry',name,args,here)
export function burning(list:readonly Glow[]){
   const light=new Float32Array(nx*ny*nz*3)
   each((x,y,z,i)=>{
      if(!inside(x,-z,y,2.6))return
      for(const o of list){
         const dx=x-o.at.x,dy=y-o.at.y,dz=z-o.at.z,d2=dx*dx+dy*dy+dz*dz,f=1-d2/(o.reach*o.reach)
         if(f<=0)continue
         const e=o.power*f*f/(1.5+d2)*(d2>3?free(o.at,x,y,z,5):1)
         for(let c=0;c<3;c++)light[3*i+c]+=o.ink[c]*e
      }
   })
   return pack(light,3,6)
}
export function windows(){
   const light=new Float32Array(nx*ny*nz*4),mouths=gaps.map(o=>{const a=inGap(o,0,core(o.deg,o.y)-.1,o.y);return {a,way:seat(0,0,o.y).sub(a).setY(0).normalize(),size:o.half*o.tall}})
   each((x,y,z,i)=>{
      if(!inside(x,-z,y,3))return
      mouths.forEach((o,c)=>{
         const dx=x-o.a.x,dy=y-o.a.y,dz=z-o.a.z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2),cos=(dx*o.way.x+dz*o.way.z)/Math.max(.4,d)
         if(d>26)return
         // Daylight comes from above, so more of it goes down than up.
         light[4*i+c]=o.size*(.1+.9*smooth(-.35,.85,cos))*(1-.45*smooth(0,8,dy))/(2.2+d2*.16)*smooth(26,15,d)*(d2>4?free(o.a,x,y,z):1)
      })
   })
   return pack(light,4,2)
}
// Where each beam begins, how wide it is, and which way it falls.
const slant:Record<string,number>={rootDoor:.3,paneNorth:.92,windowWest:.72,windowEast:1.12}
export const beams=[...gaps.map(o=>{const at=inGap(o,0,core(o.deg,o.y)+.7,o.y),way=seat(0,0,o.y).sub(at).setY(0).normalize();way.y=-slant[o.id];way.normalize();return {id:o.id,at,way,wide:Math.min(o.half,1.5)*(o.round?.95:1.12),tall:o.tall}}),
   {id:'crownDoor',at:seat(0,0,crown.y+.5),way:new V(.05,-1,.03).normalize(),wide:crown.r*.86,tall:crown.r}]
export function heartUniforms(list:readonly Glow[]):Fields{
   const {x,y,z,w,h,d}=heartBox
   return {heartVolume:{value:volume('burning',[list],()=>burning(list))},gapVolume:{value:volume('windows',[],windows)},heartMin:{value:new V(x,y,z)},heartSpan:{value:new V(w,h,d)},
      gapOpen:{value:new T.Vector4()},crowned:{value:0},breath:{value:new T.Vector2(50,0)},cored:{value:0},
      beamFoot:{value:beams.map(o=>new T.Vector4(o.at.x,o.at.y,o.at.z,o.wide))},beamWay:{value:beams.map(o=>new T.Vector4(o.way.x,o.way.y,o.way.z,0))}}
}
// Is the lens in the trunk? 1 in the shaft, less and less on the way out.
export function inTrunk(p:V){
   if(p.y<floorY-1.4||p.y>crown.y+9)return 0
   if(p.y>crown.y)return smooth(4.6,3.4,reachOf(p.x,-p.z,p.y))*smooth(crown.y+9,crown.y,p.y)
   if(hollow(p.x,-p.z,p.y,.5))return 1
   for(const o of gaps){const {out,side}=gapSpot(o,p.x,-p.z);if(Math.abs(side)<o.half+.4&&out>5&&p.y>sill(o)-.6&&p.y<o.y+o.tall+.4)return smooth(bark(o.deg,o.y)+.2,core(o.deg,o.y),out)}
   return 0
}
