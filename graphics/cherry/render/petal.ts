import * as T from 'three'
import {TAU,V,clamp,mix,smooth} from '../../src/math'
import {setLight,type Fields} from '../../src/render/field'
import type {LightStudy} from '../../src/state'
import {glowUniforms,type Glow} from './glow'
import {heartUniforms} from './heartglow'

// On these isles the sun comes up to the right of the great tree, crosses
// behind its crown at noon and goes down over the western isles. The same
// clock as everywhere else, but the light is met face on all morning.
export const dawnHour=9
export const bearingAt=(hour:number)=>.83-(hour-dawnHour)*TAU/24
export function setDay(u:Fields,state:LightStudy,time:number,cycling:boolean){
   setLight(u,state,time,cycling)
   const height=.71*Math.sin((18-state.hour)*TAU/24),level=Math.sqrt(1-height*height),a=bearingAt(state.hour)
   const sun=u.sun.value as V,key=u.keyLight.value as V
   sun.set(level*Math.sin(a),height,-level*Math.cos(a))
   const day=u.day.value=smooth(-.2,.045,height),night=1-day
   u.gold.value=(1-smooth(.1,.6,height))*smooth(-.2,-.01,height)
   // Paint the morning from the side. The glow stays behind the tree, but
   // the faces that look this way still get a warm cheek. After dark the
   // key swings round to the moon while the twilight has no edges.
   const b=a+.78*smooth(-.7,.7,a)*day+Math.PI*night
   key.set(Math.sin(b)*level,0,-Math.cos(b)*level)
   key.y=mix(.47,clamp(height,.44,.66),day)
   key.normalize()
   u.exposure.value=state.exposure+.5*night
   u.shadow.value=state.shadow*(1-2.1*night*day)
}

// Every lantern of the chapter, in a grid of two metre cells. Colour is
// stored as its square root, which keeps the soft edges in eight bits.
export interface Lamp{x:number;n:number;y:number;reach:number;power:number;ink:[number,number,number]}
export const lampBox={x:-112,y:18,z:-171.5,w:240,h:150,d:357.5,cell:2.5}
export function lampVolume(lamps:readonly Lamp[]){
   const {x,y,z,w,h,d,cell}=lampBox,nx=Math.round(w/cell),ny=Math.round(h/cell),nz=Math.round(d/cell)
   const light=new Float32Array(nx*ny*nz*3)
   for(const o of lamps){
      const r=Math.ceil(o.reach/cell),i0=(o.x-x)/cell-.5,j0=(o.y-y)/cell-.5,k0=(-o.n-z)/cell-.5
      for(let k=Math.max(0,Math.floor(k0-r));k<=Math.min(nz-1,k0+r);k++)for(let j=Math.max(0,Math.floor(j0-r));j<=Math.min(ny-1,j0+r);j++)
         for(let i=Math.max(0,Math.floor(i0-r));i<=Math.min(nx-1,i0+r);i++){
            const d2=((i-i0)**2+(j-j0)**2+(k-k0)**2)*cell*cell,f=1-d2/(o.reach*o.reach)
            if(f<=0)continue
            const e=o.power*f*f/(2.4+d2),at=3*(i+nx*(j+ny*k))
            for(let c=0;c<3;c++)light[at+c]+=o.ink[c]*e
         }
   }
   const bytes=new Uint8Array(nx*ny*nz*4)
   for(let i=0,j=0;i<light.length;i+=3,j+=4){
      for(let c=0;c<3;c++)bytes[j+c]=255*Math.sqrt(clamp(light[i+c]/7.5))
      bytes[j+3]=255
   }
   const map=new T.Data3DTexture(bytes,nx,ny,nz)
   map.magFilter=map.minFilter=T.LinearFilter
   map.needsUpdate=true
   return map
}
export function petalUniforms(lamps:readonly Lamp[],glows:readonly Glow[]=[],hearts:readonly Glow[]=[]):Fields{
   const {x,y,z,w,h,d}=lampBox
   return {lampVolume:{value:lampVolume(lamps)},lampMin:{value:new V(x,y,z)},lampSpan:{value:new V(w,h,d)},...glowUniforms(glows),...heartUniforms(hearts)}
}

// Everything that takes the painted light or fades into the distance takes
// this chapter's version of both. What only stands in the open is spared the
// questions about the hall, and what never leaves the hall those about the sky.
const OPEN=1,HALL=2,TRUNK=4,MIXED=8
export const roofs={hall:{HOLLOWS:1},trunk:{HEART:1}} as const
function dress(m:T.ShaderMaterial,bank:Fields,where:number){
   if(m.defines?.PETAL!==undefined||!/paintedLight\(|horizonTint\(|air\(/.test(m.fragmentShader))return false
   m.defines={...m.defines,PETAL:1,...where===HALL?{...roofs.hall,INDOORS:1}:where===TRUNK?{...roofs.trunk,INDOORS:1}:{}}
   // No lake to be mirrored in. A paint that never drops a pixel lets the
   // depth test save the ones behind it.
   m.fragmentShader=m.fragmentShader.replace(/if\(isMirror\*P\.y<-[\d.]+\)discard;/,'')
   Object.assign(m.uniforms,bank)
   m.needsUpdate=true
   return ![OPEN,HALL,TRUNK].includes(where)
}
// Returns the paints that are used both under the sky and under a roof.
export function blossomise(scene:T.Object3D,bank:Fields,open:readonly T.Object3D[],hall:readonly T.Object3D[],trunk:readonly T.Object3D[]=[]){
   const used=new Map<T.ShaderMaterial,number>()
   const visit=(o:T.Object3D,where:number)=>{
      if(open.includes(o))where=OPEN;else if(hall.includes(o))where=HALL;else if(trunk.includes(o))where=TRUNK
      if(o instanceof T.Mesh)for(const m of (o.userData.paints??[o.material].flat()) as T.Material[])if(m instanceof T.ShaderMaterial)used.set(m,(used.get(m)??0)|where)
      for(const c of o.children)visit(c,where)
   }
   visit(scene,MIXED)
   return [...used].filter(([m,where])=>dress(m,bank,where)).map(([m])=>m)
}
