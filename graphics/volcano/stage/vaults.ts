import * as T from 'three'
import {V,noise} from '../../src/math'
import {Draft} from '../../src/art/mesh'
import {Rocks} from '../../src/art/rock'
import {ground} from '../../src/world/land'
import {covered,hollows,skin,trodden} from './mountain'

// The heightfield holds the floor of each hollow. Above it goes a slab of
// mountain with the vault on its underside, open where the skin is too
// thin to carry one. That edge is the mouth.
export function vaults(earthy:T.Material,rock:T.Material){
   const root=new T.Group()
   root.name='Vaults'
   for(const h of hollows){
      const [w,e,s,t]=h.box,size=.42
      const nx=Math.ceil((e-w)/size),nz=Math.ceil((t-s)/size)
      const over=new Draft(),under=new Draft(),lip=new Draft()
      const soil=new T.Color(0x6f5a50),dark=new T.Color(0x5c4a58)
      const top=new Int32Array((nx+1)*(nz+1)).fill(-1),low=top.slice()
      const height=new Float32Array(top.length),roof=height.slice()
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
         const x=w+i*size,n=s+j*size,k=i+j*(nx+1),d=h.depth(x,n)
         if(d>1.55)continue
         const y=skin(x,n)
         if(!covered(h,x,n,y))continue
         height[k]=y;roof[k]=h.ceiling(x,n)
         top[k]=over.count
         over.point(new V(x,y-(d>.95?.05:0),-n),soil,trodden(x,n),n,1,noise(x*.478+10,n*.39))
         low[k]=under.count
         const drip=.16*Math.max(0,noise(x*2.1,n*2.1)-.62)*5
         under.point(new V(x,roof[k]-drip,-n),dark,x*.2,n*.2,.72,noise(x,n),0)
      }
      const edge=(a:number,b:number)=>{
         const pt=(k:number,y:number)=>new V(w+(k%(nx+1))*size,y,-(s+Math.floor(k/(nx+1))*size))
         const f=lip.count
         for(const k of [a,b]){
            lip.point(pt(k,height[k]),soil,0,height[k],.95,.5,0)
            lip.point(pt(k,roof[k]),dark,0,roof[k],.7,.5,0)
         }
         lip.quad(f,f+1,f+3,f+2)
      }
      for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
         const a=i+j*(nx+1),c=[a,a+1,a+nx+2,a+nx+1]
         if(c.some(k=>top[k]<0))continue
         over.quad(top[c[0]],top[c[1]],top[c[2]],top[c[3]])
         under.quad(low[c[0]],low[c[3]],low[c[2]],low[c[1]])
         // A side with no neighbouring cell is part of the lip.
         const cell=(p:number,q:number)=>{
            if(p<0||q<0||p>=nx||q>=nz)return false
            const o=p+q*(nx+1)
            return top[o]>=0&&top[o+1]>=0&&top[o+nx+1]>=0&&top[o+nx+2]>=0
         }
         if(!cell(i,j-1))edge(c[0],c[1])
         if(!cell(i+1,j))edge(c[1],c[2])
         if(!cell(i,j+1))edge(c[2],c[3])
         if(!cell(i-1,j))edge(c[3],c[0])
      }
      for(const [b,mat,name] of [[over,earthy,'Skin over '],[under,rock,'Vault of '],[lip,rock,'Lip of ']] as const){
         if(!b.count)continue
         const m=b.mesh(mat,name+h.name)
         m.geometry.computeBoundingBox()
         root.add(m)
      }
   }
   return root
}

// Boulders shoulder each mouth, so a visitor sees an arch rather than
// the edge of a grid.
export const mouths=[
   {x:3,n:44.7,y:9.9,half:2.75,top:4.7,yaw:0},
   {x:-14.1,n:37.4,y:8.2,half:2.15,top:3.6,yaw:1.36},
   {x:23.6,n:129.3,y:20.9,half:2.55,top:4.5,yaw:.79},
   {x:-24,n:133.6,y:20.1,half:2.5,top:4.4,yaw:1.12}
]
export function portals(rock:T.Material){
   const b=new Rocks(5521)
   for(const m of mouths){
      const c=Math.cos(m.yaw),s=Math.sin(m.yaw)
      for(let i=0;i<15;i++){
         const a=-.12+i/14*(Math.PI+.24)
         const out=m.half+.62,x=Math.cos(a)*out,y=Math.max(-.3,Math.sin(a))*(m.top+.35)
         const px=m.x+c*x,pn=m.n+s*x
         b.add(px,Math.max(ground(px,-pn)-.2,m.y)+y,-pn,b.random(.62,.95),b.random(.66,1.02),b.random(.7,1.15),{moss:0,color:i%3?0x6b5654:0x82685c,cut:1.1})
      }
   }
   return b.mesh(rock,'Portal stones')
}
