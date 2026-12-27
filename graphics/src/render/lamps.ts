import * as T from 'three'
import {clamp} from '../math'

/** Lamp positions use the map convention (north = -z). Grid origins and
 * opening normals use world coordinates. Dimensions count cells. */
export interface Lamp{x:number;n:number;y:number;reach:number;power:number;ink:[number,number,number]}
export interface LightGrid{x:number;y:number;z:number;w:number;h:number;d:number;cell:number}
export type Aperture=readonly [x:number,y:number,z:number,nx:number,nz:number,area:number]
type Mask=(x:number,y:number,z:number)=>boolean
export interface LightBake{
   range:number
   falloff:number
   /** Separates lanterns inside a building from lights in the open air. */
   inside?:Mask
   /** For a building with several rooms: a number for each, and 0 outside.
    * A lamp lights only its own room. Takes the place of inside. */
   room?:(x:number,y:number,z:number)=>number
   /** Where no window reaches. */
   dark?:Mask
   windows?:readonly Aperture[]
   occupied?:Mask
}

// Bake visible sky into alpha. A window is a directional area light, with a
// short visibility march through the building's coarse occupancy grid.
function skylight(grid:LightGrid,windows:readonly Aperture[],inside:Mask|undefined,occupied:Mask|undefined,dark?:Mask){
   const {x,y,z,w,h,d,cell}=grid
   const open=new Float32Array(w*h*d).fill(1)
   for(let k=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const px=x+(i+.5)*cell,py=y+(j+.5)*cell,pz=z+(k+.5)*cell
      if(inside&&!inside(px,py,pz))continue
      if(dark?.(px,py,pz)){open[i+w*(j+h*k)]=0;continue}
      let sum=0
      for(const [ex,ey,ez,nx,nz,area] of windows){
         const dx=ex-px,dy=ey-py,dz=ez-pz,d2=dx*dx+dy*dy+dz*dz,l=Math.max(.0001,Math.sqrt(d2))
         const face=nx||nz?Math.max(.12,(-dx*nx-dz*nz)/l):Math.max(.1,dy/l)
         const steps=Math.ceil(l/1.3)
         let clear=1
         if(occupied)for(let s=1;s<steps-1&&clear>.1;s++){
            const t=(s+.4)/steps
            if(occupied(px+dx*t,py+dy*t,pz+dz*t))clear*=.42
         }
         sum+=clear*area*face/(d2+90)
      }
      open[i+w*(j+h*k)]=clamp(1-Math.exp(-sum*.62))
   }
   // A little of it finds its way round every corner.
   const soft=new Float32Array(open),neighbours=[1,-1,w,-w,w*h,-w*h]
   for(let k=1;k<d-1;k++)for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
      const q=i+w*(j+h*k)
      if(inside&&!inside(x+(i+.5)*cell,y+(j+.5)*cell,z+(k+.5)*cell))continue
      let s=2*open[q],m=2
      for(const o of neighbours)if(open[q+o]<1){s+=open[q+o];m++}
      soft[q]=s/m
   }
   return soft
}

export function lightMap(bytes:Uint8Array,{w,h,d}:{w:number;h:number;d:number}){
   const map=new T.Data3DTexture(bytes as Uint8Array<ArrayBuffer>,w,h,d)
   map.magFilter=map.minFilter=T.LinearFilter
   map.needsUpdate=true
   return map
}
export const bakeLamps=(grid:LightGrid,lamps:readonly Lamp[],options:LightBake)=>lightMap(lampLight(grid,lamps,options),grid)
/** Store square-root irradiance in RGB for gentle falloff with 8-bit filtering. */
export function lampLight(grid:LightGrid,lamps:readonly Lamp[],options:LightBake){
   const {x,y,z,w,h,d,cell}=grid,{range,falloff,room,windows,occupied,dark}=options
   const inside=room?(px:number,py:number,pz:number)=>room(px,py,pz)>0:options.inside,part=room??inside
   const light=new Float32Array(w*h*d*3)
   for(const o of lamps){
      const r=o.reach,home=part?.(o.x,o.y,-o.n)
      const i0=Math.max(0,Math.floor((o.x-r-x)/cell)),i1=Math.min(w-1,Math.ceil((o.x+r-x)/cell))
      const j0=Math.max(0,Math.floor((o.y-r-y)/cell)),j1=Math.min(h-1,Math.ceil((o.y+r-y)/cell))
      const k0=Math.max(0,Math.floor((-o.n-r-z)/cell)),k1=Math.min(d-1,Math.ceil((-o.n+r-z)/cell))
      for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
         const px=x+(i+.5)*cell,py=y+(j+.5)*cell,pz=z+(k+.5)*cell
         if(part&&part(px,py,pz)!==home)continue
         const d2=(px-o.x)**2+(py-o.y)**2+(pz+o.n)**2,f=1-d2/(r*r)
         if(f<=0)continue
         const e=o.power*f*f/(falloff+d2),q=3*(i+w*(j+h*k))
         for(let c=0;c<3;c++)light[q+c]+=o.ink[c]*e
      }
   }
   const sky=windows?skylight(grid,windows,inside,occupied,dark):undefined
   const bytes=new Uint8Array(w*h*d*4)
   for(let i=0;i<w*h*d;i++){
      for(let c=0;c<3;c++)bytes[4*i+c]=255*Math.sqrt(clamp(light[3*i+c]/range))
      bytes[4*i+3]=sky?255*sky[i]:255
   }
   return bytes
}
