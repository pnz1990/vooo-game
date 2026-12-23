import {clamp,mix,smooth} from '../../src/math'
import type {Relief} from './relief'

// The sampled ground of an island, read back as a smooth surface.
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
export class Ground{
   readonly height:Float32Array
   readonly kind:Uint8Array
   constructor(readonly r:Relief){
      const {size:n,low,high}=r,raw=bytes(r.height)
      this.kind=bytes(r.kind)
      // One soft pass takes out the steps of the eight bits.
      this.height=new Float32Array(n*n)
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){
         let sum=0,all=0
         for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){
            const x=i+a,y=j+b
            if(x<0||y<0||x>=n||y>=n)continue
            const w=(2-Math.abs(a))*(2-Math.abs(b))
            sum+=w*raw[x+y*n];all+=w
         }
         this.height[i+j*n]=mix(low,high,sum/all/255)
      }
   }
   get mid():[number,number]{const {r}=this;return [(r.west+r.east)/2,(r.south+r.north)/2]}
   private cell(x:number,n:number):[number,number]{
      const {r}=this
      return [clamp((x-r.west)/(r.east-r.west),0,.99999)*(r.size-1),clamp((n-r.south)/(r.north-r.south),0,.99999)*(r.size-1)]
   }
   at(x:number,n:number){
      const [u,v]=this.cell(x,n),i=Math.floor(u),j=Math.floor(v),w=this.r.size,h=this.height
      return mix(mix(h[i+j*w],h[i+1+j*w],u-i),mix(h[i+(j+1)*w],h[i+1+(j+1)*w],u-i),v-j)
   }
   // How much of what lies around a place is of this kind.
   share(kind:number,x:number,n:number){
      const [u,v]=this.cell(x,n),i=Math.floor(u),j=Math.floor(v),w=this.r.size,k=this.kind
      const a=(q:number)=>Number(k[q]===kind)
      return mix(mix(a(i+j*w),a(i+1+j*w),smooth(0,1,u-i)),mix(a(i+(j+1)*w),a(i+1+(j+1)*w),smooth(0,1,u-i)),smooth(0,1,v-j))
   }
}
